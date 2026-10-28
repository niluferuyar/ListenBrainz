-- =============================================================================
-- Step 2: Completed Inactivity Gap Summary & Percentile Statistics
-- Scope:  2006–2017 (inclusive), strictly positive gaps (inactive_days >= 1)
-- Note:   Back-to-back active days (inactive_days = 0) represent continuous
--         daily engagement and are excluded so they do not skew inactivity stats.
-- =============================================================================

WITH active_days AS (
  -- 1. Collapse multiple listens on the same calendar day into a single active day per user
  SELECT DISTINCT
    user_name,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis`
  WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
    AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC')
    AND user_name IS NOT NULL
),
gaps AS (
  -- 2. Order active days chronologically and measure inactive_days between consecutive active days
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
  -- 3. Include only completed inactivity gaps with at least 1 inactive day (inactive_days >= 1)
  SELECT
    user_name,
    inactive_days
  FROM gaps
  WHERE next_active_date IS NOT NULL
    AND inactive_days >= 1
),
exact_percentiles AS (
  -- 4. Compute exact percentiles across completed inactivity gaps
  SELECT DISTINCT
    PERCENTILE_CONT(inactive_days, 0.50) OVER() AS p50,
    PERCENTILE_CONT(inactive_days, 0.75) OVER() AS p75,
    PERCENTILE_CONT(inactive_days, 0.90) OVER() AS p90,
    PERCENTILE_CONT(inactive_days, 0.95) OVER() AS p95,
    PERCENTILE_CONT(inactive_days, 0.99) OVER() AS p99
  FROM completed_gaps
)
SELECT
  COUNT(*) AS total_completed_gaps,
  COUNT(DISTINCT user_name) AS distinct_users,
  ROUND(AVG(inactive_days), 2) AS mean_inactive_days,
  ROUND(STDDEV_SAMP(inactive_days), 2) AS stddev_inactive_days,
  MAX(p.p50) AS p50_median,
  MAX(p.p75) AS p75,
  MAX(p.p90) AS p90,
  MAX(p.p95) AS p95,
  MAX(p.p99) AS p99,
  ROUND(100.0 * COUNTIF(inactive_days > 30) / COUNT(*), 2) AS pct_exceeding_30d,
  ROUND(100.0 * COUNTIF(inactive_days > 60) / COUNT(*), 2) AS pct_exceeding_60d,
  ROUND(100.0 * COUNTIF(inactive_days > 90) / COUNT(*), 2) AS pct_exceeding_90d,
  ROUND(100.0 * COUNTIF(inactive_days > 180) / COUNT(*), 2) AS pct_exceeding_180d
FROM completed_gaps
CROSS JOIN exact_percentiles p;

-- =============================================================================
-- Step 2B: Right-Censoring & Filtered User / Listening Activity Accounting
-- Quantifies the 67 filtered users (25 single-day right-censored + 42 unbroken
-- daily streak then right-censored) and their listening records (660,638 total).
-- =============================================================================

WITH scoped_listens AS (
  SELECT
    user_name,
    listened_at,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis`
  WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
    AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC')
    AND user_name IS NOT NULL
),
user_listen_counts AS (
  SELECT
    user_name,
    COUNT(*) AS total_listens,
    COUNT(DISTINCT active_date) AS active_days_count
  FROM scoped_listens
  GROUP BY user_name
),
active_days AS (
  SELECT DISTINCT user_name, active_date
  FROM scoped_listens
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
user_gap_summary AS (
  SELECT
    user_name,
    COUNTIF(next_active_date IS NULL) AS right_censored_rows,
    COUNTIF(next_active_date IS NOT NULL) AS total_completed_transitions,
    COUNTIF(next_active_date IS NOT NULL AND inactive_days = 0) AS zero_day_transitions,
    COUNTIF(next_active_date IS NOT NULL AND inactive_days >= 1) AS positive_completed_gaps
  FROM gaps
  GROUP BY user_name
)
SELECT
  CASE
    WHEN g.positive_completed_gaps >= 1 THEN '1. Included in Step 2 (>=1 completed inactivity gap of >=1 day)'
    WHEN u.active_days_count = 1 THEN '2. Filtered: Single Active Day Only (purely right-censored, 0 transitions)'
    WHEN g.total_completed_transitions >= 1 AND g.positive_completed_gaps = 0 THEN '3. Filtered: Consecutive Daily Streaks Only (inactive_days=0) then Right-Censored'
  END AS user_category,
  COUNT(*) AS user_count,
  SUM(u.total_listens) AS total_listening_records,
  SUM(u.active_days_count) AS total_active_days,
  ROUND(AVG(u.total_listens), 2) AS avg_listens_per_user,
  ROUND(AVG(u.active_days_count), 2) AS avg_active_days_per_user
FROM user_listen_counts u
JOIN user_gap_summary g USING (user_name)
GROUP BY user_category
ORDER BY user_category;

-- =============================================================================
-- Step 2C: Active-Day Level Right-Censoring & Transition Breakdown
-- Quantifies all 2,765,823 user-active days (138,695,873 listens) across:
--   1. Right-Censored Final Active Day (next_active_date IS NULL): 2,039 rows
--   2. Zero-Day Consecutive Transition (inactive_days = 0): 2,322,640 rows
--   3. Completed Inactivity Gap (inactive_days >= 1): 441,144 rows
-- =============================================================================

WITH scoped_listens AS (
  SELECT
    user_name,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis`
  WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
    AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC')
    AND user_name IS NOT NULL
),
active_days_with_listens AS (
  SELECT
    user_name,
    active_date,
    COUNT(*) AS listens_on_day
  FROM scoped_listens
  GROUP BY user_name, active_date
),
gaps AS (
  SELECT
    user_name,
    active_date,
    listens_on_day,
    LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date) AS next_active_date,
    DATE_DIFF(
      LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date),
      active_date,
      DAY
    ) - 1 AS inactive_days
  FROM active_days_with_listens
)
SELECT
  CASE
    WHEN next_active_date IS NULL THEN 'Right-Censored Final Active Day (next_active_date IS NULL)'
    WHEN inactive_days = 0 THEN 'Zero-Day Consecutive Transition (inactive_days = 0)'
    WHEN inactive_days >= 1 THEN 'Completed Inactivity Gap (inactive_days >= 1)'
  END AS active_day_type,
  COUNT(*) AS active_day_rows,
  COUNT(DISTINCT user_name) AS distinct_users,
  SUM(listens_on_day) AS listening_records_on_those_days
FROM gaps
GROUP BY active_day_type
ORDER BY active_day_type;
