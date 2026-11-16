-- =============================================================================
-- Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis
-- Source Table: listenbrainz1.listenbrainz.listen_analysis_filtered (2006–2017)
-- Observation Cutoff: 2017-12-31 (inclusive, N = 2,039 scoped users)
--
-- Persistent BigQuery Tables Created:
--   1. listenbrainz1.listenbrainz.step3_user_disengagement_analysis (2,039 rows)
--   2. listenbrainz1.listenbrainz.step3_final_inactivity_summary_stats (4 rows)
--   3. listenbrainz1.listenbrainz.step3_frequency_comparison_by_band (5 rows)
--   4. listenbrainz1.listenbrainz.step3_frequency_comparison_by_baseline_tier (3 rows)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. User-Level Analytical Table (N = 2,039 Scoped Users)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` AS
WITH user_event_totals AS (
  SELECT
    user_name,
    COUNT(*) AS total_listen_events
  FROM `listenbrainz1.listenbrainz.listen_analysis_filtered`
  GROUP BY user_name
),
user_daily AS (
  SELECT DISTINCT
    user_name,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis_filtered`
),
user_bounds AS (
  SELECT
    user_name,
    MIN(active_date) AS first_active_date,
    MAX(active_date) AS last_active_date,
    COUNT(*) AS total_active_days,
    DATE_DIFF(MAX(active_date), MIN(active_date), DAY) AS observed_span_days,
    DATE_DIFF(DATE '2017-12-31', MAX(active_date), DAY) AS final_inactive_days
  FROM user_daily
  GROUP BY user_name
),
ordered_days AS (
  SELECT
    user_name,
    active_date,
    LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date) AS next_active_date,
    DATE_DIFF(
      LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date),
      active_date,
      DAY
    ) - 1 AS inactive_days
  FROM user_daily
),
completed_gaps AS (
  SELECT
    user_name,
    active_date AS gap_start_active_date,
    next_active_date AS gap_end_active_date,
    inactive_days,
    ROW_NUMBER() OVER (PARTITION BY user_name ORDER BY active_date DESC) AS rn_recent
  FROM ordered_days
  WHERE next_active_date IS NOT NULL
    AND inactive_days >= 1
),
user_gap_medians AS (
  SELECT DISTINCT
    user_name,
    ROUND(PERCENTILE_CONT(inactive_days, 0.50) OVER (PARTITION BY user_name), 1) AS user_median_completed_gap
  FROM completed_gaps
),
user_gap_summary AS (
  SELECT
    g.user_name,
    COUNT(*) AS completed_gap_count,
    MAX(g.inactive_days) AS user_max_completed_gap,
    MAX(IF(g.rn_recent = 1, g.inactive_days, NULL)) AS previous_gap_1,
    MAX(IF(g.rn_recent = 2, g.inactive_days, NULL)) AS previous_gap_2,
    MAX(IF(g.rn_recent = 3, g.inactive_days, NULL)) AS previous_gap_3,
    MAX(m.user_median_completed_gap) AS user_median_completed_gap
  FROM completed_gaps g
  JOIN user_gap_medians m USING (user_name)
  GROUP BY g.user_name
),
user_window_counts AS (
  SELECT
    b.user_name,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 89 DAY)
                        AND DATE_SUB(b.last_active_date, INTERVAL 60 DAY)
    ) AS raw_active_days_month_3,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 59 DAY)
                        AND DATE_SUB(b.last_active_date, INTERVAL 30 DAY)
    ) AS raw_active_days_month_2,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 29 DAY)
                        AND b.last_active_date
    ) AS raw_active_days_month_1,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 454 DAY)
                        AND DATE_SUB(b.last_active_date, INTERVAL 90 DAY)
    ) AS raw_historical_active_days
  FROM user_bounds b
  JOIN user_daily d USING (user_name)
  GROUP BY b.user_name
),
assembled AS (
  SELECT
    b.user_name,
    b.first_active_date,
    b.last_active_date,
    b.observed_span_days,
    b.total_active_days,
    e.total_listen_events,
    b.final_inactive_days,
    CASE
      WHEN b.final_inactive_days BETWEEN 0 AND 29 THEN '0-29 days'
      WHEN b.final_inactive_days BETWEEN 30 AND 89 THEN '30-89 days'
      WHEN b.final_inactive_days BETWEEN 90 AND 179 THEN '90-179 days'
      WHEN b.final_inactive_days BETWEEN 180 AND 364 THEN '180-364 days'
      ELSE '365+ days'
    END AS final_inactivity_band,
    g.previous_gap_3,
    g.previous_gap_2,
    g.previous_gap_1,
    COALESCE(g.completed_gap_count, 0) AS completed_gap_count,
    g.user_median_completed_gap,
    g.user_max_completed_gap,
    (b.observed_span_days >= 29) AS has_month_1_history,
    (b.observed_span_days >= 59) AS has_month_2_history,
    (b.observed_span_days >= 89) AS has_month_3_history,
    (b.observed_span_days >= 89) AS has_full_recent_history,
    (b.observed_span_days >= 454) AS has_full_baseline_history,
    IF(b.observed_span_days >= 89, w.raw_active_days_month_3, NULL) AS active_days_month_3,
    IF(b.observed_span_days >= 59, w.raw_active_days_month_2, NULL) AS active_days_month_2,
    IF(b.observed_span_days >= 29, w.raw_active_days_month_1, NULL) AS active_days_month_1,
    IF(b.observed_span_days >= 454, w.raw_historical_active_days, NULL) AS historical_active_days,
    IF(
      b.observed_span_days >= 454,
      ROUND(w.raw_historical_active_days * 30.0 / 365.0, 2),
      NULL
    ) AS historical_active_days_per_30
  FROM user_bounds b
  JOIN user_event_totals e USING (user_name)
  JOIN user_window_counts w USING (user_name)
  LEFT JOIN user_gap_summary g USING (user_name)
)
SELECT
  user_name,
  first_active_date,
  last_active_date,
  observed_span_days,
  total_active_days,
  total_listen_events,
  final_inactive_days,
  final_inactivity_band,
  previous_gap_3,
  previous_gap_2,
  previous_gap_1,
  active_days_month_3,
  active_days_month_2,
  active_days_month_1,
  historical_active_days,
  historical_active_days_per_30,
  completed_gap_count,
  user_median_completed_gap,
  user_max_completed_gap,
  has_month_1_history,
  has_month_2_history,
  has_month_3_history,
  has_full_recent_history,
  has_full_baseline_history,
  IF(
    has_full_recent_history,
    active_days_month_3 + active_days_month_2 + active_days_month_1,
    NULL
  ) AS recent_90d_active_days,
  IF(
    has_full_recent_history,
    ROUND((active_days_month_3 + active_days_month_2 + active_days_month_1) / 3.0, 2),
    NULL
  ) AS recent_avg_active_days_per_30,
  IF(
    has_full_recent_history,
    active_days_month_1 - active_days_month_3,
    NULL
  ) AS month_1_vs_month_3_diff,
  IF(
    has_full_baseline_history,
    ROUND(active_days_month_1 - historical_active_days_per_30, 2),
    NULL
  ) AS month_1_vs_baseline_diff,
  IF(
    has_full_baseline_history,
    ROUND(((active_days_month_3 + active_days_month_2 + active_days_month_1) / 3.0) - historical_active_days_per_30, 2),
    NULL
  ) AS recent_avg_vs_baseline_diff,
  IF(
    previous_gap_1 IS NOT NULL,
    final_inactive_days - previous_gap_1,
    NULL
  ) AS final_gap_vs_prev_gap_1_diff,
  IF(
    user_max_completed_gap IS NOT NULL,
    final_inactive_days > user_max_completed_gap,
    NULL
  ) AS final_gap_exceeds_user_max
FROM assembled;

-- -----------------------------------------------------------------------------
-- 2. Summary Statistics Table for Final Incomplete & Recent Completed Gaps
-- -----------------------------------------------------------------------------
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.step3_final_inactivity_summary_stats` AS
WITH metric_rows AS (
  SELECT
    1 AS metric_order,
    'final_inactive_days' AS metric_name,
    'Final Incomplete Inactivity Gap (All Scoped Users)' AS metric_label,
    COUNT(*) AS eligible_users,
    MIN(final_inactive_days) AS min_days,
    ROUND(AVG(final_inactive_days), 1) AS mean_days,
    ROUND(STDDEV(final_inactive_days), 1) AS sd_days,
    MAX(p.p25) AS p25_days,
    MAX(p.p50) AS p50_days,
    MAX(p.p75) AS p75_days,
    MAX(p.p90) AS p90_days,
    MAX(p.p95) AS p95_days,
    MAX(p.p99) AS p99_days,
    MAX(final_inactive_days) AS max_days
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  CROSS JOIN (
    SELECT DISTINCT
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.25) OVER(), 1) AS p25,
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.50) OVER(), 1) AS p50,
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.75) OVER(), 1) AS p75,
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.90) OVER(), 1) AS p90,
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.95) OVER(), 1) AS p95,
      ROUND(PERCENTILE_CONT(final_inactive_days, 0.99) OVER(), 1) AS p99
    FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  ) p
  UNION ALL
  SELECT
    2 AS metric_order,
    'previous_gap_3' AS metric_name,
    'Third-Most-Recent Completed Gap (previous_gap_3)' AS metric_label,
    COUNT(previous_gap_3) AS eligible_users,
    MIN(previous_gap_3) AS min_days,
    ROUND(AVG(previous_gap_3), 1) AS mean_days,
    ROUND(STDDEV(previous_gap_3), 1) AS sd_days,
    MAX(p.p25) AS p25_days,
    MAX(p.p50) AS p50_days,
    MAX(p.p75) AS p75_days,
    MAX(p.p90) AS p90_days,
    MAX(p.p95) AS p95_days,
    MAX(p.p99) AS p99_days,
    MAX(previous_gap_3) AS max_days
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  CROSS JOIN (
    SELECT DISTINCT
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.25) OVER(), 1) AS p25,
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.50) OVER(), 1) AS p50,
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.75) OVER(), 1) AS p75,
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.90) OVER(), 1) AS p90,
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.95) OVER(), 1) AS p95,
      ROUND(PERCENTILE_CONT(previous_gap_3, 0.99) OVER(), 1) AS p99
    FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
    WHERE previous_gap_3 IS NOT NULL
  ) p
  WHERE previous_gap_3 IS NOT NULL
  UNION ALL
  SELECT
    3 AS metric_order,
    'previous_gap_2' AS metric_name,
    'Second-Most-Recent Completed Gap (previous_gap_2)' AS metric_label,
    COUNT(previous_gap_2) AS eligible_users,
    MIN(previous_gap_2) AS min_days,
    ROUND(AVG(previous_gap_2), 1) AS mean_days,
    ROUND(STDDEV(previous_gap_2), 1) AS sd_days,
    MAX(p.p25) AS p25_days,
    MAX(p.p50) AS p50_days,
    MAX(p.p75) AS p75_days,
    MAX(p.p90) AS p90_days,
    MAX(p.p95) AS p95_days,
    MAX(p.p99) AS p99_days,
    MAX(previous_gap_2) AS max_days
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  CROSS JOIN (
    SELECT DISTINCT
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.25) OVER(), 1) AS p25,
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.50) OVER(), 1) AS p50,
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.75) OVER(), 1) AS p75,
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.90) OVER(), 1) AS p90,
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.95) OVER(), 1) AS p95,
      ROUND(PERCENTILE_CONT(previous_gap_2, 0.99) OVER(), 1) AS p99
    FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
    WHERE previous_gap_2 IS NOT NULL
  ) p
  WHERE previous_gap_2 IS NOT NULL
  UNION ALL
  SELECT
    4 AS metric_order,
    'previous_gap_1' AS metric_name,
    'Most Recent Completed Gap (previous_gap_1)' AS metric_label,
    COUNT(previous_gap_1) AS eligible_users,
    MIN(previous_gap_1) AS min_days,
    ROUND(AVG(previous_gap_1), 1) AS mean_days,
    ROUND(STDDEV(previous_gap_1), 1) AS sd_days,
    MAX(p.p25) AS p25_days,
    MAX(p.p50) AS p50_days,
    MAX(p.p75) AS p75_days,
    MAX(p.p90) AS p90_days,
    MAX(p.p95) AS p95_days,
    MAX(p.p99) AS p99_days,
    MAX(previous_gap_1) AS max_days
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  CROSS JOIN (
    SELECT DISTINCT
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.25) OVER(), 1) AS p25,
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.50) OVER(), 1) AS p50,
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.75) OVER(), 1) AS p75,
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.90) OVER(), 1) AS p90,
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.95) OVER(), 1) AS p95,
      ROUND(PERCENTILE_CONT(previous_gap_1, 0.99) OVER(), 1) AS p99
    FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
    WHERE previous_gap_1 IS NOT NULL
  ) p
  WHERE previous_gap_1 IS NOT NULL
)
SELECT * FROM metric_rows ORDER BY metric_order;

-- -----------------------------------------------------------------------------
-- 3. Aggregated Listening Frequency & Previous-Gap Comparison by Final Band
-- -----------------------------------------------------------------------------
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.step3_frequency_comparison_by_band` AS
WITH band_base AS (
  SELECT
    final_inactivity_band,
    CASE final_inactivity_band
      WHEN '0-29 days' THEN 1
      WHEN '30-89 days' THEN 2
      WHEN '90-179 days' THEN 3
      WHEN '180-364 days' THEN 4
      ELSE 5
    END AS band_order,
    COUNT(*) AS n_total_users,
    ROUND(100.0 * COUNT(*) / 2039.0, 2) AS pct_of_all_users,
    COUNTIF(completed_gap_count >= 1) AS n_with_completed_gaps,
    ROUND(AVG(user_median_completed_gap), 1) AS mean_user_med_gap,
    ROUND(AVG(user_max_completed_gap), 1) AS mean_user_max_gap,
    ROUND(AVG(previous_gap_3), 1) AS mean_prev_gap_3,
    ROUND(AVG(previous_gap_2), 1) AS mean_prev_gap_2,
    ROUND(AVG(previous_gap_1), 1) AS mean_prev_gap_1,
    COUNTIF(user_max_completed_gap >= 90) AS n_hist_gap_ge_90d,
    ROUND(100.0 * COUNTIF(user_max_completed_gap >= 90) / NULLIF(COUNTIF(completed_gap_count >= 1), 0), 2) AS pct_hist_gap_ge_90d,
    COUNTIF(user_max_completed_gap >= 365) AS n_hist_gap_ge_365d,
    ROUND(100.0 * COUNTIF(user_max_completed_gap >= 365) / NULLIF(COUNTIF(completed_gap_count >= 1), 0), 2) AS pct_hist_gap_ge_365d,
    COUNTIF(final_gap_exceeds_user_max) AS n_final_gt_user_max,
    ROUND(100.0 * COUNTIF(final_gap_exceeds_user_max) / NULLIF(COUNTIF(completed_gap_count >= 1), 0), 2) AS pct_final_gt_user_max,
    COUNTIF(has_full_recent_history) AS n_full_recent_90d,
    ROUND(AVG(IF(has_full_recent_history, active_days_month_3, NULL)), 2) AS mean_m3,
    ROUND(AVG(IF(has_full_recent_history, active_days_month_2, NULL)), 2) AS mean_m2,
    ROUND(AVG(IF(has_full_recent_history, active_days_month_1, NULL)), 2) AS mean_m1,
    ROUND(AVG(month_1_vs_month_3_diff), 2) AS mean_m1_minus_m3,
    ROUND(100.0 * COUNTIF(has_full_recent_history AND active_days_month_1 < active_days_month_3) / NULLIF(COUNTIF(has_full_recent_history), 0), 2) AS pct_m1_lt_m3,
    COUNTIF(has_full_baseline_history) AS n_full_baseline_365d,
    ROUND(AVG(historical_active_days_per_30), 2) AS mean_hist_per_30,
    ROUND(AVG(IF(has_full_baseline_history, active_days_month_3, NULL)), 2) AS mean_m3_base,
    ROUND(AVG(IF(has_full_baseline_history, active_days_month_2, NULL)), 2) AS mean_m2_base,
    ROUND(AVG(IF(has_full_baseline_history, active_days_month_1, NULL)), 2) AS mean_m1_base,
    ROUND(AVG(month_1_vs_baseline_diff), 2) AS mean_m1_vs_base_diff,
    ROUND(AVG(recent_avg_vs_baseline_diff), 2) AS mean_recent_avg_vs_base_diff,
    ROUND(100.0 * COUNTIF(has_full_baseline_history AND active_days_month_1 < historical_active_days_per_30) / NULLIF(COUNTIF(has_full_baseline_history), 0), 2) AS pct_m1_below_base
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  GROUP BY final_inactivity_band, band_order
),
band_medians AS (
  SELECT DISTINCT
    final_inactivity_band,
    ROUND(PERCENTILE_CONT(final_inactive_days, 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_final_gap,
    ROUND(PERCENTILE_CONT(user_median_completed_gap, 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_user_med_gap,
    ROUND(PERCENTILE_CONT(user_max_completed_gap, 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_user_max_gap,
    ROUND(PERCENTILE_CONT(previous_gap_1, 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_prev_gap_1,
    ROUND(PERCENTILE_CONT(IF(has_full_recent_history, active_days_month_3, NULL), 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_m3,
    ROUND(PERCENTILE_CONT(IF(has_full_recent_history, active_days_month_2, NULL), 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_m2,
    ROUND(PERCENTILE_CONT(IF(has_full_recent_history, active_days_month_1, NULL), 0.50) OVER (PARTITION BY final_inactivity_band), 1) AS p50_m1,
    ROUND(PERCENTILE_CONT(historical_active_days_per_30, 0.50) OVER (PARTITION BY final_inactivity_band), 2) AS p50_hist_per_30
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
)
SELECT *
FROM band_base
JOIN band_medians USING (final_inactivity_band)
ORDER BY band_order;

-- -----------------------------------------------------------------------------
-- 4. Aggregated Listening Frequency Comparison by Historical Regularity Tier
-- -----------------------------------------------------------------------------
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.step3_frequency_comparison_by_baseline_tier` AS
WITH tiers AS (
  SELECT
    *,
    CASE
      WHEN historical_active_days_per_30 < 10 THEN '1. Infrequent (<10 active days/30d)'
      WHEN historical_active_days_per_30 < 20 THEN '2. Moderate (10-19.99 active days/30d)'
      ELSE '3. Regular/Heavy (20-30 active days/30d)'
    END AS baseline_tier
  FROM `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`
  WHERE has_full_baseline_history
),
tier_meds AS (
  SELECT DISTINCT
    baseline_tier,
    ROUND(PERCENTILE_CONT(historical_active_days_per_30, 0.50) OVER (PARTITION BY baseline_tier), 2) AS p50_hist_30,
    ROUND(PERCENTILE_CONT(active_days_month_3, 0.50) OVER (PARTITION BY baseline_tier), 1) AS p50_m3,
    ROUND(PERCENTILE_CONT(active_days_month_2, 0.50) OVER (PARTITION BY baseline_tier), 1) AS p50_m2,
    ROUND(PERCENTILE_CONT(active_days_month_1, 0.50) OVER (PARTITION BY baseline_tier), 1) AS p50_m1,
    ROUND(PERCENTILE_CONT(recent_avg_vs_baseline_diff, 0.50) OVER (PARTITION BY baseline_tier), 2) AS p50_recent_vs_base_diff,
    ROUND(PERCENTILE_CONT(final_inactive_days, 0.50) OVER (PARTITION BY baseline_tier), 1) AS p50_final_inactive_days
  FROM tiers
)
SELECT
  t.baseline_tier,
  COUNT(*) AS n_users,
  ROUND(100.0 * COUNT(*) / 1700.0, 2) AS pct_of_baseline_cohort,
  ROUND(AVG(t.historical_active_days_per_30), 2) AS mean_hist_30,
  MAX(m.p50_hist_30) AS p50_hist_30,
  ROUND(AVG(t.active_days_month_3), 2) AS mean_m3,
  MAX(m.p50_m3) AS p50_m3,
  ROUND(AVG(t.active_days_month_2), 2) AS mean_m2,
  MAX(m.p50_m2) AS p50_m2,
  ROUND(AVG(t.active_days_month_1), 2) AS mean_m1,
  MAX(m.p50_m1) AS p50_m1,
  ROUND(AVG(t.recent_avg_active_days_per_30), 2) AS mean_recent_avg_30,
  ROUND(AVG(t.recent_avg_vs_baseline_diff), 2) AS mean_recent_vs_base_diff,
  MAX(m.p50_recent_vs_base_diff) AS p50_recent_vs_base_diff,
  ROUND(100.0 * COUNTIF(t.recent_avg_active_days_per_30 < t.historical_active_days_per_30) / COUNT(*), 2) AS pct_recent_below_base,
  ROUND(AVG(t.final_inactive_days), 1) AS mean_final_inactive_days,
  MAX(m.p50_final_inactive_days) AS p50_final_inactive_days,
  ROUND(100.0 * COUNTIF(t.final_inactive_days >= 365) / COUNT(*), 2) AS pct_final_ge_365d
FROM tiers t
JOIN tier_meds m USING (baseline_tier)
GROUP BY t.baseline_tier
ORDER BY t.baseline_tier;
