import { SESSION_DURATION_MIN, SESSION_SET_NO, SET_DISTANCE_M, SET_REPS, SET_SECONDS, WEIGHT_KG } from '../../constants/limits';
import type { LastNumbers, Measure, SessionSet, SessionStatus, WorkoutItem } from '../../types/domain';
import { plannedSets, parseDuration } from '../../utils/exercise';
import { cleanNumberText, parseNumber } from '../../utils/parseNumber';

/**
 * The pure logic of the workout session screen: the rows a person edits (text, as typed), where they start from, the outcome
 * of the ticks, the sets that are saved, and the draft kept on the phone. No React, no storage: the screen files call these.
 */

/** One set as typed. Only the fields of the exercise's measure are used; the rest stay empty. */
export type RowState = { reps: string; kg: string; time: string; km: string; ticked: boolean };
export type RowField = 'reps' | 'kg' | 'time' | 'km';
export type ExerciseRows = { exerciseId: string; rows: RowState[] };

export const FIELDS_BY_MEASURE: Record<Measure, readonly RowField[]> = {
    reps: ['reps'],
    reps_weight: ['reps', 'kg'],
    time: ['time'],
    distance: ['km'],
};

const EMPTY_ROW: RowState = { reps: '', kg: '', time: '', km: '', ticked: false };

// ---- numbers to text and back ----

/** Seconds as the time field shows them: 90 -> "1:30", 45 -> "0:45", 3900 -> "1:05:00" (what `parseDuration` reads). */
export function secondsText(seconds: number): string {
    const total = Math.max(0, Math.round(seconds));
    const two = (n: number) => (n < 10 ? `0${n}` : String(n));
    if (total < 3600) return `${Math.floor(total / 60)}:${two(total % 60)}`;
    return `${Math.floor(total / 3600)}:${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}`;
}

/** Metres as kilometres for the distance field: 5000 -> "5", 800 -> "0.8", 5250 -> "5.25". */
export function kmText(metres: number): string {
    return String(Math.round(metres) / 1000);
}

/** What a field accepts while typing. */
export function cleanField(field: RowField, text: string): string {
    if (field === 'reps') return text.replace(/\D/g, '').slice(0, 4);
    if (field === 'time') return text.replace(/[^0-9:]/g, '').slice(0, 8);
    return cleanNumberText(text).slice(0, 8);
}

export type RowValues = Pick<SessionSet, 'reps' | 'weight_kg' | 'seconds' | 'distance_m'>;

/** The numbers of a row by the exercise's measure, and the fields whose text is not a valid number. Empty is valid (null). */
export function checkRow(row: RowState, measure: Measure): { values: RowValues; bad: RowField[] } {
    const values: RowValues = { reps: null, weight_kg: null, seconds: null, distance_m: null };
    const bad: RowField[] = [];
    for (const field of FIELDS_BY_MEASURE[measure]) {
        const text = row[field].trim();
        if (text === '') continue;
        if (field === 'reps') {
            const n = Number(text);
            if (/^\d+$/.test(text) && n <= SET_REPS.max) values.reps = n;
            else bad.push(field);
        } else if (field === 'kg') {
            const parsed = parseNumber(text, WEIGHT_KG);
            if (parsed.valid) values.weight_kg = parsed.value;
            else bad.push(field);
        } else if (field === 'time') {
            const seconds = parseDuration(text);
            if (seconds != null && seconds <= SET_SECONDS.max) values.seconds = seconds;
            else bad.push(field);
        } else {
            const km = Number(text.replace(',', '.'));
            const metres = Math.round(km * 1000);
            if (Number.isFinite(km) && km >= 0 && metres <= SET_DISTANCE_M.max) values.distance_m = metres;
            else bad.push(field);
        }
    }
    return { values, bad };
}

// ---- where the rows start from ----

function rowFromSet(set: SessionSet | null, measure: Measure, ticked: boolean): RowState {
    const row: RowState = { ...EMPTY_ROW, ticked };
    if (!set) return row;
    for (const field of FIELDS_BY_MEASURE[measure]) {
        if (field === 'reps' && set.reps != null) row.reps = String(set.reps);
        if (field === 'kg' && set.weight_kg != null) row.kg = String(set.weight_kg);
        if (field === 'time' && set.seconds != null) row.time = secondsText(set.seconds);
        if (field === 'km' && set.distance_m != null) row.km = kmText(set.distance_m);
    }
    return row;
}

/** A planned set where a field with no target takes last time's same set. */
function withLast(planned: SessionSet, last: SessionSet | undefined): SessionSet {
    if (!last) return planned;
    return {
        ...planned,
        reps: planned.reps ?? last.reps,
        weight_kg: planned.weight_kg ?? last.weight_kg,
        seconds: planned.seconds ?? last.seconds,
        distance_m: planned.distance_m ?? last.distance_m,
    };
}

/**
 * The rows of one exercise. The planned sets, each field from the target or else last time's same set. A saved session's sets
 * come first, ticked; planned sets beyond them follow, unticked. No plan and nothing saved: one empty row (or last time's first).
 */
export function buildRows(item: WorkoutItem | undefined, measure: Measure, last: SessionSet[] | undefined, saved: SessionSet[]): RowState[] {
    const planned = item ? plannedSets(item) : [];
    const rows = [
        ...saved.map((set) => rowFromSet(set, measure, true)),
        ...planned.slice(saved.length).map((set, i) => rowFromSet(withLast(set, last?.[saved.length + i]), measure, false)),
    ];
    if (rows.length === 0) {
        const blank: SessionSet = { exercise_id: '', set_no: 1, reps: null, weight_kg: null, seconds: null, distance_m: null };
        rows.push(rowFromSet(withLast(blank, last?.[0]), measure, false));
    }
    return rows.slice(0, SESSION_SET_NO.max);
}

/** The exercises of the screen: the workout's, in order, then any exercise a saved session has that the workout no longer lists. */
export function buildExercises(args: {
    items: WorkoutItem[];
    measureOf: (exerciseId: string) => Measure;
    lastOf: (exerciseId: string) => LastNumbers | undefined;
    saved: SessionSet[];
}): ExerciseRows[] {
    const ids = args.items.map((item) => item.exercise_id);
    for (const set of args.saved) if (!ids.includes(set.exercise_id)) ids.push(set.exercise_id);
    return ids.map((id) => ({
        exerciseId: id,
        rows: buildRows(
            args.items.find((item) => item.exercise_id === id),
            args.measureOf(id),
            args.lastOf(id)?.sets,
            args.saved.filter((set) => set.exercise_id === id)
        ),
    }));
}

// ---- editing the rows (all return new arrays) ----

export function patchRow(exercises: ExerciseRows[], exerciseIndex: number, rowIndex: number, patch: Partial<RowState>): ExerciseRows[] {
    return exercises.map((ex, i) =>
        i !== exerciseIndex ? ex : { ...ex, rows: ex.rows.map((row, j) => (j === rowIndex ? { ...row, ...patch } : row)) }
    );
}

/** A new unticked row at the end, starting from the numbers of the row before it. Not past the set limit. */
export function addSet(exercises: ExerciseRows[], exerciseIndex: number): ExerciseRows[] {
    return exercises.map((ex, i) => {
        if (i !== exerciseIndex || ex.rows.length >= SESSION_SET_NO.max) return ex;
        return { ...ex, rows: [...ex.rows, { ...ex.rows[ex.rows.length - 1], ticked: false }] };
    });
}

/** Drops the last row; never the only one. */
export function removeLastSet(exercises: ExerciseRows[], exerciseIndex: number): ExerciseRows[] {
    return exercises.map((ex, i) => (i !== exerciseIndex || ex.rows.length <= 1 ? ex : { ...ex, rows: ex.rows.slice(0, -1) }));
}

export function sameRows(a: ExerciseRows[], b: ExerciseRows[]): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

// ---- outcome and what is saved ----

export type Outcome = { status: SessionStatus | 'none'; ticked: number; total: number };

/** Done when every set of every exercise is ticked, partial when some are, none when none are. */
export function outcomeOf(exercises: ExerciseRows[]): Outcome {
    let ticked = 0;
    let total = 0;
    for (const ex of exercises) {
        for (const row of ex.rows) {
            total += 1;
            if (row.ticked) ticked += 1;
        }
    }
    const status = ticked === 0 ? 'none' : ticked === total ? 'done' : 'partial';
    return { status, ticked, total };
}

const sets = (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}`;

export function outcomeText(outcome: Outcome): string {
    if (outcome.status === 'none') return 'Nothing ticked';
    if (outcome.status === 'done') return outcome.total === 1 ? 'Done · 1 set' : `Done · all ${outcome.total} sets`;
    return `Partly · ${outcome.ticked} of ${sets(outcome.total)}`;
}

/** True when a ticked row has a field that is not a valid number: it cannot be saved. */
export function hasBadTick(exercises: ExerciseRows[], measureOf: (exerciseId: string) => Measure): boolean {
    return exercises.some((ex) => ex.rows.some((row) => row.ticked && checkRow(row, measureOf(ex.exerciseId)).bad.length > 0));
}

/** The sets to save: the ticked rows only, renumbered from 1 per exercise. Null when a ticked row is not valid. */
export function setsToSave(exercises: ExerciseRows[], measureOf: (exerciseId: string) => Measure): SessionSet[] | null {
    const out: SessionSet[] = [];
    for (const ex of exercises) {
        let n = 0;
        for (const row of ex.rows) {
            if (!row.ticked) continue;
            const { values, bad } = checkRow(row, measureOf(ex.exerciseId));
            if (bad.length > 0) return null;
            n += 1;
            out.push({ exercise_id: ex.exerciseId, set_no: n, ...values });
        }
    }
    return out;
}

// ---- time ----

/** Elapsed whole minutes for the Duration field, between 1 and 600. */
export function elapsedMinutes(startedAt: number, now: number): number {
    const minutes = Math.round((now - startedAt) / 60000);
    return Math.max(SESSION_DURATION_MIN.min, Math.min(SESSION_DURATION_MIN.max, minutes));
}

/** The Duration field: empty is valid (no duration); otherwise a whole number of minutes in range. */
export function parseMinutes(text: string): { value: number | null; valid: boolean } {
    const t = text.trim();
    if (t === '') return { value: null, valid: true };
    const n = Number(t);
    const ok = /^\d+$/.test(t) && n >= SESSION_DURATION_MIN.min && n <= SESSION_DURATION_MIN.max;
    return ok ? { value: n, valid: true } : { value: null, valid: false };
}

/** A running time: "12:34", or "1:02:03" from an hour on. */
export function formatClock(ms: number): string {
    return secondsText(Math.max(0, Math.floor(ms / 1000)));
}

/** The local time of day of a moment: "18:05". */
export function timeOfDay(timestamp: number): string {
    const d = new Date(timestamp);
    const two = (n: number) => (n < 10 ? `0${n}` : String(n));
    return `${two(d.getHours())}:${two(d.getMinutes())}`;
}

// ---- the draft kept on the phone ----

export const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const draftKey = (entryId: string): string => `session-draft:${entryId}`;

/** What is kept: the rows and the start time, and which saved version of the session (`updated_at`, or null) they were made from. */
export type StoredDraft = { startedAt: number; base: string | null; exercises: ExerciseRows[] };

export function serializeDraft(draft: StoredDraft, now: number): string {
    return JSON.stringify({ v: 1, savedAt: now, ...draft });
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function readRow(v: unknown): RowState | null {
    if (!isRecord(v)) return null;
    const { reps, kg, time, km, ticked } = v;
    if (typeof reps !== 'string' || typeof kg !== 'string' || typeof time !== 'string' || typeof km !== 'string' || typeof ticked !== 'boolean') return null;
    return { reps, kg, time, km, ticked };
}

/** A stored draft, or null when there is none, it is damaged, or it is older than 24 hours. */
export function parseDraft(raw: string | null, now: number): StoredDraft | null {
    if (raw == null) return null;
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!isRecord(value) || value.v !== 1) return null;
    const { savedAt, startedAt, base, exercises } = value;
    if (typeof savedAt !== 'number' || typeof startedAt !== 'number' || !Array.isArray(exercises)) return null;
    if (now - savedAt > DRAFT_MAX_AGE_MS) return null;
    if (base !== null && typeof base !== 'string') return null;
    const parsed: ExerciseRows[] = [];
    for (const ex of exercises) {
        if (!isRecord(ex) || typeof ex.exerciseId !== 'string' || !Array.isArray(ex.rows)) return null;
        const rows = ex.rows.map(readRow);
        if (rows.length === 0 || rows.length > SESSION_SET_NO.max || rows.some((r) => r == null)) return null;
        parsed.push({ exerciseId: ex.exerciseId, rows: rows as RowState[] });
    }
    return { startedAt, base, exercises: parsed };
}

/** The screen's rows with a draft's rows put in for the exercises it has; an exercise the draft lacks keeps its fresh rows. */
export function applyDraft(fresh: ExerciseRows[], draft: StoredDraft): ExerciseRows[] {
    return fresh.map((ex) => draft.exercises.find((d) => d.exerciseId === ex.exerciseId) ?? ex);
}
