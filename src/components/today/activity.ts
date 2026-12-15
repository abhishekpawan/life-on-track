import { SESSION_DURATION_MIN, SET_DISTANCE_M, SET_REPS, SET_SECONDS, WEIGHT_KG } from '../../constants/limits';
import type { ActivityChoice, Day, Measure, SessionInput } from '../../types/domain';
import { parseNumber } from '../../utils/parseNumber';

/** What "+ Log activity" asks for, as typed. */
export type ActivityFields = { duration: string; reps: string; kg: string; km: string; note: string };
export const EMPTY_ACTIVITY: ActivityFields = { duration: '', reps: '', kg: '', km: '', note: '' };
export type ActivityErrors = Partial<Record<'duration' | 'reps' | 'kg' | 'km', string>>;

/** A typed number: null when empty, NaN when not a number. "," counts as the decimal mark. */
function typed(text: string): number | null {
    const t = text.trim();
    return t === '' ? null : Number(t.replace(',', '.'));
}

const MAX_TIMED_MIN = SET_SECONDS.max / 60;

/**
 * The session an activity makes, or the field errors. A workout is saved with no sets. An exercise is saved as one set that
 * names it (so it is always written): reps by `measure`, kg for reps + weight, km as metres for distance, and for a timed
 * exercise the duration as the set's seconds. Always `done`, no plan entry.
 */
export function buildActivity(day: Day, choice: ActivityChoice, measure: Measure | null, fields: ActivityFields): { input: SessionInput | null; errors: ActivityErrors } {
    const errors: ActivityErrors = {};
    const note = fields.note.trim() || null;

    const rawDuration = typed(fields.duration);
    const duration = rawDuration == null ? null : Math.round(rawDuration);
    if (duration != null && !(duration >= SESSION_DURATION_MIN.min && duration <= SESSION_DURATION_MIN.max)) {
        errors.duration = `${SESSION_DURATION_MIN.min} to ${SESSION_DURATION_MIN.max} minutes.`;
    } else if (choice.kind === 'exercise' && measure === 'time' && duration != null && duration > MAX_TIMED_MIN) {
        errors.duration = `Up to ${MAX_TIMED_MIN} minutes for a timed exercise.`;
    }

    if (choice.kind === 'workout') {
        if (errors.duration) return { input: null, errors };
        return { input: { day, plan_entry_id: null, workout_id: choice.workout_id, status: 'done', duration_min: duration, note, sets: [] }, errors };
    }

    let reps: number | null = null;
    let weight: number | null = null;
    let metres: number | null = null;
    if (measure === 'reps' || measure === 'reps_weight') {
        const value = typed(fields.reps);
        reps = value == null ? null : Math.round(value);
        if (reps != null && !(reps >= SET_REPS.min && reps <= SET_REPS.max)) errors.reps = `${SET_REPS.min} to ${SET_REPS.max}.`;
    }
    if (measure === 'reps_weight') {
        const parsed = parseNumber(fields.kg, WEIGHT_KG);
        weight = parsed.value;
        if (!parsed.valid) errors.kg = `${WEIGHT_KG.min} to ${WEIGHT_KG.max} kg.`;
    }
    if (measure === 'distance') {
        const km = typed(fields.km);
        metres = km == null ? null : Math.round(km * 1000);
        if (metres != null && !(metres >= SET_DISTANCE_M.min && metres <= SET_DISTANCE_M.max)) errors.km = `Up to ${SET_DISTANCE_M.max / 1000} km.`;
    }
    if (Object.keys(errors).length > 0) return { input: null, errors };

    const set = {
        exercise_id: choice.exercise_id,
        set_no: 1,
        reps,
        weight_kg: weight,
        seconds: measure === 'time' && duration != null ? duration * 60 : null,
        distance_m: metres,
    };
    return { input: { day, plan_entry_id: null, workout_id: null, status: 'done', duration_min: duration, note, sets: [set] }, errors };
}
