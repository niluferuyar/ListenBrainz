-- =============================================================================
-- Step 1: Dataset Scope, Yearly Record Counts & Distinct Users
-- Project: listenbrainz1
-- Dataset: listenbrainz
-- Table:   listen_analysis
-- =============================================================================

-- 1A. Full Unfiltered Dataset Overview (1970-01-01 00:00:00 UTC to 2018-07-24 16:57:19 UTC)
SELECT
  COUNT(*) AS total_records,
  COUNT(DISTINCT user_name) AS total_distinct_users,
  MIN(listened_at) AS min_listened_at,
  MAX(listened_at) AS max_listened_at
FROM `listenbrainz1.listenbrainz.listen_analysis`;

-- 1B. Yearly Breakdown Across Full Dataset Timeframe (1970–2018)
SELECT
  EXTRACT(YEAR FROM listened_at) AS listen_year,
  COUNT(*) AS record_count,
  COUNT(DISTINCT user_name) AS distinct_users,
  MIN(listened_at) AS min_listened_at,
  MAX(listened_at) AS max_listened_at
FROM `listenbrainz1.listenbrainz.listen_analysis`
GROUP BY listen_year
ORDER BY listen_year ASC;

-- 1C. Scoped Analysis Window Breakdown (2006–2017 Inclusive)
SELECT
  EXTRACT(YEAR FROM listened_at) AS listen_year,
  COUNT(*) AS record_count,
  COUNT(DISTINCT user_name) AS distinct_users
FROM `listenbrainz1.listenbrainz.listen_analysis`
WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
  AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC')
GROUP BY listen_year
ORDER BY listen_year ASC;
