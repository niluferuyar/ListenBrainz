# Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

This step explores the final incomplete inactivity periods of all 2,039 users, measured from their last recorded listening date to the dataset's observation cutoff (31 December 2017, inclusive).

To better understand users' listening behaviour before their final recorded activity, the analysis also examines their three most recent completed inactivity gaps, listening frequency during the final three months (three consecutive 30-day periods), total observed activity lifespan (from first to last recorded listening date), and average listening frequency across that lifespan.

By combining these metrics into individual user-level behavioural profiles, the analysis aims to identify patterns of listening activity, changes in engagement, and potential signs of disengagement. By examining these patterns across all users, the analysis aims to gather further evidence to evaluate potential behavioural churn thresholds.

The table below presents sample data from selected user profiles.

### Sample Data — 10 Users with the Longest Final Inactivity Periods

| **`user_name`** | `Dtach` | `kcolebro` | `marionette` | `psi29a` | `lastfmisgarbage` | `white.thief` | `achmad` | `Hezair` | `knodalyte` | `slaypnir` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`first_active_date`** | `2006‑01‑01` | `2008‑02‑07` | `2008‑02‑07` | `2006‑01‑06` | `2008‑11‑06` | `2008‑07‑31` | `2008‑02‑22` | `2009‑12‑21` | `2010‑01‑12` | `2006‑01‑11` |
| **`last_active_date`** | `2007‑12‑27` | `2008‑06‑09` | `2008‑06‑09` | `2008‑06‑16` | `2009‑01‑04` | `2009‑02‑04` | `2009‑12‑19` | `2010‑02‑04` | `2010‑03‑14` | `2010‑04‑03` |
| **`total_active_days`** | `183` | `122` | `122` | `411` | `4` | `38` | `122` | `13` | `4` | `50` |
| **`total_listen_events`** | `6,370` | `9,650` | `9,650` | `26,348` | `135` | `824` | `1,526` | `160` | `26` | `1,876` |
| **`final_inactive_days`** | `3,657` | `3,492` | `3,492` | `3,485` | `3,283` | `3,252` | `2,934` | `2,887` | `2,849` | `2,829` |
| **`previous_gap_1`** | `463` | `1` | `1` | `6` | `56` | `16` | `153` | `8` | `58` | `1,478` |
| **`previous_gap_2`** | `1` | `1` | `1` | `23` | `NULL` | `77` | `85` | `1` | `NULL` | `1` |
| **`previous_gap_3`** | `1` | `NULL` | `NULL` | `17` | `NULL` | `11` | `50` | `1` | `NULL` | `1` |
| **`active_days_per_month_1`** | `1` | `29` | `29` | `5` | `1` | `2` | `1` | `10` | `2` | `3` |
| **`active_days_per_month_2`** | `0` | `29` | `29` | `6` | `3` | `0` | `0` | `NULL` | `0` | `0` |
| **`active_days_per_month_3`** | `0` | `30` | `30` | `15` | `NULL` | `0` | `0` | `NULL` | `NULL` | `0` |

The analysis suggests that the available ListenBrainz data does not provide sufficiently reliable evidence to establish consistent user engagement patterns or define a behavioural churn threshold.

Since ListenBrainz is a voluntary music-tracking platform, users can either track their listening activity continuously or upload their listening history retrospectively. Consequently, prolonged gaps in recorded activity do not necessarily indicate actual inactivity or disengagement from the platform.

As a result, inactivity gaps and listening frequencies cannot be reliably interpreted as definitive measures of user engagement or churn based on the available records alone.

---

## 2. Reproducible SQL Query
- BigQuery DDL script: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)

---

## Conclusion

The initial objective of this study was to answer four key business questions:
- What was the monthly churn rate between 2006 and 2017?
- Why do users take breaks from the platform, and do they eventually return?
- What could be done to keep users engaged with the platform?
- How could user disengagement and churn be prevented?

However, answering these questions requires reliable evidence of user engagement and disengagement patterns, which the available dataset cannot sufficiently provide.

Therefore, the decision was made to discontinue the churn investigation rather than impose a churn threshold unsupported by the data.

Ultimately, this study demonstrates how findings from the exploratory phase of data analysis can influence the direction of an investigation and inform decisions about whether and how to proceed with further analysis.
