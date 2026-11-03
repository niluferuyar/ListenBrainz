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
    IF(COUNTIF(g.inactive_days = 1) > 0, 1, 0) AS has_gap_eq_1d,
    IF(COUNTIF(g.inactive_days = 3) > 0, 1, 0) AS has_gap_eq_3d,
    IF(COUNTIF(g.inactive_days = 5) > 0, 1, 0) AS has_gap_eq_5d,
    IF(COUNTIF(g.inactive_days = 9) > 0, 1, 0) AS has_gap_eq_9d,
    IF(COUNTIF(g.inactive_days = 22) > 0, 1, 0) AS has_gap_eq_22d,
    IF(COUNTIF(g.inactive_days > 30) > 0, 1, 0) AS has_gap_gt_30d,
    IF(COUNTIF(g.inactive_days > 60) > 0, 1, 0) AS has_gap_gt_60d,
    IF(COUNTIF(g.inactive_days > 90) > 0, 1, 0) AS has_gap_gt_90d,
    IF(COUNTIF(g.inactive_days > 180) > 0, 1, 0) AS has_gap_gt_180d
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
    PERCENTILE_CONT(user_max, 0.50) OVER() AS med_user_max
  FROM per_user_stats
)
SELECT
  COUNT(*) AS distinct_users,
  ROUND(MAX(m.med_user_p50), 2) AS median_of_user_p50,
  COUNTIF(has_gap_eq_1d = 1) AS distinct_users_at_1d,
  ROUND(MAX(m.med_user_p75), 2) AS median_of_user_p75,
  COUNTIF(has_gap_eq_3d = 1) AS distinct_users_at_3d,
  ROUND(MAX(m.med_user_p90), 2) AS median_of_user_p90,
  COUNTIF(has_gap_eq_5d = 1) AS distinct_users_at_5d,
  ROUND(MAX(m.med_user_p95), 2) AS median_of_user_p95,
  COUNTIF(has_gap_eq_9d = 1) AS distinct_users_at_9d,
  ROUND(MAX(m.med_user_p99), 2) AS median_of_user_p99,
  COUNTIF(has_gap_eq_22d = 1) AS distinct_users_at_22d,
  ROUND(MAX(m.med_user_max), 2) AS median_of_user_max,
  MAX(user_max) AS max_completed_gap_among_users,
  COUNTIF(has_gap_gt_30d = 1) AS users_with_gap_gt_30d,
  ROUND(100.0 * AVG(has_gap_gt_30d), 2) AS pct_users_with_gap_gt_30d,
  COUNTIF(has_gap_gt_60d = 1) AS users_with_gap_gt_60d,
  ROUND(100.0 * AVG(has_gap_gt_60d), 2) AS pct_users_with_gap_gt_60d,
  COUNTIF(has_gap_gt_90d = 1) AS users_with_gap_gt_90d,
  ROUND(100.0 * AVG(has_gap_gt_90d), 2) AS pct_users_with_gap_gt_90d,
  COUNTIF(has_gap_gt_180d = 1) AS users_with_gap_gt_180d,
  ROUND(100.0 * AVG(has_gap_gt_180d), 2) AS pct_users_with_gap_gt_180d
FROM per_user_stats
CROSS JOIN median_of_user_stats m;
