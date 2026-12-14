-- Migration 4: week templates, and copying / clearing days and weeks of the plan
--
-- Spec: docs/spec/product-spec.md ("Week"), docs/spec/data-model.md.
--
-- Modes: 'fill' copies into a (day, slot) only if that slot has no entries yet; 'replace' clears the target days first.
-- Entries pointing at a removed (soft-deleted) meal, food item or workout are never copied.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. week_templates and template_entries (weekday 1 = Monday ... 7 = Sunday)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.week_templates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX week_templates_name_idx ON public.week_templates (user_id, lower(btrim(name)));
CREATE TRIGGER week_templates_updated_at BEFORE UPDATE ON public.week_templates
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.template_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    template_id uuid NOT NULL REFERENCES public.week_templates (id) ON DELETE CASCADE,
    weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    slot text NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'snacks', 'dinner', 'workout')),
    position smallint NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 19),
    kind text NOT NULL CHECK (kind IN ('meal', 'food', 'note', 'workout')),
    meal_id uuid REFERENCES public.meals (id),
    food_item_id uuid REFERENCES public.food_items (id),
    workout_id uuid REFERENCES public.workouts (id),
    servings numeric(4, 2) CHECK (servings IS NULL OR (servings > 0 AND servings <= 20)),
    note text CHECK (note IS NULL OR char_length(btrim(note)) BETWEEN 1 AND 60)
);
CREATE INDEX template_entries_template_idx ON public.template_entries (template_id);

ALTER TABLE public.week_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.week_templates, public.template_entries FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.week_templates TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.template_entries TO authenticated;

CREATE POLICY week_templates_own ON public.week_templates FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY template_entries_own ON public.template_entries FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (SELECT 1 FROM public.week_templates t WHERE t.id = template_id)
        AND (meal_id IS NULL OR EXISTS (SELECT 1 FROM public.meals m WHERE m.id = meal_id))
        AND (food_item_id IS NULL OR EXISTS (SELECT 1 FROM public.food_items f WHERE f.id = food_item_id))
        AND (workout_id IS NULL OR EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id))
    );

-- ---------------------------------------------------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------------------------------------------------
-- True if the entry's target still exists (not soft-deleted). Runs under RLS (invoker).
CREATE OR REPLACE FUNCTION public.plan_target_live(p_kind text, p_meal uuid, p_food uuid, p_workout uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT CASE p_kind
        WHEN 'meal' THEN EXISTS (SELECT 1 FROM public.meals WHERE id = p_meal AND deleted_at IS NULL)
        WHEN 'food' THEN EXISTS (SELECT 1 FROM public.food_items WHERE id = p_food AND deleted_at IS NULL)
        WHEN 'workout' THEN EXISTS (SELECT 1 FROM public.workouts WHERE id = p_workout AND deleted_at IS NULL)
        ELSE true
    END;
$$;

CREATE OR REPLACE FUNCTION public.check_monday(p_day date)
RETURNS void
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
    IF p_day IS NULL OR extract(isodow FROM p_day) <> 1 THEN
        RAISE EXCEPTION 'week must start on a Monday' USING ERRCODE = '22023';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_mode(p_mode text)
RETURNS void
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
BEGIN
    IF p_mode IS NULL OR p_mode NOT IN ('fill', 'replace') THEN
        RAISE EXCEPTION 'mode must be fill or replace' USING ERRCODE = '22023';
    END IF;
END;
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- 3. Copying and clearing
-- ---------------------------------------------------------------------------------------------------------------

-- Copy one day's plan (all slots, workout included) to up to 14 other days. Returns the number of entries written.
CREATE OR REPLACE FUNCTION public.copy_day(p_from date, p_to date[], p_mode text)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_target date;
    v_part integer;
    v_total integer := 0;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    PERFORM public.check_mode(p_mode);
    IF p_to IS NULL OR cardinality(p_to) NOT BETWEEN 1 AND 14 THEN
        RAISE EXCEPTION 'pick 1 to 14 days' USING ERRCODE = '22023';
    END IF;

    FOREACH v_target IN ARRAY p_to LOOP
        CONTINUE WHEN v_target = p_from;
        IF p_mode = 'replace' THEN
            DELETE FROM public.plan_entries WHERE day = v_target;
        END IF;
        -- One statement: NOT EXISTS sees the target as it was before this insert.
        INSERT INTO public.plan_entries (day, slot, position, kind, meal_id, food_item_id, workout_id, servings, note)
        SELECT v_target, s.slot, s.position, s.kind, s.meal_id, s.food_item_id, s.workout_id, s.servings, s.note
        FROM public.plan_entries s
        WHERE s.day = p_from
          AND public.plan_target_live(s.kind, s.meal_id, s.food_item_id, s.workout_id)
          AND NOT EXISTS (SELECT 1 FROM public.plan_entries t WHERE t.day = v_target AND t.slot = s.slot);
        GET DIAGNOSTICS v_part = ROW_COUNT;
        v_total := v_total + v_part;
    END LOOP;
    RETURN v_total;
END;
$$;

-- Copy the 7 days starting p_from_monday onto the 7 days starting p_to_monday.
CREATE OR REPLACE FUNCTION public.copy_week(p_from_monday date, p_to_monday date, p_mode text)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_total integer := 0;
    i integer;
BEGIN
    PERFORM public.check_monday(p_from_monday);
    PERFORM public.check_monday(p_to_monday);
    IF p_from_monday = p_to_monday THEN RETURN 0; END IF;
    FOR i IN 0..6 LOOP
        v_total := v_total + public.copy_day(p_from_monday + i, ARRAY[p_to_monday + i], p_mode);
    END LOOP;
    RETURN v_total;
END;
$$;

-- Remove every plan entry from p_from to p_to (at most 31 days). Check-offs and logged sessions are kept.
CREATE OR REPLACE FUNCTION public.clear_days(p_from date, p_to date)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_count integer;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    IF p_to < p_from OR p_to - p_from > 30 THEN
        RAISE EXCEPTION 'pick at most 31 days' USING ERRCODE = '22023';
    END IF;
    DELETE FROM public.plan_entries WHERE day BETWEEN p_from AND p_to;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- 4. Templates
-- ---------------------------------------------------------------------------------------------------------------

-- Save the week starting p_monday as a template named p_name. A template with the same name is overwritten.
CREATE OR REPLACE FUNCTION public.save_week_as_template(p_monday date, p_name text)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_id uuid;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    PERFORM public.check_monday(p_monday);

    SELECT id INTO v_id FROM public.week_templates WHERE lower(name) = lower(btrim(p_name));
    IF v_id IS NULL THEN
        INSERT INTO public.week_templates (name) VALUES (btrim(p_name)) RETURNING id INTO v_id;
    ELSE
        UPDATE public.week_templates SET name = btrim(p_name) WHERE id = v_id;
        DELETE FROM public.template_entries WHERE template_id = v_id;
    END IF;

    INSERT INTO public.template_entries (template_id, weekday, slot, position, kind, meal_id, food_item_id, workout_id, servings, note)
    SELECT v_id, (s.day - p_monday + 1)::smallint, s.slot, s.position, s.kind, s.meal_id, s.food_item_id, s.workout_id, s.servings, s.note
    FROM public.plan_entries s
    WHERE s.day BETWEEN p_monday AND p_monday + 6
      AND public.plan_target_live(s.kind, s.meal_id, s.food_item_id, s.workout_id);

    RETURN v_id;
END;
$$;

-- Apply a template to the week starting p_monday. Returns the number of entries written.
CREATE OR REPLACE FUNCTION public.apply_template(p_template_id uuid, p_monday date, p_mode text)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_count integer;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    PERFORM public.check_monday(p_monday);
    PERFORM public.check_mode(p_mode);
    IF NOT EXISTS (SELECT 1 FROM public.week_templates WHERE id = p_template_id) THEN
        RAISE EXCEPTION 'template not found' USING ERRCODE = 'P0002';
    END IF;

    IF p_mode = 'replace' THEN
        DELETE FROM public.plan_entries WHERE day BETWEEN p_monday AND p_monday + 6;
    END IF;

    INSERT INTO public.plan_entries (day, slot, position, kind, meal_id, food_item_id, workout_id, servings, note)
    SELECT p_monday + (t.weekday - 1), t.slot, t.position, t.kind, t.meal_id, t.food_item_id, t.workout_id, t.servings, t.note
    FROM public.template_entries t
    WHERE t.template_id = p_template_id
      AND public.plan_target_live(t.kind, t.meal_id, t.food_item_id, t.workout_id)
      AND NOT EXISTS (
          SELECT 1 FROM public.plan_entries p WHERE p.day = p_monday + (t.weekday - 1) AND p.slot = t.slot
      );
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.plan_target_live(text, uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.check_monday(date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.check_mode(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.copy_day(date, date[], text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.copy_week(date, date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.clear_days(date, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_week_as_template(date, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.apply_template(uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_target_live(text, uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_monday(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_mode(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.copy_day(date, date[], text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.copy_week(date, date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.clear_days(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_week_as_template(date, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_template(uuid, date, text) TO authenticated;
