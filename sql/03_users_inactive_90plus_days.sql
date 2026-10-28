-- =============================================================================
-- Step 3: Returning Users After Extended Inactivity (>= 90 Days)
-- Source Table:  listenbrainz1.listenbrainz.listen_analysis_main (2006–2017)
-- Creates Table: listenbrainz1.listenbrainz.users_inactive_90plus_days
-- =============================================================================

CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.users_inactive_90plus_days` AS
WITH active_days AS (
  SELECT DISTINCT
    user_name,
    DATE(listened_at) AS active_date
  FROM `listenbrainz1.listenbrainz.listen_analysis_main`
  WHERE user_name IS NOT NULL
),
gaps AS (
  SELECT
    user_name,
    DATE_DIFF(
      LEAD(active_date) OVER (PARTITION BY user_name ORDER BY active_date),
      active_date,
      DAY
    ) - 1 AS inactive_days
  FROM active_days
),
user_summary AS (
  SELECT
    user_name,
    MAX(inactive_days) AS max_inactive_days_before_return,
    COUNT(*) AS gte_90_return_count,
    STRING_AGG(CAST(inactive_days AS STRING), ', ' ORDER BY inactive_days DESC) AS all_gte_90_gaps_days
  FROM gaps
  WHERE inactive_days >= 90
  GROUP BY user_name
)
SELECT
  ROW_NUMBER() OVER (ORDER BY max_inactive_days_before_return DESC, gte_90_return_count DESC, user_name) AS rank,
  user_name,
  max_inactive_days_before_return,
  gte_90_return_count,
  all_gte_90_gaps_days
FROM user_summary
ORDER BY rank;
