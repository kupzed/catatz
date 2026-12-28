-- Migration: 018-user-sessions-cleanup
-- Description: Dedupe session per device, add unique index, cleanup function,
-- and daily pg_cron schedule for 30-day session retention.

-- 1. Mark active sessions idle for more than 30 days as revoked.
UPDATE public.user_sessions
SET revoked_at = now()
WHERE revoked_at IS NULL
  AND COALESCE(last_active_at, created_at) < now() - interval '30 days';

-- 2. Keep only one row per (user_id, device_id), preferring active then newest.
WITH ranked AS (
    SELECT
        id,
        row_number() OVER (
            PARTITION BY user_id, device_id
            ORDER BY
                (revoked_at IS NULL) DESC,
                last_active_at DESC NULLS LAST,
                created_at DESC NULLS LAST,
                id DESC
        ) AS rn
    FROM public.user_sessions
    WHERE device_id IS NOT NULL
)
DELETE FROM public.user_sessions us
USING ranked r
WHERE us.id = r.id
  AND r.rn > 1;

-- 3. Rows without device_id can never be matched by middleware; mark them revoked.
UPDATE public.user_sessions
SET revoked_at = COALESCE(revoked_at, now())
WHERE device_id IS NULL;

-- 4. Enforce one row per user + device.
CREATE UNIQUE INDEX IF NOT EXISTS user_sessions_user_device_uidx
ON public.user_sessions(user_id, device_id);

-- 5. Cleanup function: revoke stale active rows and purge old revoked rows.
CREATE OR REPLACE FUNCTION public.cleanup_user_sessions(p_retention_days integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    deleted_count integer;
BEGIN
    IF p_retention_days IS NULL OR p_retention_days < 1 THEN
        RAISE EXCEPTION 'retention_days must be >= 1';
    END IF;

    UPDATE public.user_sessions
    SET revoked_at = now()
    WHERE revoked_at IS NULL
      AND COALESCE(last_active_at, created_at) < now() - make_interval(days => p_retention_days);

    DELETE FROM public.user_sessions
    WHERE revoked_at IS NOT NULL
      AND revoked_at < now() - make_interval(days => p_retention_days);

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_user_sessions(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_user_sessions(integer) FROM anon, authenticated;

-- 6. Schedule daily cleanup at 03:00 when pg_cron is available.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
        IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-user-sessions') THEN
            PERFORM cron.unschedule((SELECT jobid FROM cron.job WHERE jobname = 'cleanup-user-sessions'));
        END IF;

        PERFORM cron.schedule(
            'cleanup-user-sessions',
            '0 3 * * *',
            'SELECT public.cleanup_user_sessions(30);'
        );
    END IF;
END $$;
