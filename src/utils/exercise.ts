import type { Measure, SessionSet, Workout, WorkoutTarget } from '../types/domain';

/** Text and defaults for numbers the exercise screens show. Pure functions; the output is the same everywhere. */

/** A number with at most `places` decimals and no trailing zeros: 5.25 -> "5.25", 5 -> "5", 42.50 -> "42.5". */
function plain(n: number, places: number): string {
    const factor = 10 ** places;
    return String(Math.round(n * factor) / factor);
}

/** A duration for a person: 45 -> "45 s", 90 -> "1:30", 1800 -> "30 min", 4500 -> "1 h 15 min" (seconds are dropped from an hour on). */
export function formatDuration(seconds: number): string {
    const total = Math.max(0, Math.round(seconds));
    if (total < 60) return `${total} s`;
    if (total < 3600) {
        const m = Math.floor(total / 60);
        const s = total % 60;
        return s === 0 ? `${m} min` : `${m}:${s < 10 ? '0' : ''}${s}`;
    }
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** A distance for a person: 800 -> "800 m", 5000 -> "5 km", 5250 -> "5.25 km" (at most two decimals of a kilometre). */
export function formatDistance(metres: number): string {
    const m = Math.max(0, Math.round(metres));
    return m < 1000 ? `${m} m` : `${plain(m / 1000, 2)} km`;
}

/** A weight: 40 -> "40 kg", 42.5 -> "42.5 kg" (one decimal at most, as the database keeps). */
export function formatKg(kg: number): string {
    return `${plain(kg, 1)} kg`;
}

/**
 * What a person typed for a time: plain seconds ("90"), "m:ss" ("1:30", "30:00") or "h:mm:ss" ("1:05:00"), as seconds.
 * Empty, or anything else (decimals, letters, minutes or seconds over 59 after the first part), is null.
 */
export function parseDuration(text: string): number | null {
    const t = text.trim();
    if (/^\d{1,6}$/.test(t)) return Number(t);
    const m = /^(\d{1,4}):([0-5]?\d)(?::([0-5]?\d))?$/.exec(t);
    if (!m) return null;
    const [first, second, third] = [Number(m[1]), Number(m[2]), m[3] == null ? null : Number(m[3])];
    return third == null ? first * 60 + second : (first * 60 + second) * 60 + third;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The target of one exercise in a workout, by the exercise's measure: reps "3 × 10"; reps_weight "3 × 8 × 40 kg"; time
 * "3 × 45 s" (one set: just "30 min"); distance "5 km". A missing part is left out ("3 sets", "10 reps", "10 reps × 40 kg");
 * nothing set is "". Fields that do not belong to the measure are ignored; rest is not part of it.
 */
export function targetText(target: WorkoutTarget, measure: Measure): string {
    const { target_sets: sets, target_reps: reps, target_weight_kg: kg, target_seconds: seconds, target_distance_m: metres } = target;
    if (measure === 'distance') return metres != null ? formatDistance(metres) : '';
    if (measure === 'time') {
        if (seconds != null) return sets != null && sets > 1 ? `${sets} × ${formatDuration(seconds)}` : formatDuration(seconds);
        return sets != null && sets > 1 ? `${sets} sets` : '';
    }
    let lead = '';
    if (sets != null && reps != null) lead = `${sets} × ${reps}`;
    else if (sets != null) lead = count(sets, 'set', 'sets');
    else if (reps != null) lead = count(reps, 'rep', 'reps');
    if (measure === 'reps_weight' && kg != null) return lead ? `${lead} × ${formatKg(kg)}` : formatKg(kg);
    return lead;
}

/** One logged set by the exercise's measure: "10", "8 × 40 kg", "45 s", "5 km"; nothing set is "Done". */
export function setText(set: SessionSet, measure: Measure): string {
    if (measure === 'time') return set.seconds != null ? formatDuration(set.seconds) : 'Done';
    if (measure === 'distance') return set.distance_m != null ? formatDistance(set.distance_m) : 'Done';
    if (measure === 'reps_weight') {
        if (set.reps != null && set.weight_kg != null) return `${set.reps} × ${formatKg(set.weight_kg)}`;
        if (set.weight_kg != null) return formatKg(set.weight_kg);
    }
    return set.reps != null ? String(set.reps) : 'Done';
}

/**
 * All the sets of one exercise in one line. Every set equal: "3 × 10", "3 × 8 × 40 kg" (one set: as `setText`). Otherwise
 * each set in order: "10, 9, 8"; with weights the unit once at the end: "8 × 40, 8 × 42.5 kg". No sets is "".
 */
export function setsSummary(sets: SessionSet[], measure: Measure): string {
    if (sets.length === 0) return '';
    const texts = sets.map((s) => setText(s, measure));
    if (sets.length === 1) return texts[0];
    if (texts.every((t) => t === texts[0])) return texts[0] === 'Done' ? `${sets.length} sets` : `${sets.length} × ${texts[0]}`;
    if (measure === 'reps_weight' && sets.every((s) => s.weight_kg != null)) {
        const bare = sets.map((s) => (s.reps != null ? `${s.reps} × ${plain(s.weight_kg as number, 1)}` : plain(s.weight_kg as number, 1)));
        return `${bare.join(', ')} kg`;
    }
    return texts.join(', ');
}

/** The sets a target plans: `target_sets` (1 when not set) rows numbered from 1, each with the target's reps, kg, seconds and metres (null when not set). */
export function plannedSets(item: WorkoutTarget & { exercise_id: string }): SessionSet[] {
    const n = Math.max(1, Math.round(item.target_sets ?? 1));
    return Array.from({ length: n }, (_, i) => ({
        exercise_id: item.exercise_id,
        set_no: i + 1,
        reps: item.target_reps,
        weight_kg: item.target_weight_kg,
        seconds: item.target_seconds,
        distance_m: item.target_distance_m,
    }));
}

/** The planned sets of every exercise of a workout, in the workout's order. */
export function workoutPlannedSets(workout: Workout): SessionSet[] {
    return workout.items.flatMap(plannedSets);
}
