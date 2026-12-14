-- Migration 2: settings, food library, meals, the plan, and food check-offs
--
-- Spec: docs/spec/product-spec.md, docs/spec/data-model.md.
--
-- Rules (as FridgeOwl): every row belongs to auth.uid() through RLS; anon gets nothing; library rows (food_items, meals) are
-- soft-deleted (deleted_at) and clients have no DELETE on them; limits are check constraints mirrored in src/constants/limits.ts.
-- A "day" is the user's local calendar date, computed in the app.
--
-- plan_entries holds both food slots and the workout slot (migration 3 adds the workout reference), so copying days and
-- weeks is one code path.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. user_settings (one row per user, created by the app on first read with upsert)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.user_settings (
    user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    slots_enabled text[] NOT NULL DEFAULT ARRAY['lunch', 'dinner']
        CHECK (slots_enabled <@ ARRAY['breakfast', 'lunch', 'snacks', 'dinner'] AND cardinality(slots_enabled) BETWEEN 1 AND 4),
    breakfast_time time NOT NULL DEFAULT '08:30',
    lunch_time time NOT NULL DEFAULT '13:30',
    snacks_time time NOT NULL DEFAULT '17:30',
    dinner_time time NOT NULL DEFAULT '20:30',
    remind_slots boolean NOT NULL DEFAULT false,
    remind_plan_week boolean NOT NULL DEFAULT false,
    remind_workout boolean NOT NULL DEFAULT false,
    workout_reminder_time time NOT NULL DEFAULT '07:00',
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER user_settings_updated_at BEFORE UPDATE ON public.user_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 2. food_items
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.food_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    serving text CHECK (serving IS NULL OR char_length(serving) BETWEEN 1 AND 30),
    kcal numeric(6, 1) CHECK (kcal IS NULL OR kcal BETWEEN 0 AND 5000),
    protein_g numeric(5, 1) CHECK (protein_g IS NULL OR protein_g BETWEEN 0 AND 500),
    notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
    is_favourite boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
-- One live item per name (case-insensitive); the app maps 23505 to "You already have a food item with this name".
CREATE UNIQUE INDEX food_items_name_live_idx ON public.food_items (user_id, lower(btrim(name))) WHERE deleted_at IS NULL;
CREATE TRIGGER food_items_updated_at BEFORE UPDATE ON public.food_items
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 3. meals and meal_items (meal_items are written only through save_meal, which replaces them all at once)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.meals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
    slots text[] NOT NULL DEFAULT '{}' CHECK (slots <@ ARRAY['breakfast', 'lunch', 'snacks', 'dinner']),
    notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
    is_favourite boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE UNIQUE INDEX meals_name_live_idx ON public.meals (user_id, lower(btrim(name))) WHERE deleted_at IS NULL;
CREATE TRIGGER meals_updated_at BEFORE UPDATE ON public.meals
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.meal_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    meal_id uuid NOT NULL REFERENCES public.meals (id) ON DELETE CASCADE,
    food_item_id uuid NOT NULL REFERENCES public.food_items (id),
    servings numeric(4, 2) NOT NULL DEFAULT 1 CHECK (servings > 0 AND servings <= 20),
    position smallint NOT NULL CHECK (position BETWEEN 0 AND 29),
    UNIQUE (meal_id, position)
);
CREATE INDEX meal_items_food_idx ON public.meal_items (food_item_id);

-- ---------------------------------------------------------------------------------------------------------------
-- 4. plan_entries: what is planned for a day and slot
-- ---------------------------------------------------------------------------------------------------------------
-- kind 'workout' and its workout_id column arrive in migration 3; the slot list already includes 'workout'.
CREATE TABLE public.plan_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL CHECK (day BETWEEN '2024-01-01' AND '2100-01-01'),
    slot text NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'snacks', 'dinner', 'workout')),
    position smallint NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 19),
    kind text NOT NULL CHECK (kind IN ('meal', 'food', 'note')),
    meal_id uuid REFERENCES public.meals (id),
    food_item_id uuid REFERENCES public.food_items (id),
    servings numeric(4, 2) CHECK (servings IS NULL OR (servings > 0 AND servings <= 20)),
    note text CHECK (note IS NULL OR char_length(btrim(note)) BETWEEN 1 AND 60),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT plan_entries_shape CHECK (
        (kind = 'meal' AND meal_id IS NOT NULL AND food_item_id IS NULL AND note IS NULL AND servings IS NULL)
        OR (kind = 'food' AND food_item_id IS NOT NULL AND meal_id IS NULL AND note IS NULL AND servings IS NOT NULL)
        OR (kind = 'note' AND note IS NOT NULL AND meal_id IS NULL AND food_item_id IS NULL AND servings IS NULL)
    )
);
CREATE INDEX plan_entries_user_day_idx ON public.plan_entries (user_id, day, slot, position);
CREATE TRIGGER plan_entries_updated_at BEFORE UPDATE ON public.plan_entries
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 5. Food check-offs: slot_checks (one per day + food slot) and eaten_entries (swaps and unplanned extras)
-- ---------------------------------------------------------------------------------------------------------------
-- What counts as eaten in a slot: its plan_entries when the check is 'as_planned'; its eaten_entries with reason 'swap'
-- when 'swapped'; nothing when 'skipped'; plus every eaten_entries row with reason 'extra', checked or not.
CREATE TABLE public.slot_checks (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL CHECK (day BETWEEN '2024-01-01' AND '2100-01-01'),
    slot text NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    status text NOT NULL CHECK (status IN ('as_planned', 'swapped', 'skipped')),
    checked_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day, slot)
);

CREATE TABLE public.eaten_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL CHECK (day BETWEEN '2024-01-01' AND '2100-01-01'),
    slot text NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    reason text NOT NULL CHECK (reason IN ('swap', 'extra')),
    kind text NOT NULL CHECK (kind IN ('meal', 'food', 'note')),
    meal_id uuid REFERENCES public.meals (id),
    food_item_id uuid REFERENCES public.food_items (id),
    servings numeric(4, 2) CHECK (servings IS NULL OR (servings > 0 AND servings <= 20)),
    note text CHECK (note IS NULL OR char_length(btrim(note)) BETWEEN 1 AND 60),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT eaten_entries_shape CHECK (
        (kind = 'meal' AND meal_id IS NOT NULL AND food_item_id IS NULL AND note IS NULL AND servings IS NULL)
        OR (kind = 'food' AND food_item_id IS NOT NULL AND meal_id IS NULL AND note IS NULL AND servings IS NOT NULL)
        OR (kind = 'note' AND note IS NOT NULL AND meal_id IS NULL AND food_item_id IS NULL AND servings IS NULL)
    )
);
CREATE INDEX eaten_entries_user_day_idx ON public.eaten_entries (user_id, day, slot);

-- ---------------------------------------------------------------------------------------------------------------
-- 6. Row level security and grants
-- ---------------------------------------------------------------------------------------------------------------
-- Ownership of a referenced row is checked by reading it under RLS: another user's row is invisible, so EXISTS fails.
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slot_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eaten_entries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_settings, public.food_items, public.meals, public.meal_items, public.plan_entries,
    public.slot_checks, public.eaten_entries FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.food_items, public.meals TO authenticated;          -- no DELETE: soft delete
GRANT SELECT, INSERT, DELETE ON public.meal_items TO authenticated;                         -- replaced by save_meal
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plan_entries, public.slot_checks, public.eaten_entries TO authenticated;

CREATE POLICY user_settings_own ON public.user_settings FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY food_items_own ON public.food_items FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY meals_own ON public.meals FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY meal_items_own ON public.meal_items FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (SELECT 1 FROM public.meals m WHERE m.id = meal_id)
        AND EXISTS (SELECT 1 FROM public.food_items f WHERE f.id = food_item_id)
    );
CREATE POLICY plan_entries_own ON public.plan_entries FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND (meal_id IS NULL OR EXISTS (SELECT 1 FROM public.meals m WHERE m.id = meal_id))
        AND (food_item_id IS NULL OR EXISTS (SELECT 1 FROM public.food_items f WHERE f.id = food_item_id))
    );
CREATE POLICY slot_checks_own ON public.slot_checks FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY eaten_entries_own ON public.eaten_entries FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid()))
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND (meal_id IS NULL OR EXISTS (SELECT 1 FROM public.meals m WHERE m.id = meal_id))
        AND (food_item_id IS NULL OR EXISTS (SELECT 1 FROM public.food_items f WHERE f.id = food_item_id))
    );

-- ---------------------------------------------------------------------------------------------------------------
-- 7. Functions (SECURITY INVOKER: RLS applies; parameters only; search_path '')
-- ---------------------------------------------------------------------------------------------------------------

-- Create (p_id null) or update a meal and replace its items. p_items: [{"food_item_id": uuid, "servings": number}, ...]
-- in display order, at most 30. Returns the meal id.
CREATE OR REPLACE FUNCTION public.save_meal(
    p_id uuid, p_name text, p_slots text[], p_notes text, p_is_favourite boolean, p_items jsonb
)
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
        INSERT INTO public.meals (name, slots, notes, is_favourite)
        VALUES (btrim(p_name), coalesce(p_slots, '{}'), nullif(btrim(p_notes), ''), coalesce(p_is_favourite, false))
        RETURNING id INTO v_id;
    ELSE
        UPDATE public.meals
        SET name = btrim(p_name), slots = coalesce(p_slots, '{}'), notes = nullif(btrim(p_notes), ''),
            is_favourite = coalesce(p_is_favourite, false)
        WHERE id = v_id AND deleted_at IS NULL;
        IF NOT FOUND THEN RAISE EXCEPTION 'meal not found' USING ERRCODE = 'P0002'; END IF;
        DELETE FROM public.meal_items WHERE meal_id = v_id;
    END IF;

    INSERT INTO public.meal_items (meal_id, food_item_id, servings, position)
    SELECT v_id, (e.value ->> 'food_item_id')::uuid, coalesce((e.value ->> 'servings')::numeric, 1), (e.ordinality - 1)::smallint
    FROM jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) WITH ORDINALITY AS e(value, ordinality);

    RETURN v_id;
END;
$$;

-- Set, change or clear (p_status null) a food slot's check. Replaces the slot's swap entries; p_swap is required (1 to 10
-- entries) when p_status is 'swapped': [{"kind": "meal"|"food"|"note", "meal_id", "food_item_id", "servings", "note"}].
CREATE OR REPLACE FUNCTION public.set_slot_check(p_day date, p_slot text, p_status text, p_swap jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
    IF p_status = 'swapped' AND (jsonb_typeof(p_swap) IS DISTINCT FROM 'array'
        OR jsonb_array_length(p_swap) NOT BETWEEN 1 AND 10) THEN
        RAISE EXCEPTION 'a swap needs what was eaten instead' USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.eaten_entries WHERE day = p_day AND slot = p_slot AND reason = 'swap';

    IF p_status IS NULL THEN
        DELETE FROM public.slot_checks WHERE day = p_day AND slot = p_slot;
        RETURN;
    END IF;

    INSERT INTO public.slot_checks (day, slot, status, checked_at)
    VALUES (p_day, p_slot, p_status, now())
    ON CONFLICT (user_id, day, slot) DO UPDATE SET status = excluded.status, checked_at = excluded.checked_at;

    IF p_status = 'swapped' THEN
        INSERT INTO public.eaten_entries (day, slot, reason, kind, meal_id, food_item_id, servings, note)
        SELECT p_day, p_slot, 'swap', e ->> 'kind', (e ->> 'meal_id')::uuid, (e ->> 'food_item_id')::uuid,
               CASE WHEN e ->> 'kind' = 'food' THEN coalesce((e ->> 'servings')::numeric, 1) END,
               nullif(btrim(e ->> 'note'), '')
        FROM jsonb_array_elements(p_swap) AS e;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_meal(uuid, text, text[], text, boolean, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_slot_check(date, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_meal(uuid, text, text[], text, boolean, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_slot_check(date, text, text, jsonb) TO authenticated;
