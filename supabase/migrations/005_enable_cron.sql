-- Migration 5: enable pg_cron and schedule the nightly log clean-up
--
-- A new Supabase project has no pg_cron, so migration 1 skipped scheduling cleanup_app_logs(). Applied 2026-12-14.
CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule('cleanup-app-logs', '15 3 * * *', $$ SELECT public.cleanup_app_logs(); $$)
WHERE NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-app-logs');
