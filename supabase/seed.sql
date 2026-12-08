-- RefillMap Initial Seed (57 Placeholder Blocks + Clearly Labelled Demo Records)
-- Safe to re-run (uses ON CONFLICT DO NOTHING).
-- Note: Coordinates remain NULL so no fake pins are shown on OpenStreetMap.

INSERT INTO public.campus_blocks (
  id,
  block_number,
  block_name,
  latitude,
  longitude,
  description,
  is_placeholder_name,
  is_demo
)
SELECT
  'block-' || n AS id,
  n AS block_number,
  'Block ' || n AS block_name,
  NULL AS latitude,
  NULL AS longitude,
  CASE
    WHEN n IN (14, 25, 32, 34, 38, 55)
      THEN 'Sample demonstration entry for Block ' || n || '. Actual block title and verified GPS coordinates can be added in Admin Mode.'
    ELSE ''
  END AS description,
  true AS is_placeholder_name,
  (n IN (14, 25, 32, 34, 38, 55)) AS is_demo
FROM generate_series(1, 57) AS n
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.water_stations (
  id,
  name,
  block_id,
  floor_or_landmark,
  station_type,
  latitude,
  longitude,
  reported_status,
  last_verified_at,
  verification_source,
  maintenance_status,
  maintenance_notes,
  directions,
  is_demo
)
VALUES
  (
    'STN-14-01',
    'Demo RO Unit — Block 14 Ground',
    'block-14',
    'Ground Floor, near main lobby (Sample record)',
    'RO water station',
    NULL,
    NULL,
    'Working',
    '2026-12-02T09:30:00.000Z',
    'Demo dataset (sample audit)',
    'Routine schedule (demo)',
    'Sample record for testing station status and reporting flow.',
    'Enter Block 14 main corridor and turn left past the notice board (sample placeholder).',
    true
  ),
  (
    'STN-14-02',
    'Demo Water Cooler — Block 14 2nd Floor',
    'block-14',
    '2nd Floor, East staircase landing (Sample record)',
    'Water cooler',
    NULL,
    NULL,
    'Needs verification',
    '2026-11-30T14:15:00.000Z',
    'Demo student report',
    'Pending inspection',
    'Flagged in sample data for low cooling output; awaiting verification.',
    'Take East staircase to 2nd floor; located beside classroom corridor (sample placeholder).',
    true
  ),
  (
    'STN-25-01',
    'Demo RO Station — Block 25 Atrium',
    'block-25',
    'Ground Floor, central corridor (Sample record)',
    'RO water station',
    NULL,
    NULL,
    'Working',
    '2026-12-03T04:45:00.000Z',
    'Demo dataset (sample audit)',
    'Active (demo)',
    'Sample working RO station used in prototype walkthroughs.',
    'Located near the ground-floor central seating area (sample placeholder).',
    true
  ),
  (
    'STN-25-02',
    'Demo Drinking Tap — Block 25 Courtyard',
    'block-25',
    'Outer courtyard wall (Sample record)',
    'Drinking water tap',
    NULL,
    NULL,
    'Reported unavailable',
    '2026-12-01T11:20:00.000Z',
    'Demo admin review',
    'Valve issue reported (demo)',
    'Marked unavailable in demo dataset to illustrate red status indicator.',
    'Outside South exit beside bicycle parking (sample placeholder).',
    true
  ),
  (
    'STN-32-01',
    'Demo Water Cooler — Block 32 1st Floor',
    'block-32',
    '1st Floor, North wing (Sample record)',
    'Water cooler',
    NULL,
    NULL,
    'Working',
    '2026-12-02T16:00:00.000Z',
    'Demo dataset (sample audit)',
    'Active (demo)',
    'Sample station for Block 32 navigation testing.',
    '',
    true
  ),
  (
    'STN-34-01',
    'Demo RO Unit — Block 34 Ground',
    'block-34',
    'Ground Floor, near lift lobby (Sample record)',
    'RO water station',
    NULL,
    NULL,
    'Under maintenance',
    '2026-12-01T08:00:00.000Z',
    'Demo maintenance log',
    'Filter servicing (demo)',
    'Sample maintenance record — replace with verified facility updates.',
    '',
    true
  ),
  (
    'STN-38-01',
    'Demo Cooler — Block 38 Mezzanine',
    'block-38',
    'Mezzanine landing (Sample record)',
    'Water cooler',
    NULL,
    NULL,
    'Needs verification',
    '2026-11-29T10:10:00.000Z',
    'Demo student report',
    'Verification requested',
    'Sample entry demonstrating status review queue.',
    '',
    true
  ),
  (
    'STN-55-01',
    'Demo Refill Point — Block 55',
    'block-55',
    'Ground Floor entrance (Sample record)',
    'Other refill point',
    NULL,
    NULL,
    'Unknown',
    '2026-11-25T12:00:00.000Z',
    'Demo placeholder',
    'Not yet audited',
    'Sample entry illustrating Unknown status.',
    '',
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.issue_reports (
  id,
  station_id,
  block_id,
  issue_category,
  description,
  submitted_at,
  review_status,
  resolution_notes,
  is_demo
)
VALUES
  (
    'REP-DEMO-101',
    'STN-14-02',
    'block-14',
    'Water cooler not functioning',
    'Sample report: Water flow works, but cooling unit seems warm during afternoon hours.',
    '2026-11-30T14:15:00.000Z',
    'Pending',
    '',
    true
  ),
  (
    'REP-DEMO-102',
    'STN-25-02',
    'block-25',
    'Water not flowing',
    'Sample report: Tap handle is loose and no water is coming out.',
    '2026-12-01T10:05:00.000Z',
    'Approved',
    'Sample admin action: Confirmed outage and marked station Reported unavailable.',
    true
  ),
  (
    'REP-DEMO-103',
    'STN-38-01',
    'block-38',
    'Water point appears unclean',
    'Sample report: Drip tray needs cleaning around the drain grate.',
    '2026-11-29T10:10:00.000Z',
    'Pending',
    '',
    true
  )
ON CONFLICT (id) DO NOTHING;
