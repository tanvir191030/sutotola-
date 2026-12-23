-- ============================================================================
-- Migration: 002_temp_ban_policy.sql
-- Purpose:   Updates moderation RPCs so bans are temporary (12h–24h) instead of
--            permanent, and mild profanity allows 3 warnings before 4th-strike block.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_moderation_strike(
    p_device_hash CHAR(64),
    p_severity    TEXT -- 'mild' | 'severe'
)
RETURNS TABLE (
    is_banned    BOOLEAN,
    ban_type     TEXT,
    ban_reason   TEXT,
    banned_until TIMESTAMPTZ,
    strike_count SMALLINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row public.banned_devices%ROWTYPE;
BEGIN
    IF p_severity NOT IN ('mild', 'severe') THEN
        RAISE EXCEPTION 'Invalid severity: %', p_severity;
    END IF;

    IF p_severity = 'severe' THEN
        INSERT INTO public.banned_devices (
            device_hash, ban_type, ban_reason, strike_count, ban_count, banned_until
        )
        VALUES (
            p_device_hash, 'temp_24h', 'severe_harassment', 4, 1, NOW() + INTERVAL '24 hours'
        )
        ON CONFLICT (device_hash) DO UPDATE
        SET ban_type     = 'temp_24h',
            ban_reason   = 'severe_harassment',
            strike_count = GREATEST(public.banned_devices.strike_count + 1, 4),
            ban_count    = public.banned_devices.ban_count + 1,
            banned_until = NOW() + INTERVAL '24 hours'
        RETURNING * INTO v_row;
    ELSE
        -- Mild profanity: Strikes 1..3 warn; Strike 4 triggers 12h ban (24h for repeat offenders)
        INSERT INTO public.banned_devices (
            device_hash, ban_type, strike_count
        )
        VALUES (
            p_device_hash, 'none', 1
        )
        ON CONFLICT (device_hash) DO UPDATE
        SET strike_count = CASE
                WHEN public.banned_devices.ban_type = 'temp_24h'
                     AND public.banned_devices.banned_until <= NOW()
                THEN 1
                ELSE public.banned_devices.strike_count + 1
            END,
            ban_type = CASE
                WHEN (
                    CASE
                        WHEN public.banned_devices.ban_type = 'temp_24h'
                             AND public.banned_devices.banned_until <= NOW()
                        THEN 1
                        ELSE public.banned_devices.strike_count + 1
                    END
                ) >= 4 THEN 'temp_24h'
                ELSE 'none'
            END,
            ban_reason = CASE
                WHEN (
                    CASE
                        WHEN public.banned_devices.ban_type = 'temp_24h'
                             AND public.banned_devices.banned_until <= NOW()
                        THEN 1
                        ELSE public.banned_devices.strike_count + 1
                    END
                ) >= 4 THEN 'mild_profanity_3_strikes'
                ELSE NULL
            END,
            banned_until = CASE
                WHEN (
                    CASE
                        WHEN public.banned_devices.ban_type = 'temp_24h'
                             AND public.banned_devices.banned_until <= NOW()
                        THEN 1
                        ELSE public.banned_devices.strike_count + 1
                    END
                ) >= 4 THEN
                    CASE
                        WHEN public.banned_devices.ban_count >= 1 THEN NOW() + INTERVAL '24 hours'
                        ELSE NOW() + INTERVAL '12 hours'
                    END
                ELSE NULL
            END,
            ban_count = CASE
                WHEN public.banned_devices.ban_type = 'none'
                     AND (public.banned_devices.strike_count + 1) >= 4
                THEN public.banned_devices.ban_count + 1
                ELSE public.banned_devices.ban_count
            END
        RETURNING * INTO v_row;
    END IF;

    RETURN QUERY SELECT
        (v_row.ban_type <> 'none'),
        v_row.ban_type,
        v_row.ban_reason,
        v_row.banned_until,
        v_row.strike_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_unique_report(
    p_target_hash   CHAR(64),
    p_reporter_hash CHAR(64)
)
RETURNS TABLE (
    is_banned      BOOLEAN,
    ban_type       TEXT,
    banned_until   TIMESTAMPTZ,
    unique_reports INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row       public.banned_devices%ROWTYPE;
    v_reporters TEXT[];
    v_count     INTEGER;
BEGIN
    IF p_target_hash = p_reporter_hash THEN
        RAISE EXCEPTION 'Self-reporting is prohibited';
    END IF;

    INSERT INTO public.banned_devices (
        device_hash, reporter_hashes, last_report_at
    )
    VALUES (
        p_target_hash, ARRAY[p_reporter_hash], NOW()
    )
    ON CONFLICT (device_hash) DO UPDATE
    SET reporter_hashes = CASE
            WHEN public.banned_devices.last_report_at IS NULL
                 OR public.banned_devices.last_report_at < NOW() - INTERVAL '24 hours'
            THEN ARRAY[p_reporter_hash]
            WHEN p_reporter_hash = ANY(public.banned_devices.reporter_hashes)
            THEN public.banned_devices.reporter_hashes
            ELSE array_append(public.banned_devices.reporter_hashes, p_reporter_hash)
        END,
        last_report_at = NOW()
    RETURNING * INTO v_row;

    v_reporters := v_row.reporter_hashes;
    v_count     := COALESCE(cardinality(v_reporters), 0);

    IF v_count >= 3 AND v_row.ban_type = 'none' THEN
        UPDATE public.banned_devices AS bd
        SET ban_type     = 'temp_24h',
            ban_reason   = 'community_reports_3x',
            banned_until = CASE WHEN bd.ban_count >= 1 THEN NOW() + INTERVAL '24 hours' ELSE NOW() + INTERVAL '12 hours' END,
            ban_count    = bd.ban_count + 1
        WHERE bd.device_hash = p_target_hash
        RETURNING * INTO v_row;
    END IF;

    RETURN QUERY SELECT
        (v_row.ban_type <> 'none'),
        v_row.ban_type,
        v_row.banned_until,
        v_count;
END;
$$;
