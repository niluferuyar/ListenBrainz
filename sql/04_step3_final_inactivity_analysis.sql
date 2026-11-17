-- =============================================================================
-- Step 3: User Disengagement & Final Inactivity Table
-- Source Table: listenbrainz1.listenbrainz.listen_analysis_filtered (2006–2017)
-- Target Table: listenbrainz1.listenbrainz.step3_user_disengagement_analysis
-- Population:   All 2,039 scoped users, ordered by final_inactive_days DESC
-- =============================================================================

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
    inactive_days,
    ROW_NUMBER() OVER (PARTITION BY user_name ORDER BY active_date DESC) AS rn_recent
  FROM ordered_days
  WHERE next_active_date IS NOT NULL
    AND inactive_days >= 1
),
user_gap_summary AS (
  SELECT
    user_name,
    MAX(IF(rn_recent = 1, inactive_days, NULL)) AS previous_gap_1,
    MAX(IF(rn_recent = 2, inactive_days, NULL)) AS previous_gap_2,
    MAX(IF(rn_recent = 3, inactive_days, NULL)) AS previous_gap_3
  FROM completed_gaps
  GROUP BY user_name
),
user_window_counts AS (
  SELECT
    b.user_name,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 29 DAY)
                        AND b.last_active_date
    ) AS raw_active_days_per_month_1,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 59 DAY)
                        AND DATE_SUB(b.last_active_date, INTERVAL 30 DAY)
    ) AS raw_active_days_per_month_2,
    COUNTIF(
      d.active_date BETWEEN DATE_SUB(b.last_active_date, INTERVAL 89 DAY)
                        AND DATE_SUB(b.last_active_date, INTERVAL 60 DAY)
    ) AS raw_active_days_per_month_3
  FROM user_bounds b
  JOIN user_daily d USING (user_name)
  GROUP BY b.user_name
)
SELECT
  b.user_name,
  b.first_active_date,
  b.last_active_date,
  b.total_active_days,
  e.total_listen_events,
  b.final_inactive_days,
  g.previous_gap_1,
  g.previous_gap_2,
  g.previous_gap_3,
  IF(b.observed_span_days >= 29, w.raw_active_days_per_month_1, NULL) AS active_days_per_month_1,
  IF(b.observed_span_days >= 59, w.raw_active_days_per_month_2, NULL) AS active_days_per_month_2,
  IF(b.observed_span_days >= 89, w.raw_active_days_per_month_3, NULL) AS active_days_per_month_3
FROM user_bounds b
JOIN user_event_totals e USING (user_name)
JOIN user_window_counts w USING (user_name)
LEFT JOIN user_gap_summary g USING (user_name)
ORDER BY b.final_inactive_days DESC, b.user_name ASC;
