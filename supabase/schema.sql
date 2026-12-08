-- RefillMap (LPU Campus Water Refill Finder — INT335 P16)
-- Supabase PostgreSQL Schema, Validation Constraints, Triggers & Row Level Security (RLS)
-- Run this entire script in your Supabase Dashboard -> SQL Editor.

-- 1. Campus Blocks (57+ blocks)
CREATE TABLE IF NOT EXISTS public.campus_blocks (
  id text PRIMARY KEY,
  block_number integer NOT NULL UNIQUE CHECK (block_number >= 1 AND block_number <= 999),
  block_name text NOT NULL CHECK (char_length(trim(block_name)) BETWEEN 1 AND 120),
  latitude double precision NULL CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude double precision NULL CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  is_placeholder_name boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT campus_blocks_coords_pair CHECK ((latitude IS NULL) = (longitude IS NULL))
);

-- 2. Water Stations
CREATE TABLE IF NOT EXISTS public.water_stations (
  id text PRIMARY KEY,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  block_id text NOT NULL REFERENCES public.campus_blocks(id) ON UPDATE CASCADE ON DELETE CASCADE,
  floor_or_landmark text NOT NULL DEFAULT '' CHECK (char_length(floor_or_landmark) <= 160),
  station_type text NOT NULL CHECK (
    station_type IN (
      'RO water station',
      'Water cooler',
      'Drinking water tap',
      'Other refill point'
    )
  ),
  latitude double precision NULL CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude double precision NULL CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  reported_status text NOT NULL CHECK (
    reported_status IN (
      'Working',
      'Needs verification',
      'Reported unavailable',
      'Under maintenance',
      'Unknown'
    )
  ),
  last_verified_at timestamptz NOT NULL DEFAULT now(),
  verification_source text NOT NULL DEFAULT 'Campus audit team' CHECK (char_length(verification_source) <= 120),
  maintenance_status text NOT NULL DEFAULT '' CHECK (char_length(maintenance_status) <= 120),
  maintenance_notes text NOT NULL DEFAULT '' CHECK (char_length(maintenance_notes) <= 1000),
  directions text NOT NULL DEFAULT '' CHECK (char_length(directions) <= 500),
  is_demo boolean NOT NULL DEFAULT false,
  CONSTRAINT water_stations_coords_pair CHECK ((latitude IS NULL) = (longitude IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_water_stations_block_id ON public.water_stations(block_id);
CREATE INDEX IF NOT EXISTS idx_water_stations_status ON public.water_stations(reported_status);

-- 3. Issue Reports
CREATE TABLE IF NOT EXISTS public.issue_reports (
  id text PRIMARY KEY,
  station_id text NOT NULL,
  block_id text NOT NULL REFERENCES public.campus_blocks(id) ON UPDATE CASCADE ON DELETE CASCADE,
  issue_category text NOT NULL CHECK (
    issue_category IN (
      'Water not flowing',
      'Water cooler not functioning',
      'Water point appears unclean',
      'Water availability problem',
      'Maintenance required',
      'Incorrect station information',
      'Other'
    )
  ),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  review_status text NOT NULL DEFAULT 'Pending' CHECK (
    review_status IN ('Pending', 'Approved', 'Rejected', 'Resolved')
  ),
  resolution_notes text NOT NULL DEFAULT '' CHECK (char_length(resolution_notes) <= 1000),
  is_demo boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_issue_reports_station_id ON public.issue_reports(station_id);
CREATE INDEX IF NOT EXISTS idx_issue_reports_review_status ON public.issue_reports(review_status);
CREATE INDEX IF NOT EXISTS idx_issue_reports_submitted_at ON public.issue_reports(submitted_at DESC);

-- 4. Authorized Admins Registry (managed only via Supabase SQL Editor / service role)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helper function for RLS: checks whether the authenticated user is a registered admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

-- Validate inserted issue reports reference either a valid station in that block or UNLISTED_BLOCK_STATION
CREATE OR REPLACE FUNCTION public.validate_issue_report_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.station_id <> 'UNLISTED_BLOCK_STATION' THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.water_stations
      WHERE id = NEW.station_id AND block_id = NEW.block_id
    ) THEN
      RAISE EXCEPTION 'Invalid station_id (%) for block_id (%)', NEW.station_id, NEW.block_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_issue_report_insert ON public.issue_reports;
CREATE TRIGGER trg_validate_issue_report_insert
BEFORE INSERT ON public.issue_reports
FOR EACH ROW
EXECUTE FUNCTION public.validate_issue_report_insert();

-- Safely flag Working/Unknown stations as "Needs verification" on new public report
-- Never automatically marks a station "Reported unavailable" from a single student report
CREATE OR REPLACE FUNCTION public.handle_new_issue_report()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.station_id <> 'UNLISTED_BLOCK_STATION' THEN
    UPDATE public.water_stations
    SET
      reported_status = 'Needs verification',
      last_verified_at = NEW.submitted_at,
      verification_source = 'Student issue report (needs verification)'
    WHERE id = NEW.station_id
      AND reported_status IN ('Working', 'Unknown');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_new_issue_report ON public.issue_reports;
CREATE TRIGGER trg_handle_new_issue_report
AFTER INSERT ON public.issue_reports
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_issue_report();

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.campus_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Table grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.campus_blocks, public.water_stations, public.issue_reports TO anon, authenticated;
GRANT INSERT ON public.issue_reports TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campus_blocks, public.water_stations TO authenticated;
GRANT UPDATE, DELETE ON public.issue_reports TO authenticated;
GRANT SELECT ON public.admin_users TO authenticated;

-- RLS Policies: campus_blocks
DROP POLICY IF EXISTS "Public read campus_blocks" ON public.campus_blocks;
CREATE POLICY "Public read campus_blocks"
  ON public.campus_blocks
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin write campus_blocks" ON public.campus_blocks;
CREATE POLICY "Admin write campus_blocks"
  ON public.campus_blocks
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: water_stations
DROP POLICY IF EXISTS "Public read water_stations" ON public.water_stations;
CREATE POLICY "Public read water_stations"
  ON public.water_stations
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin write water_stations" ON public.water_stations;
CREATE POLICY "Admin write water_stations"
  ON public.water_stations
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies: issue_reports
DROP POLICY IF EXISTS "Public read issue_reports" ON public.issue_reports;
CREATE POLICY "Public read issue_reports"
  ON public.issue_reports
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public submit pending issue_reports" ON public.issue_reports;
CREATE POLICY "Public submit pending issue_reports"
  ON public.issue_reports
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    review_status = 'Pending'
    AND resolution_notes = ''
    AND is_demo = false
  );

DROP POLICY IF EXISTS "Admin update issue_reports" ON public.issue_reports;
CREATE POLICY "Admin update issue_reports"
  ON public.issue_reports
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin delete issue_reports" ON public.issue_reports;
CREATE POLICY "Admin delete issue_reports"
  ON public.issue_reports
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- RLS Policies: admin_users (users can only check their own admin membership)
DROP POLICY IF EXISTS "Users can check own admin status" ON public.admin_users;
CREATE POLICY "Users can check own admin status"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 6. Enable Realtime sync across connected devices
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.campus_blocks;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.water_stations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_reports;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
