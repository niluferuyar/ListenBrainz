# Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

## 1. User-Level Analytical Table (`listenbrainz1.listenbrainz.step3_user_disengagement_analysis`)
To examine users' listening behaviour before their final observed inactivity period (`2006–2017` inclusive, cutoff `2017-12-31`), we construct the persistent BigQuery table `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` containing **one row per scoped user (`N = 2,039` users)**, ordered by `final_inactive_days DESC`.

### Data Schema

| Column | Definition |
| :--- | :--- |
| **`user_name`** | Unique user identifier. |
| **`first_active_date`** | First observed UTC listening day (`DATE(listened_at)`). |
| **`last_active_date`** | Last observed UTC listening day (`DATE(listened_at)`). |
| **`total_active_days`** | Total distinct active UTC listening days across `2006–2017`. |
| **`total_listen_events`** | Total listening records (`listened_at`) across `2006–2017`. |
| **`final_inactive_days`** | Final incomplete inactivity gap in calendar days up to `2017-12-31`: `DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)`. |
| **`previous_gap_1`** | Most recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`previous_gap_2`** | Second-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`previous_gap_3`** | Third-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`active_days_month_1`** | Distinct active listening days in **Month −1** (`29` days before `last_active_date` through `last_active_date`). |
| **`active_days_month_2`** | Distinct active listening days in **Month −2** (`59` to `30` days before `last_active_date`). |
| **`active_days_month_3`** | Distinct active listening days in **Month −3** (`89` to `60` days before `last_active_date`). |

### Sample Data (Top 10 Users by `final_inactive_days DESC`, Transposed)

| **`user_name`** | `Dtach` | `kcolebro` | `marionette` | `psi29a` | `lastfmisgarbage` | `white.thief` | `achmad` | `Hezair` | `knodalyte` | `slaypnir` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`first_active_date`** | `2006-01-01` | `2008-02-07` | `2008-02-07` | `2006-01-06` | `2008-11-06` | `2008-07-31` | `2008-02-22` | `2009-12-21` | `2010-01-12` | `2006-01-11` |
| **`last_active_date`** | `2007-12-27` | `2008-06-09` | `2008-06-09` | `2008-06-16` | `2009-01-04` | `2009-02-04` | `2009-12-19` | `2010-02-04` | `2010-03-14` | `2010-04-03` |
| **`total_active_days`** | `183` | `122` | `122` | `411` | `4` | `38` | `122` | `13` | `4` | `50` |
| **`total_listen_events`** | `6,370` | `9,650` | `9,650` | `26,348` | `135` | `824` | `1,526` | `160` | `26` | `1,876` |
| **`final_inactive_days`** | `3,657` | `3,492` | `3,492` | `3,485` | `3,283` | `3,252` | `2,934` | `2,887` | `2,849` | `2,829` |
| **`previous_gap_1`** | `463` | `1` | `1` | `6` | `56` | `16` | `153` | `8` | `58` | `1,478` |
| **`previous_gap_2`** | `1` | `1` | `1` | `23` | `NULL` | `77` | `85` | `1` | `NULL` | `1` |
| **`previous_gap_3`** | `1` | `NULL` | `NULL` | `17` | `NULL` | `11` | `50` | `1` | `NULL` | `1` |
| **`active_days_month_1`** | `1` | `29` | `29` | `5` | `1` | `2` | `1` | `10` | `2` | `3` |
| **`active_days_month_2`** | `0` | `29` | `29` | `6` | `3` | `0` | `0` | `NULL` | `0` | `0` |
| **`active_days_month_3`** | `0` | `30` | `30` | `15` | `NULL` | `0` | `0` | `NULL` | `NULL` | `0` |

---

## 2. Reproducible SQL Query
- BigQuery DDL script: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)
