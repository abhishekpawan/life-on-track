-- Migration 1: base security, app_config, and the failure log (app_logs)
--
-- Adapted from FridgeOwl migrations 20 (no anon access, no GraphQL) and 38 (app_logs). Spec: docs/logging/logging-spec.md.
--
--   1. Nothing in public is reachable without signing in; GraphQL is off.
--   2. app_config (key/value limits) and config_int() to read them.
--   3. set_updated_at(), the shared updated_at trigger.
--   4. app_logs + log_event() (signed-in users write failures) + cleanup_app_logs() nightly.

-- ---------------------------------------------------------------------------------------------------------------
-- 1. No anon access, no GraphQL
-- ---------------------------------------------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;
DROP EXTENSION IF EXISTS pg_graphql;

-- ---------------------------------------------------------------------------------------------------------------
-- 2. app_config
-- ---------------------------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_config (
    key text PRIMARY KEY CHECK (char_length(key) <= 60),
    value text NOT NULL CHECK (char_length(value) <= 200),
    description text CHECK (char_length(description) <= 300)
);
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_config FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.config_int(p_key text, p_default integer)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT coalesce((SELECT value::integer FROM public.app_config WHERE key = p_key), p_default);
$$;
REVOKE ALL ON FUNCTION public.config_int(text, integer) FROM PUBLIC, anon, authenticated;

INSERT INTO public.app_config (key, value, description) VALUES
    ('log_per_user_per_hour', '30', 'Log rows one account may write per hour; more become one log.rate_limited row'),
    ('log_merge_minutes', '10', 'Same account + event + message within this many minutes is merged into one row'),
    ('log_max_rows', '100000', 'Size backstop for app_logs: above this the nightly clean-up removes the oldest info, then warn rows'),
    ('log_keep_days_info', '3', 'Days an info log row is kept in app_logs'),
    ('log_keep_days_warn', '14', 'Days a warn log row is kept in app_logs'),
    ('log_keep_days_error', '30', 'Days an error log row is kept in app_logs')
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------------------------------------------------------------------------
-- 3. updated_at trigger
-- ---------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- 4. app_logs
-- ---------------------------------------------------------------------------------------------------------------
-- user_id has no foreign key on purpose: a log must survive (and never block) an account deletion.
-- Limits mirrored in src/lib/log.ts.
CREATE TABLE IF NOT EXISTS public.app_logs (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level text NOT NULL CHECK (level IN ('error', 'warn', 'info')),
    source text NOT NULL CHECK (source IN ('app', 'db')),
    event text NOT NULL CHECK (event ~ '^[a-z0-9_]+(\.[a-z0-9_]+){1,3}$' AND char_length(event) <= 60),
    message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 200),
    user_id uuid,
    request_id uuid,
    app_version text CHECK (char_length(app_version) <= 40),
    platform text CHECK (char_length(platform) <= 40),
    context jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(context) = 'object' AND pg_column_size(context) <= 1100),
    count integer NOT NULL DEFAULT 1 CHECK (count >= 1),
    first_ts timestamptz NOT NULL DEFAULT now(),
    last_ts timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_logs_last_ts_idx ON public.app_logs (last_ts);
CREATE INDEX IF NOT EXISTS app_logs_event_ts_idx ON public.app_logs (event, last_ts);
CREATE INDEX IF NOT EXISTS app_logs_user_ts_idx ON public.app_logs (user_id, last_ts) WHERE user_id IS NOT NULL;
ALTER TABLE public.app_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_logs FROM PUBLIC, anon, authenticated;

-- Never raises for bad input: a logger that throws is worse than a lost line.
CREATE OR REPLACE FUNCTION public.log_event(
    p_level text,
    p_event text,
    p_message text,
    p_request_id uuid,
    p_app_version text,
    p_platform text,
    p_context jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_message text := left(coalesce(p_message, ''), 200);
    v_context jsonb := '{}'::jsonb;
    v_merge interval := make_interval(mins => public.config_int('log_merge_minutes', 10));
    v_recent integer;
BEGIN
    IF v_user IS NULL THEN
        RAISE EXCEPTION 'not authenticated';
    END IF;
    IF p_level NOT IN ('error', 'warn', 'info') OR p_event IS NULL
        OR p_event !~ '^[a-z0-9_]+(\.[a-z0-9_]+){1,3}$' OR char_length(p_event) > 60 THEN
        RETURN;
    END IF;

    -- Only the allow-listed keys (mirrored in src/lib/log.ts), only short scalar values.
    SELECT coalesce(jsonb_object_agg(k, CASE WHEN jsonb_typeof(v) = 'string' THEN to_jsonb(left(v #>> '{}', 300)) ELSE v END), '{}'::jsonb)
    INTO v_context
    FROM jsonb_each(CASE WHEN jsonb_typeof(p_context) = 'object' THEN p_context ELSE '{}'::jsonb END) AS e(k, v)
    WHERE k IN ('op', 'code', 'status', 'ms', 'count', 'step', 'screen', 'stack', 'which', 'reason', 'type', 'kind', 'slot', 'mode')
        AND jsonb_typeof(v) IN ('string', 'number', 'boolean');
    IF pg_column_size(v_context) > 1000 THEN
        v_context := jsonb_build_object('truncated', true);
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended('log:' || v_user::text, 0));

    UPDATE public.app_logs
    SET count = count + 1, last_ts = now(), context = v_context
    WHERE id = (
        SELECT id FROM public.app_logs
        WHERE user_id = v_user AND event = p_event AND message = v_message AND last_ts > now() - v_merge
        ORDER BY last_ts DESC LIMIT 1
    );
    IF FOUND THEN
        RETURN;
    END IF;

    SELECT count(*) INTO v_recent FROM public.app_logs
    WHERE user_id = v_user AND first_ts > now() - interval '1 hour';
    IF v_recent >= public.config_int('log_per_user_per_hour', 30) THEN
        UPDATE public.app_logs SET count = count + 1, last_ts = now()
        WHERE id = (
            SELECT id FROM public.app_logs
            WHERE user_id = v_user AND event = 'log.rate_limited' AND last_ts > now() - v_merge
            ORDER BY last_ts DESC LIMIT 1
        );
        IF NOT FOUND THEN
            INSERT INTO public.app_logs (level, source, event, message, user_id, app_version, platform)
            VALUES ('warn', 'app', 'log.rate_limited', 'Too many log rows from one account', v_user,
                    left(p_app_version, 40), left(p_platform, 40));
        END IF;
        RETURN;
    END IF;

    INSERT INTO public.app_logs (level, source, event, message, user_id, request_id, app_version, platform, context)
    VALUES (p_level, 'app', p_event, v_message, v_user, p_request_id, left(p_app_version, 40), left(p_platform, 40), v_context);
EXCEPTION
    WHEN OTHERS THEN
        RETURN;
END;
$$;
REVOKE ALL ON FUNCTION public.log_event(text, text, text, uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_event(text, text, text, uuid, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.cleanup_app_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_removed bigint := 0;
    v_part bigint;
    v_total bigint;
    v_over bigint;
BEGIN
    DELETE FROM public.app_logs WHERE level = 'info' AND last_ts < now() - make_interval(days => public.config_int('log_keep_days_info', 3));
    GET DIAGNOSTICS v_part = ROW_COUNT; v_removed := v_removed + v_part;
    DELETE FROM public.app_logs WHERE level = 'warn' AND last_ts < now() - make_interval(days => public.config_int('log_keep_days_warn', 14));
    GET DIAGNOSTICS v_part = ROW_COUNT; v_removed := v_removed + v_part;
    DELETE FROM public.app_logs WHERE level = 'error' AND last_ts < now() - make_interval(days => public.config_int('log_keep_days_error', 30));
    GET DIAGNOSTICS v_part = ROW_COUNT; v_removed := v_removed + v_part;

    SELECT count(*) INTO v_total FROM public.app_logs;
    v_over := v_total - public.config_int('log_max_rows', 100000);
    IF v_over > 0 THEN
        DELETE FROM public.app_logs WHERE id IN (
            SELECT id FROM public.app_logs WHERE level = 'info' ORDER BY last_ts LIMIT v_over);
        GET DIAGNOSTICS v_part = ROW_COUNT; v_removed := v_removed + v_part; v_over := v_over - v_part;
    END IF;
    IF v_over > 0 THEN
        DELETE FROM public.app_logs WHERE id IN (
            SELECT id FROM public.app_logs WHERE level = 'warn' ORDER BY last_ts LIMIT v_over);
        GET DIAGNOSTICS v_part = ROW_COUNT; v_removed := v_removed + v_part;
    END IF;

    INSERT INTO public.app_logs (level, source, event, message, context)
    VALUES ('info', 'db', 'logs.cleanup.done', 'Nightly log clean-up',
            jsonb_build_object('count', v_removed, 'kept', v_total - v_removed));
END;
$$;
REVOKE ALL ON FUNCTION public.cleanup_app_logs() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_app_logs() TO service_role;

DO $cron$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-app-logs') THEN
            PERFORM cron.schedule('cleanup-app-logs', '15 3 * * *', $$ SELECT public.cleanup_app_logs(); $$);
        END IF;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING '[migration 1] Could not schedule cron job: %', SQLERRM;
END;
$cron$;
