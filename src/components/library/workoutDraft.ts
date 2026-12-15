import {
    REST_SECONDS,
    TARGET_DISTANCE_M,
    TARGET_REPS,
    TARGET_SECONDS,
    TARGET_SETS,
    WEIGHT_KG,
    WORKOUT_EXERCISES_MAX,
    WORKOUT_NAME_MAX,
    WORKOUT_NOTES_MAX,
    type Range,
} from '../../constants/limits';
import { parseDuration } from '../../utils/exercise';
import { parseNumber } from '../../utils/parseNumber';
import type { Measure, Workout, WorkoutInput, WorkoutItem } from '../../types/domain';

/**
 * One exercise of the workout being edited. Every field is text, so a half-typed number is never lost; which of them count
 * depends on the exercise's measure (reps: sets, reps; reps_weight: sets, reps, kg; time: sets, time; distance: km; rest
 * for every measure but distance). The others are kept but not saved.
 */
export type WorkoutRow = { exercise_id: string; sets: string; reps: string; kg: string; time: string; km: string; rest: string };
export type WorkoutDraft = { name: string; notes: string; favourite: boolean; rows: WorkoutRow[] };

/** Which of a row's fields have something the database would refuse. */
export type RowErrors = Partial<Record<'sets' | 'reps' | 'kg' | 'time' | 'km' | 'rest', string>>;

/** The fields a measure's rows use; every measure but distance also takes a rest. */
export const FIELDS_OF: Record<Measure, readonly ('sets' | 'reps' | 'kg' | 'time' | 'km')[]> = {
    reps: ['sets', 'reps'],
    reps_weight: ['sets', 'reps', 'kg'],
    time: ['sets', 'time'],
    distance: ['km'],
};
export const hasRest = (measure: Measure): boolean => measure !== 'distance';

const KG_RANGE_TEXT = `${WEIGHT_KG.min} to ${WEIGHT_KG.max}`;

/** A number as it goes into a field: 5 -> "5", 5.25 -> "5.25", no trailing zeros. */
const plain = (n: number, places: number): string => String(Math.round(n * 10 ** places) / 10 ** places);
const asText = (n: number | null): string => (n == null ? '' : String(n));

/** Seconds as the time field shows them: under a minute "45", from a minute "m:ss" ("1:30", "30:00", "90:00"). */
export function durationText(seconds: number | null): string {
    if (seconds == null) return '';
    if (seconds < 60) return String(seconds);
    const s = seconds % 60;
    return `${Math.floor(seconds / 60)}:${s < 10 ? '0' : ''}${s}`;
}

/** A new row for an exercise: reps 3 x 10, reps + kg 3 x 10 (kg empty), time 1 set (time empty), distance empty. */
export function newRow(exerciseId: string, measure: Measure): WorkoutRow {
    const base: WorkoutRow = { exercise_id: exerciseId, sets: '', reps: '', kg: '', time: '', km: '', rest: '' };
    if (measure === 'reps' || measure === 'reps_weight') return { ...base, sets: '3', reps: '10' };
    if (measure === 'time') return { ...base, sets: '1' };
    return base;
}

function rowFrom(item: WorkoutItem): WorkoutRow {
    return {
        exercise_id: item.exercise_id,
        sets: asText(item.target_sets),
        reps: asText(item.target_reps),
        kg: asText(item.target_weight_kg),
        time: durationText(item.target_seconds),
        km: item.target_distance_m == null ? '' : plain(item.target_distance_m / 1000, 2),
        rest: asText(item.rest_seconds),
    };
}

export function workoutDraftFrom(workout: Workout | undefined, initialName?: string): WorkoutDraft {
    return {
        name: workout?.name ?? initialName?.trim() ?? '',
        notes: workout?.notes ?? '',
        favourite: workout?.is_favourite ?? false,
        rows: workout ? workout.items.map(rowFrom) : [],
    };
}

// ---- Parsing one field ----

type Parsed = { value: number | null; error?: string };

/** An optional whole number: empty is "not set", otherwise digits only and inside the range. */
function parseWhole(text: string, range: Range, label: string): Parsed {
    const t = text.trim();
    if (t === '') return { value: null };
    const n = /^\d+$/.test(t) ? Number(t) : NaN;
    if (!Number.isFinite(n) || n < range.min || n > range.max) return { value: null, error: `${label}: use ${range.min} to ${range.max}` };
    return { value: n };
}

function parseKg(text: string): Parsed {
    const p = parseNumber(text, WEIGHT_KG);
    return p.valid ? { value: p.value } : { value: null, error: `kg: use ${KG_RANGE_TEXT}` };
}

function parseTime(text: string): Parsed {
    if (text.trim() === '') return { value: null };
    const seconds = parseDuration(text);
    if (seconds == null || seconds < TARGET_SECONDS.min || seconds > TARGET_SECONDS.max) {
        return { value: null, error: 'Time: use seconds or m:ss, up to 6 h' };
    }
    return { value: seconds };
}

/** Kilometres with up to two decimals as metres: "5.25" -> 5250. */
function parseKm(text: string): Parsed {
    const t = text.trim();
    if (t === '') return { value: null };
    const km = Number(t.replace(',', '.'));
    const metres = Number.isFinite(km) ? Math.round(km * 100) * 10 : NaN;
    if (!(metres >= TARGET_DISTANCE_M.min && metres <= TARGET_DISTANCE_M.max)) {
        return { value: null, error: `km: use 0.01 to ${TARGET_DISTANCE_M.max / 1000}` };
    }
    return { value: metres };
}

type ParsedRow = {
    target_sets: Parsed;
    target_reps: Parsed;
    target_weight_kg: Parsed;
    target_seconds: Parsed;
    target_distance_m: Parsed;
    rest_seconds: Parsed;
};

const NONE: Parsed = { value: null };

/** Only the fields the measure uses are read; the others count as not set. */
function parseRow(row: WorkoutRow, measure: Measure): ParsedRow {
    const uses = FIELDS_OF[measure];
    return {
        target_sets: uses.includes('sets') ? parseWhole(row.sets, TARGET_SETS, 'Sets') : NONE,
        target_reps: uses.includes('reps') ? parseWhole(row.reps, TARGET_REPS, 'Reps') : NONE,
        target_weight_kg: uses.includes('kg') ? parseKg(row.kg) : NONE,
        target_seconds: uses.includes('time') ? parseTime(row.time) : NONE,
        target_distance_m: uses.includes('km') ? parseKm(row.km) : NONE,
        rest_seconds: hasRest(measure) ? parseWhole(row.rest, REST_SECONDS, 'Rest') : NONE,
    };
}

/** A message for each field of a row that holds something the database would refuse. */
export function rowErrors(row: WorkoutRow, measure: Measure): RowErrors {
    const p = parseRow(row, measure);
    return {
        sets: p.target_sets.error,
        reps: p.target_reps.error,
        kg: p.target_weight_kg.error,
        time: p.target_seconds.error,
        km: p.target_distance_m.error,
        rest: p.rest_seconds.error,
    };
}

/** The first message of a row's errors, for the line under it. */
export function firstError(errors: RowErrors): string | undefined {
    return errors.sets ?? errors.reps ?? errors.kg ?? errors.time ?? errors.km ?? errors.rest;
}

/**
 * The input to save, or null while the draft is not valid: no name, no exercise, too many, one twice, or a number out of range.
 * `measureOf` gives an exercise's measure (a removed or unknown exercise counts as reps).
 */
export function workoutDraftToInput(d: WorkoutDraft, measureOf: (exerciseId: string) => Measure): WorkoutInput | null {
    const name = d.name.trim();
    const notes = d.notes.trim();
    if (!name || name.length > WORKOUT_NAME_MAX || notes.length > WORKOUT_NOTES_MAX) return null;
    if (d.rows.length === 0 || d.rows.length > WORKOUT_EXERCISES_MAX) return null;
    if (new Set(d.rows.map((r) => r.exercise_id)).size !== d.rows.length) return null;
    const items: WorkoutInput['items'] = [];
    for (const row of d.rows) {
        const p = parseRow(row, measureOf(row.exercise_id));
        if (Object.values(p).some((field) => field.error)) return null;
        items.push({
            exercise_id: row.exercise_id,
            target_sets: p.target_sets.value,
            target_reps: p.target_reps.value,
            target_weight_kg: p.target_weight_kg.value,
            target_seconds: p.target_seconds.value,
            target_distance_m: p.target_distance_m.value,
            rest_seconds: p.rest_seconds.value,
        });
    }
    return { name, notes: notes || null, is_favourite: d.favourite, items };
}

export function sameWorkoutDraft(a: WorkoutDraft, b: WorkoutDraft): boolean {
    return (
        a.name.trim() === b.name.trim() &&
        a.notes.trim() === b.notes.trim() &&
        a.favourite === b.favourite &&
        a.rows.length === b.rows.length &&
        a.rows.every((r, i) => {
            const o = b.rows[i];
            return (
                r.exercise_id === o.exercise_id &&
                r.sets.trim() === o.sets.trim() &&
                r.reps.trim() === o.reps.trim() &&
                r.kg.trim() === o.kg.trim() &&
                r.time.trim() === o.time.trim() &&
                r.km.trim() === o.km.trim() &&
                r.rest.trim() === o.rest.trim()
            );
        })
    );
}

// ---- Editing the list ----

/** Adds an exercise at the end; one already in the list, or a full list, changes nothing. */
export function addRow(rows: WorkoutRow[], exerciseId: string, measure: Measure): WorkoutRow[] {
    if (rows.length >= WORKOUT_EXERCISES_MAX || rows.some((r) => r.exercise_id === exerciseId)) return rows;
    return [...rows, newRow(exerciseId, measure)];
}

export function removeRow(rows: WorkoutRow[], index: number): WorkoutRow[] {
    return rows.filter((_, i) => i !== index);
}

/** Moves a row one place up (-1) or down (1); at either end nothing changes. */
export function moveRow(rows: WorkoutRow[], index: number, direction: 1 | -1): WorkoutRow[] {
    const target = index + direction;
    if (index < 0 || index >= rows.length || target < 0 || target >= rows.length) return rows;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}

export function patchRow(rows: WorkoutRow[], index: number, patch: Partial<WorkoutRow>): WorkoutRow[] {
    return rows.map((r, i) => (i === index ? { ...r, ...patch } : r));
}

/** "5 exercises · about 15 sets": a distance exercise counts as one set, an empty sets field as one. */
export function summaryLine(rows: WorkoutRow[], measureOf: (exerciseId: string) => Measure): string {
    const exercises = `${rows.length} ${rows.length === 1 ? 'exercise' : 'exercises'}`;
    let sets = 0;
    for (const row of rows) {
        if (measureOf(row.exercise_id) === 'distance') {
            sets += 1;
            continue;
        }
        const p = parseWhole(row.sets, TARGET_SETS, 'Sets');
        sets += p.value ?? 1;
    }
    return rows.length === 0 ? '' : `${exercises} · about ${sets} ${sets === 1 ? 'set' : 'sets'}`;
}
