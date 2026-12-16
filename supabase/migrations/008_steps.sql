-- Migration 8: daily steps, typed by hand (M5.1)
--
-- Spec: docs/spec/m5-1-contract.md, docs/spec/data-model.md. Same rules as water_days (migration 6): one row per day,
-- user_id defaults to auth.uid(), RLS own rows only, anon gets nothing, limits mirrored in src/constants/limits.ts.

CREATE TABLE public.step_days (
    user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
    day date NOT NULL,
    steps integer NOT NULL CHECK (steps BETWEEN 0 AND 100000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day)
);
CREATE TRIGGER step_days_updated_at BEFORE UPDATE ON public.step_days
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_settings
    ADD COLUMN track_steps boolean NOT NULL DEFAULT true,
    ADD COLUMN step_goal integer NOT NULL DEFAULT 8000 CHECK (step_goal BETWEEN 500 AND 100000);

ALTER TABLE public.step_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.step_days FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.step_days TO authenticated;
CREATE POLICY step_days_own ON public.step_days FOR ALL TO authenticated
    USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
