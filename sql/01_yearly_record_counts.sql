-- =============================================================================
-- Step 1: Dataset Scope, Yearly Record Counts & Scoped Table Creation
-- Project:      listenbrainz1
-- Dataset:      listenbrainz
-- Raw Table:    listen_analysis          (146,914,257 rows | 1970–2018)
-- Scoped Table: listen_analysis_filtered (138,695,873 rows | 2006–2017 inclusive)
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

-- 1C. Create Scoped Analysis Table (2006–2017 Inclusive; 2018 Exclusive)
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.listen_analysis_filtered` AS
SELECT *
FROM `listenbrainz1.listenbrainz.listen_analysis`
WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
  AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC');

-- 1D. Verify Scoped Analysis Table (listen_analysis_filtered) Yearly Breakdown
SELECT
  EXTRACT(YEAR FROM listened_at) AS listen_year,
  COUNT(*) AS record_count,
  COUNT(DISTINCT user_name) AS distinct_users
FROM `listenbrainz1.listenbrainz.listen_analysis_filtered`
GROUP BY listen_year
ORDER BY listen_year ASC;
