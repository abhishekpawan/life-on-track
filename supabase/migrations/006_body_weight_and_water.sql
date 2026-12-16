-- Migration 6: body weight and water (M5)
--
-- Spec: docs/spec/m5-contract.md, docs/spec/data-model.md. Same rules as migration 2: user_id defaults to auth.uid(), RLS
-- "own rows only", anon gets nothing, every value has a check constraint mirrored in src/constants/limits.ts.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. body_weights: at most one weight per day (the app upserts on (user_id, day)); deleting is allowed
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.body_weights (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL,
    kg numeric(4, 1) NOT NULL CHECK (kg BETWEEN 20 AND 400),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day)
);
CREATE TRIGGER body_weights_updated_at BEFORE UPDATE ON public.body_weights
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 2. water_days: the glasses drunk on a day (the app upserts the count; 0 is a valid count)
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE public.water_days (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL,
    glasses smallint NOT NULL CHECK (glasses BETWEEN 0 AND 40),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day)
);
CREATE TRIGGER water_days_updated_at BEFORE UPDATE ON public.water_days
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- 3. settings: whether Today shows the two cards, the daily water goal and the size of a glass
-- ---------------------------------------------------------------------------------------------------------------
ALTER TABLE public.user_settings
    ADD COLUMN track_weight boolean NOT NULL DEFAULT true,
    ADD COLUMN track_water boolean NOT NULL DEFAULT true,
    ADD COLUMN water_goal smallint NOT NULL DEFAULT 8 CHECK (water_goal BETWEEN 1 AND 30),
    ADD COLUMN glass_ml smallint NOT NULL DEFAULT 250 CHECK (glass_ml BETWEEN 50 AND 1000);

-- ---------------------------------------------------------------------------------------------------------------
-- 4. security
-- ---------------------------------------------------------------------------------------------------------------
ALTER TABLE public.body_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_days ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.body_weights, public.water_days FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_weights, public.water_days TO authenticated;

CREATE POLICY body_weights_own ON public.body_weights FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY water_days_own ON public.water_days FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
