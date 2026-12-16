-- Migration 7: daily calorie target and the body details it is worked out from (M5.1)
--
-- Spec: docs/spec/m5-1-contract.md, docs/spec/data-model.md. All columns are optional (null = not set). Every value has a
-- check constraint mirrored in src/constants/limits.ts. user_settings already has RLS, grants and the updated_at trigger.

ALTER TABLE public.user_settings
    ADD COLUMN kcal_target smallint CHECK (kcal_target BETWEEN 800 AND 6000),
    ADD COLUMN height_cm numeric(4, 1) CHECK (height_cm BETWEEN 100 AND 250),
    ADD COLUMN birth_date date CHECK (birth_date >= DATE '1900-01-01'),
    ADD COLUMN sex text CHECK (sex IN ('female', 'male')),
    ADD COLUMN activity_level text CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
    ADD COLUMN goal_weight_kg numeric(4, 1) CHECK (goal_weight_kg BETWEEN 20 AND 400),
    ADD COLUMN weekly_loss_kg numeric(3, 2) CHECK (weekly_loss_kg BETWEEN 0.10 AND 1.00);
