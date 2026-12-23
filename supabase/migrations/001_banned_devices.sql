-- ============================================================================
-- Migration: 001_banned_devices.sql
-- Project:   BUTEX Anonymous Campus Chat (100% Ephemeral Chat Architecture)
-- Purpose:   The ONLY persistent table in PostgreSQL. Zero chat messages,
--            zero user accounts, and zero plaintext IPs/fingerprints are stored.
-- ============================================================================

-- 1. Single lightweight moderation table
CREATE TABLE IF NOT EXISTS public.banned_devices (
    -- SHA-256 hex digest of (visitorId || ':' || clientIp || ':' || DEVICE_HASH_SALT)
    device_hash      CHAR(64)    PRIMARY KEY CHECK (device_hash ~ '^[0-9a-f]{64}$'),
    ban_type         TEXT        NOT NULL DEFAULT 'none'
                                 CHECK (ban_type IN ('none', 'temp_24h', 'permanent')),
    ban_reason       TEXT        DEFAULT NULL
                                 CHECK (
                                     ban_reason IS NULL OR ban_reason IN (
                                         'mild_profanity_3_strikes',
                                         'severe_harassment',
                                         'community_reports_3x',
                                         'manual_admin'
                                     )
                                 ),
    strike_count     SMALLINT    NOT NULL DEFAULT 0 CHECK (strike_count >= 0),
    ban_count        SMALLINT    NOT NULL DEFAULT 0 CHECK (ban_count >= 0),
    -- Deduplicated SHA-256 device hashes of unique peer reporters in a rolling 24h window
    reporter_hashes  TEXT[]      NOT NULL DEFAULT '{}',
    last_report_at   TIMESTAMPTZ DEFAULT NULL,
    banned_until     TIMESTAMPTZ DEFAULT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial index for sub-millisecond lookup of active bans
CREATE INDEX IF NOT EXISTS idx_banned_devices_active
    ON public.banned_devices (ban_type, banned_until)
    WHERE ban_type <> 'none';

-- 2. Automatic updated_at timestamp trigger
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_banned_devices_updated_at ON public.banned_devices;
CREATE TRIGGER set_banned_devices_updated_at
    BEFORE UPDATE ON public.banned_devices
    FOR EACH ROW
    EXECUTE FUNCTION public.tg_set_updated_at();

-- 3. Strict Row Level Security: ZERO direct browser access via anon/authenticated keys
ALTER TABLE public.banned_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.banned_devices FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.banned_devices TO service_role;

-- 4. RPC: Check active ban status & auto-expire elapsed 24h bans
CREATE OR REPLACE FUNCTION public.check_device_ban(p_device_hash CHAR(64))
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
    SELECT * INTO v_row
    FROM public.banned_devices bd
    WHERE bd.device_hash = p_device_hash
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'none'::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ, 0::SMALLINT;
        RETURN;
    END IF;

    -- Auto-clear expired 24-hour bans
    IF v_row.ban_type = 'temp_24h' AND v_row.banned_until IS NOT NULL AND v_row.banned_until <= NOW() THEN
        UPDATE public.banned_devices AS bd
        SET ban_type        = 'none',
            ban_reason      = NULL,
            banned_until    = NULL,
            strike_count    = 0,
            reporter_hashes = '{}'
        WHERE bd.device_hash = p_device_hash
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

-- 5. RPC: Record profanity/abuse strike (2 warnings -> 3rd strike ban; instant ban for severe)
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

-- 6. RPC: Record unique peer report (3 unique reporters within 24h -> automatic device ban)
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
            -- Reset rolling window if last report was over 24 hours ago
            WHEN public.banned_devices.last_report_at IS NULL
                 OR public.banned_devices.last_report_at < NOW() - INTERVAL '24 hours'
            THEN ARRAY[p_reporter_hash]
            -- Deduplicate reporter hash
            WHEN p_reporter_hash = ANY(public.banned_devices.reporter_hashes)
            THEN public.banned_devices.reporter_hashes
            ELSE array_append(public.banned_devices.reporter_hashes, p_reporter_hash)
        END,
        last_report_at = NOW()
    RETURNING * INTO v_row;

    v_reporters := v_row.reporter_hashes;
    v_count     := COALESCE(cardinality(v_reporters), 0);

    -- Escalate to temporary 12h/24h ban once 3 unique devices report within 24h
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

-- Lock down RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.check_device_ban(CHAR(64)) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_moderation_strike(CHAR(64), TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_unique_report(CHAR(64), CHAR(64)) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.check_device_ban(CHAR(64)) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_moderation_strike(CHAR(64), TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_unique_report(CHAR(64), CHAR(64)) TO service_role;
