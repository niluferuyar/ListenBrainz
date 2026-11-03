-- =============================================================================
-- Step 2: Habitual Listening Frequency (Per-User Median Percentiles) & Long Hiatus Incidence
-- Source Table: listenbrainz1.listenbrainz.listen_analysis_filtered (2006–2017)
-- Methodology:  To avoid heavy listeners and one-off outliers biasing the stats,
--               percentiles (P50, P75, P90, P95, P99) and max gap are first
--               calculated for each user individually (N = 1,972 users) and then
--               aggregated across all users via the median, along with the
--               corresponding cumulative user counts (user_count).
-- =============================================================================

WITH active_days AS (
  SELECT DISTINCT
    user_name,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis_filtered`
),
gaps AS (
  SELECT
    user_name,
    active_date,
    LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date) AS next_active_date,
    DATE_DIFF(
      LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date),
      active_date,
      DAY
    ) - 1 AS inactive_days
  FROM active_days
),
completed_gaps AS (
  SELECT
    user_name,
    inactive_days
  FROM gaps
  WHERE next_active_date IS NOT NULL
    AND inactive_days >= 1
),
per_user_percentiles AS (
  SELECT DISTINCT
    user_name,
    PERCENTILE_CONT(inactive_days, 0.50) OVER (PARTITION BY user_name) AS user_p50,
    PERCENTILE_CONT(inactive_days, 0.75) OVER (PARTITION BY user_name) AS user_p75,
    PERCENTILE_CONT(inactive_days, 0.90) OVER (PARTITION BY user_name) AS user_p90,
    PERCENTILE_CONT(inactive_days, 0.95) OVER (PARTITION BY user_name) AS user_p95,
    PERCENTILE_CONT(inactive_days, 0.99) OVER (PARTITION BY user_name) AS user_p99
  FROM completed_gaps
),
per_user_stats AS (
  SELECT
    g.user_name,
    MAX(g.inactive_days) AS user_max,
    MAX(p.user_p50) AS user_p50,
    MAX(p.user_p75) AS user_p75,
    MAX(p.user_p90) AS user_p90,
    MAX(p.user_p95) AS user_p95,
    MAX(p.user_p99) AS user_p99,
    IF(COUNTIF(g.inactive_days >= 30) > 0, 1, 0) AS has_gap_ge_30d,
    IF(COUNTIF(g.inactive_days >= 60) > 0, 1, 0) AS has_gap_ge_60d,
    IF(COUNTIF(g.inactive_days >= 90) > 0, 1, 0) AS has_gap_ge_90d,
    IF(COUNTIF(g.inactive_days >= 120) > 0, 1, 0) AS has_gap_ge_120d,
    IF(COUNTIF(g.inactive_days >= 150) > 0, 1, 0) AS has_gap_ge_150d,
    IF(COUNTIF(g.inactive_days >= 180) > 0, 1, 0) AS has_gap_ge_180d,
    IF(COUNTIF(g.inactive_days >= 210) > 0, 1, 0) AS has_gap_ge_210d,
    IF(COUNTIF(g.inactive_days >= 240) > 0, 1, 0) AS has_gap_ge_240d,
    IF(COUNTIF(g.inactive_days >= 270) > 0, 1, 0) AS has_gap_ge_270d,
    IF(COUNTIF(g.inactive_days >= 300) > 0, 1, 0) AS has_gap_ge_300d,
    IF(COUNTIF(g.inactive_days >= 330) > 0, 1, 0) AS has_gap_ge_330d,
    IF(COUNTIF(g.inactive_days >= 365) > 0, 1, 0) AS has_gap_ge_365d,
    IF(COUNTIF(g.inactive_days >= 395) > 0, 1, 0) AS has_gap_ge_395d
  FROM completed_gaps g
  JOIN per_user_percentiles p USING (user_name)
  GROUP BY g.user_name
),
median_of_user_stats AS (
  SELECT DISTINCT
    PERCENTILE_CONT(user_p50, 0.50) OVER() AS med_user_p50,
    PERCENTILE_CONT(user_p75, 0.50) OVER() AS med_user_p75,
    PERCENTILE_CONT(user_p90, 0.50) OVER() AS med_user_p90,
    PERCENTILE_CONT(user_p95, 0.50) OVER() AS med_user_p95,
    PERCENTILE_CONT(user_p99, 0.50) OVER() AS med_user_p99,
    PERCENTILE_CONT(user_max, 0.50) OVER() AS p50_user_max,
    PERCENTILE_CONT(user_max, 0.75) OVER() AS p75_user_max,
    PERCENTILE_CONT(user_max, 0.90) OVER() AS p90_user_max,
    PERCENTILE_CONT(user_max, 0.95) OVER() AS p95_user_max,
    PERCENTILE_CONT(user_max, 0.99) OVER() AS p99_user_max
  FROM per_user_stats
)
SELECT
  COUNT(*) AS distinct_users,
  CAST(ROUND(MAX(m.med_user_p50), 0) AS INT64) AS median_of_user_p50,
  CAST(ROUND(MAX(m.med_user_p75), 0) AS INT64) AS median_of_user_p75,
  CAST(ROUND(MAX(m.med_user_p90), 0) AS INT64) AS median_of_user_p90,
  ROUND(MAX(m.med_user_p95), 1) AS median_of_user_p95,
  ROUND(MAX(m.med_user_p99), 1) AS median_of_user_p99,
  CAST(ROUND(MAX(m.p50_user_max), 0) AS INT64) AS p50_of_user_max,
  CAST(ROUND(MAX(m.p75_user_max), 0) AS INT64) AS p75_of_user_max,
  ROUND(MAX(m.p90_user_max), 1) AS p90_of_user_max,
  ROUND(MAX(m.p95_user_max), 1) AS p95_of_user_max,
  ROUND(MAX(m.p99_user_max), 1) AS p99_of_user_max,
  MAX(user_max) AS max_completed_gap_among_users,
  COUNTIF(has_gap_ge_30d = 1) AS users_with_gap_ge_30d,
  ROUND(100.0 * AVG(has_gap_ge_30d), 2) AS pct_users_with_gap_ge_30d,
  COUNTIF(has_gap_ge_60d = 1) AS users_with_gap_ge_60d,
  ROUND(100.0 * AVG(has_gap_ge_60d), 2) AS pct_users_with_gap_ge_60d,
  COUNTIF(has_gap_ge_90d = 1) AS users_with_gap_ge_90d,
  ROUND(100.0 * AVG(has_gap_ge_90d), 2) AS pct_users_with_gap_ge_90d,
  COUNTIF(has_gap_ge_120d = 1) AS users_with_gap_ge_120d,
  ROUND(100.0 * AVG(has_gap_ge_120d), 2) AS pct_users_with_gap_ge_120d,
  COUNTIF(has_gap_ge_150d = 1) AS users_with_gap_ge_150d,
  ROUND(100.0 * AVG(has_gap_ge_150d), 2) AS pct_users_with_gap_ge_150d,
  COUNTIF(has_gap_ge_180d = 1) AS users_with_gap_ge_180d,
  ROUND(100.0 * AVG(has_gap_ge_180d), 2) AS pct_users_with_gap_ge_180d,
  COUNTIF(has_gap_ge_210d = 1) AS users_with_gap_ge_210d,
  ROUND(100.0 * AVG(has_gap_ge_210d), 2) AS pct_users_with_gap_ge_210d,
  COUNTIF(has_gap_ge_240d = 1) AS users_with_gap_ge_240d,
  ROUND(100.0 * AVG(has_gap_ge_240d), 2) AS pct_users_with_gap_ge_240d,
  COUNTIF(has_gap_ge_270d = 1) AS users_with_gap_ge_270d,
  ROUND(100.0 * AVG(has_gap_ge_270d), 2) AS pct_users_with_gap_ge_270d,
  COUNTIF(has_gap_ge_300d = 1) AS users_with_gap_ge_300d,
  ROUND(100.0 * AVG(has_gap_ge_300d), 2) AS pct_users_with_gap_ge_300d,
  COUNTIF(has_gap_ge_330d = 1) AS users_with_gap_ge_330d,
  ROUND(100.0 * AVG(has_gap_ge_330d), 2) AS pct_users_with_gap_ge_330d,
  COUNTIF(has_gap_ge_365d = 1) AS users_with_gap_ge_365d,
  ROUND(100.0 * AVG(has_gap_ge_365d), 2) AS pct_users_with_gap_ge_365d,
  COUNTIF(has_gap_ge_395d = 1) AS users_with_gap_ge_395d,
  ROUND(100.0 * AVG(has_gap_ge_395d), 2) AS pct_users_with_gap_ge_395d
FROM per_user_stats
CROSS JOIN median_of_user_stats m;
