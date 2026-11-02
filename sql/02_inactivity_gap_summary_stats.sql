-- =============================================================================
-- Step 2: Per-User Aggregated Inactivity Gap Summary & Percentile Statistics
-- Source Table: listenbrainz1.listenbrainz.listen_analysis_filtered (2006–2017)
-- Methodology:  To avoid heavy listeners biasing the statistics, summary stats
--               (mean, stddev, P50, P75, P90, P95, P99, max, and >Xd rates) are
--               first calculated for each user individually (N = 1,972 users)
--               and then aggregated across all users.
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
    COUNT(*) AS user_gap_count,
    AVG(g.inactive_days) AS user_mean,
    STDDEV_SAMP(g.inactive_days) AS user_stddev,
    MAX(g.inactive_days) AS user_max,
    MAX(p.user_p50) AS user_p50,
    MAX(p.user_p75) AS user_p75,
    MAX(p.user_p90) AS user_p90,
    MAX(p.user_p95) AS user_p95,
    MAX(p.user_p99) AS user_p99,
    100.0 * COUNTIF(g.inactive_days > 30) / COUNT(*) AS user_pct_gt_30d,
    100.0 * COUNTIF(g.inactive_days > 60) / COUNT(*) AS user_pct_gt_60d,
    100.0 * COUNTIF(g.inactive_days > 90) / COUNT(*) AS user_pct_gt_90d,
    100.0 * COUNTIF(g.inactive_days > 180) / COUNT(*) AS user_pct_gt_180d,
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
    PERCENTILE_CONT(user_gap_count, 0.50) OVER() AS med_user_gap_count,
    PERCENTILE_CONT(user_mean, 0.50) OVER() AS med_user_mean,
    PERCENTILE_CONT(user_stddev, 0.50) OVER() AS med_user_stddev,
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
  SUM(user_gap_count) AS total_completed_gaps,
  ROUND(AVG(user_gap_count), 2) AS avg_gaps_per_user,
  ROUND(MAX(m.med_user_gap_count), 2) AS median_gaps_per_user,
  ROUND(AVG(user_mean), 2) AS mean_of_user_means,
  ROUND(AVG(user_stddev), 2) AS mean_of_user_stddevs,
  ROUND(AVG(user_p50), 2) AS mean_of_user_p50,
  ROUND(AVG(user_p75), 2) AS mean_of_user_p75,
  ROUND(AVG(user_p90), 2) AS mean_of_user_p90,
  ROUND(AVG(user_p95), 2) AS mean_of_user_p95,
  ROUND(AVG(user_p99), 2) AS mean_of_user_p99,
  ROUND(AVG(user_max), 2) AS mean_of_user_max,
  ROUND(MAX(m.med_user_mean), 2) AS median_of_user_means,
  ROUND(MAX(m.med_user_stddev), 2) AS median_of_user_stddevs,
  ROUND(MAX(m.med_user_p50), 2) AS median_of_user_p50,
  ROUND(MAX(m.med_user_p75), 2) AS median_of_user_p75,
  ROUND(MAX(m.med_user_p90), 2) AS median_of_user_p90,
  ROUND(MAX(m.med_user_p95), 2) AS median_of_user_p95,
  ROUND(MAX(m.med_user_p99), 2) AS median_of_user_p99,
  ROUND(MAX(m.med_user_max), 2) AS median_of_user_max,
  ROUND(AVG(user_pct_gt_30d), 2) AS mean_user_pct_gt_30d,
  ROUND(AVG(user_pct_gt_60d), 2) AS mean_user_pct_gt_60d,
  ROUND(AVG(user_pct_gt_90d), 2) AS mean_user_pct_gt_90d,
  ROUND(AVG(user_pct_gt_180d), 2) AS mean_user_pct_gt_180d,
  ROUND(100.0 * AVG(has_gap_gt_30d), 2) AS pct_users_with_gap_gt_30d,
  ROUND(100.0 * AVG(has_gap_gt_60d), 2) AS pct_users_with_gap_gt_60d,
  ROUND(100.0 * AVG(has_gap_gt_90d), 2) AS pct_users_with_gap_gt_90d,
  ROUND(100.0 * AVG(has_gap_gt_180d), 2) AS pct_users_with_gap_gt_180d
FROM per_user_stats
CROSS JOIN median_of_user_stats m;
