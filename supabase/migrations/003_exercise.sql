-- Migration 3: exercise library, workouts, the workout slot in the plan, and logged sessions
--
-- Spec: docs/spec/product-spec.md ("Exercise"), docs/spec/data-model.md. Same rules as migration 2.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. exercises (catalogue_id links to the exercise-demo catalogue from M4; free text until then)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.exercises (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    kind text NOT NULL DEFAULT 'strength' CHECK (kind IN ('strength', 'cardio', 'mobility', 'sport', 'other')),
    measure text NOT NULL DEFAULT 'reps' CHECK (measure IN ('reps', 'reps_weight', 'time', 'distance')),
    notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
    catalogue_id text CHECK (catalogue_id IS NULL OR char_length(catalogue_id) BETWEEN 1 AND 80),
    is_favourite boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE UNIQUE INDEX exercises_name_live_idx ON public.exercises (user_id, lower(btrim(name))) WHERE deleted_at IS NULL;
CREATE TRIGGER exercises_updated_at BEFORE UPDATE ON public.exercises
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 2. workouts and workout_exercises (written only through save_workout)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.workouts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
    is_favourite boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE UNIQUE INDEX workouts_name_live_idx ON public.workouts (user_id, lower(btrim(name))) WHERE deleted_at IS NULL;
CREATE TRIGGER workouts_updated_at BEFORE UPDATE ON public.workouts
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.workout_exercises (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    workout_id uuid NOT NULL REFERENCES public.workouts (id) ON DELETE CASCADE,
    exercise_id uuid NOT NULL REFERENCES public.exercises (id),
    position smallint NOT NULL CHECK (position BETWEEN 0 AND 29),
    target_sets smallint CHECK (target_sets IS NULL OR target_sets BETWEEN 1 AND 20),
    target_reps smallint CHECK (target_reps IS NULL OR target_reps BETWEEN 1 AND 500),
    target_weight_kg numeric(5, 1) CHECK (target_weight_kg IS NULL OR target_weight_kg BETWEEN 0 AND 500),
    target_seconds integer CHECK (target_seconds IS NULL OR target_seconds BETWEEN 1 AND 21600),
    target_distance_m integer CHECK (target_distance_m IS NULL OR target_distance_m BETWEEN 1 AND 200000),
    rest_seconds smallint CHECK (rest_seconds IS NULL OR rest_seconds BETWEEN 0 AND 900),
    UNIQUE (workout_id, position)
);
CREATE INDEX workout_exercises_exercise_idx ON public.workout_exercises (exercise_id);

-- ---------------------------------------------------------------------------------------------------------------
-- 3. The workout slot in plan_entries
-- ---------------------------------------------------------------------------------------------------------------
ALTER TABLE public.plan_entries ADD COLUMN workout_id uuid REFERENCES public.workouts (id);
ALTER TABLE public.plan_entries DROP CONSTRAINT plan_entries_kind_check;
ALTER TABLE public.plan_entries ADD CONSTRAINT plan_entries_kind_check CHECK (kind IN ('meal', 'food', 'note', 'workout'));
ALTER TABLE public.plan_entries DROP CONSTRAINT plan_entries_shape;
ALTER TABLE public.plan_entries ADD CONSTRAINT plan_entries_shape CHECK (
    (kind = 'meal' AND meal_id IS NOT NULL AND food_item_id IS NULL AND workout_id IS NULL AND note IS NULL AND servings IS NULL)
    OR (kind = 'food' AND food_item_id IS NOT NULL AND meal_id IS NULL AND workout_id IS NULL AND note IS NULL AND servings IS NOT NULL)
    OR (kind = 'note' AND note IS NOT NULL AND meal_id IS NULL AND food_item_id IS NULL AND workout_id IS NULL AND servings IS NULL)
    OR (kind = 'workout' AND workout_id IS NOT NULL AND meal_id IS NULL AND food_item_id IS NULL AND note IS NULL AND servings IS NULL)
);
-- The workout slot takes workouts and notes; the food slots take meals, food items and notes.
ALTER TABLE public.plan_entries ADD CONSTRAINT plan_entries_slot_kind CHECK (
    (slot = 'workout' AND kind IN ('workout', 'note')) OR (slot <> 'workout' AND kind IN ('meal', 'food', 'note'))
);

DROP POLICY plan_entries_own ON public.plan_entries;
CREATE POLICY plan_entries_own ON public.plan_entries FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND (meal_id IS NULL OR EXISTS (SELECT 1 FROM public.meals m WHERE m.id = meal_id))
        AND (food_item_id IS NULL OR EXISTS (SELECT 1 FROM public.food_items f WHERE f.id = food_item_id))
        AND (workout_id IS NULL OR EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id))
    );

-- ---------------------------------------------------------------------------------------------------------------
-- 4. workout_sessions and session_sets (written only through save_session)
-- ---------------------------------------------------------------------------------------------------------------
-- A session is one planned workout checked off (plan_entry_id set), or an ad-hoc activity (plan_entry_id null; workout_id
-- set for a whole workout, or null with its sets naming the exercises).
CREATE TABLE public.workout_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL CHECK (day BETWEEN '2024-01-01' AND '2100-01-01'),
    plan_entry_id uuid REFERENCES public.plan_entries (id) ON DELETE SET NULL,
    workout_id uuid REFERENCES public.workouts (id),
    status text NOT NULL CHECK (status IN ('done', 'partial', 'skipped')),
    duration_min smallint CHECK (duration_min IS NULL OR duration_min BETWEEN 1 AND 600),
    note text CHECK (note IS NULL OR char_length(note) <= 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
-- One check-off per planned workout.
CREATE UNIQUE INDEX workout_sessions_plan_entry_idx ON public.workout_sessions (plan_entry_id) WHERE plan_entry_id IS NOT NULL;
CREATE INDEX workout_sessions_user_day_idx ON public.workout_sessions (user_id, day);
CREATE TRIGGER workout_sessions_updated_at BEFORE UPDATE ON public.workout_sessions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.session_sets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    session_id uuid NOT NULL REFERENCES public.workout_sessions (id) ON DELETE CASCADE,
    exercise_id uuid NOT NULL REFERENCES public.exercises (id),
    set_no smallint NOT NULL CHECK (set_no BETWEEN 1 AND 50),
    reps smallint CHECK (reps IS NULL OR reps BETWEEN 0 AND 1000),
    weight_kg numeric(5, 1) CHECK (weight_kg IS NULL OR weight_kg BETWEEN 0 AND 500),
    seconds integer CHECK (seconds IS NULL OR seconds BETWEEN 0 AND 21600),
    distance_m integer CHECK (distance_m IS NULL OR distance_m BETWEEN 0 AND 200000),
    UNIQUE (session_id, exercise_id, set_no)
);
-- "Last time's numbers" for an exercise.
CREATE INDEX session_sets_user_exercise_idx ON public.session_sets (user_id, exercise_id);

-- ---------------------------------------------------------------------------------------------------------------
-- 5. Row level security and grants
-- ---------------------------------------------------------------------------------------------------------------
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_sets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.exercises, public.workouts, public.workout_exercises, public.workout_sessions, public.session_sets
    FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.exercises, public.workouts TO authenticated;          -- no DELETE: soft delete
GRANT SELECT, INSERT, DELETE ON public.workout_exercises, public.session_sets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sessions TO authenticated;

CREATE POLICY exercises_own ON public.exercises FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY workouts_own ON public.workouts FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY workout_exercises_own ON public.workout_exercises FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id)
        AND EXISTS (SELECT 1 FROM public.exercises x WHERE x.id = exercise_id)
    );
CREATE POLICY workout_sessions_own ON public.workout_sessions FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND (plan_entry_id IS NULL OR EXISTS (SELECT 1 FROM public.plan_entries p WHERE p.id = plan_entry_id))
        AND (workout_id IS NULL OR EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id))
    );
CREATE POLICY session_sets_own ON public.session_sets FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (SELECT 1 FROM public.workout_sessions s WHERE s.id = session_id)
        AND EXISTS (SELECT 1 FROM public.exercises x WHERE x.id = exercise_id)
    );

-- ---------------------------------------------------------------------------------------------------------------
-- 6. Functions
-- ---------------------------------------------------------------------------------------------------------------

-- Create (p_id null) or update a workout and replace its exercises. p_items, in order, at most 30:
-- [{"exercise_id", "target_sets", "target_reps", "target_weight_kg", "target_seconds", "target_distance_m", "rest_seconds"}]
CREATE OR REPLACE FUNCTION public.save_workout(p_id uuid, p_name text, p_notes text, p_is_favourite boolean, p_items jsonb)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_id uuid := p_id;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    IF jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' OR jsonb_array_length(coalesce(p_items, '[]'::jsonb)) > 30 THEN
        RAISE EXCEPTION 'invalid items' USING ERRCODE = '22023';
    END IF;

    IF v_id IS NULL THEN
        INSERT INTO public.workouts (name, notes, is_favourite)
        VALUES (btrim(p_name), nullif(btrim(p_notes), ''), coalesce(p_is_favourite, false))
        RETURNING id INTO v_id;
    ELSE
        UPDATE public.workouts SET name = btrim(p_name), notes = nullif(btrim(p_notes), ''), is_favourite = coalesce(p_is_favourite, false)
        WHERE id = v_id AND deleted_at IS NULL;
        IF NOT FOUND THEN RAISE EXCEPTION 'workout not found' USING ERRCODE = 'P0002'; END IF;
        DELETE FROM public.workout_exercises WHERE workout_id = v_id;
    END IF;

    INSERT INTO public.workout_exercises (workout_id, exercise_id, position, target_sets, target_reps, target_weight_kg,
                                          target_seconds, target_distance_m, rest_seconds)
    SELECT v_id, (e.value ->> 'exercise_id')::uuid, (e.ordinality - 1)::smallint,
           (e.value ->> 'target_sets')::smallint, (e.value ->> 'target_reps')::smallint, (e.value ->> 'target_weight_kg')::numeric,
           (e.value ->> 'target_seconds')::integer, (e.value ->> 'target_distance_m')::integer, (e.value ->> 'rest_seconds')::smallint
    FROM jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) WITH ORDINALITY AS e(value, ordinality);

    RETURN v_id;
END;
$$;

-- Create (p_id null) or update a session and replace its sets (at most 300):
-- [{"exercise_id", "set_no", "reps", "weight_kg", "seconds", "distance_m"}]. A planned workout has at most one session:
-- saving again for the same p_plan_entry_id updates it. Returns the session id.
CREATE OR REPLACE FUNCTION public.save_session(
    p_id uuid, p_day date, p_plan_entry_id uuid, p_workout_id uuid, p_status text, p_duration_min smallint, p_note text,
    p_sets jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_id uuid := p_id;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    IF jsonb_typeof(coalesce(p_sets, '[]'::jsonb)) <> 'array' OR jsonb_array_length(coalesce(p_sets, '[]'::jsonb)) > 300 THEN
        RAISE EXCEPTION 'invalid sets' USING ERRCODE = '22023';
    END IF;

    IF v_id IS NULL AND p_plan_entry_id IS NOT NULL THEN
        SELECT id INTO v_id FROM public.workout_sessions WHERE plan_entry_id = p_plan_entry_id;
    END IF;

    IF v_id IS NULL THEN
        INSERT INTO public.workout_sessions (day, plan_entry_id, workout_id, status, duration_min, note)
        VALUES (p_day, p_plan_entry_id, p_workout_id, p_status, p_duration_min, nullif(btrim(p_note), ''))
        RETURNING id INTO v_id;
    ELSE
        UPDATE public.workout_sessions
        SET day = p_day, plan_entry_id = p_plan_entry_id, workout_id = p_workout_id, status = p_status,
            duration_min = p_duration_min, note = nullif(btrim(p_note), '')
        WHERE id = v_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'session not found' USING ERRCODE = 'P0002'; END IF;
        DELETE FROM public.session_sets WHERE session_id = v_id;
    END IF;

    INSERT INTO public.session_sets (session_id, exercise_id, set_no, reps, weight_kg, seconds, distance_m)
    SELECT v_id, (e ->> 'exercise_id')::uuid, (e ->> 'set_no')::smallint, (e ->> 'reps')::smallint,
           (e ->> 'weight_kg')::numeric, (e ->> 'seconds')::integer, (e ->> 'distance_m')::integer
    FROM jsonb_array_elements(coalesce(p_sets, '[]'::jsonb)) AS e;

    RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_workout(uuid, text, text, boolean, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_session(uuid, date, uuid, uuid, text, smallint, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_workout(uuid, text, text, boolean, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_session(uuid, date, uuid, uuid, text, smallint, text, jsonb) TO authenticated;
