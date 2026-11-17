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

### Sample Data (Top 20 Rows by `final_inactive_days DESC`)

| `user_`<br>`name` | `first_active_`<br>`date` | `last_active_`<br>`date` | `total_active_`<br>`days` | `total_listen_`<br>`events` | `final_inactive_`<br>`days` | `previous_`<br>`gap_1` | `previous_`<br>`gap_2` | `previous_`<br>`gap_3` | `active_days_`<br>`month_1` | `active_days_`<br>`month_2` | `active_days_`<br>`month_3` |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Dtach` | `2006-01-01` | `2007-12-27` | `183` | `6,370` | `3,657` | `463` | `1` | `1` | `1` | `0` | `0` |
| `kcolebro` | `2008-02-07` | `2008-06-09` | `122` | `9,650` | `3,492` | `1` | `1` | `NULL` | `29` | `29` | `30` |
| `marionette` | `2008-02-07` | `2008-06-09` | `122` | `9,650` | `3,492` | `1` | `1` | `NULL` | `29` | `29` | `30` |
| `psi29a` | `2006-01-06` | `2008-06-16` | `411` | `26,348` | `3,485` | `6` | `23` | `17` | `5` | `6` | `15` |
| `lastfmisgarbage` | `2008-11-06` | `2009-01-04` | `4` | `135` | `3,283` | `56` | `NULL` | `NULL` | `1` | `3` | `NULL` |
| `white.thief` | `2008-07-31` | `2009-02-04` | `38` | `824` | `3,252` | `16` | `77` | `11` | `2` | `0` | `0` |
| `achmad` | `2008-02-22` | `2009-12-19` | `122` | `1,526` | `2,934` | `153` | `85` | `50` | `1` | `0` | `0` |
| `Hezair` | `2009-12-21` | `2010-02-04` | `13` | `160` | `2,887` | `8` | `1` | `1` | `10` | `NULL` | `NULL` |
| `knodalyte` | `2010-01-12` | `2010-03-14` | `4` | `26` | `2,849` | `58` | `NULL` | `NULL` | `2` | `0` | `NULL` |
| `slaypnir` | `2006-01-11` | `2010-04-03` | `50` | `1,876` | `2,829` | `1,478` | `1` | `1` | `3` | `0` | `0` |
| `zeron1` | `2010-05-04` | `2010-05-05` | `2` | `50` | `2,797` | `NULL` | `NULL` | `NULL` | `NULL` | `NULL` | `NULL` |
| `ro0sta` | `2010-04-29` | `2010-05-20` | `6` | `85` | `2,782` | `8` | `8` | `NULL` | `NULL` | `NULL` | `NULL` |
| `ninique` | `2008-06-29` | `2010-06-14` | `34` | `518` | `2,757` | `7` | `40` | `5` | `2` | `2` | `3` |
| `aviadklein` | `2009-08-03` | `2010-07-10` | `14` | `336` | `2,731` | `312` | `4` | `4` | `1` | `0` | `0` |
| `partybreaker` | `2008-12-29` | `2010-08-10` | `195` | `6,221` | `2,700` | `2` | `1` | `1` | `14` | `15` | `15` |
| `ventur40` | `2009-01-14` | `2010-10-28` | `218` | `14,213` | `2,621` | `41` | `40` | `1` | `2` | `1` | `2` |
| `CyberSkull` | `2008-09-23` | `2010-12-14` | `162` | `3,780` | `2,574` | `57` | `450` | `25` | `1` | `1` | `0` |
| `Shinisuryu` | `2010-08-13` | `2011-03-04` | `200` | `4,113` | `2,494` | `1` | `1` | `1` | `29` | `28` | `30` |
| `mathetes` | `2006-07-12` | `2011-04-25` | `494` | `10,353` | `2,442` | `4` | `8` | `5` | `7` | `13` | `18` |
| `Fooughhy` | `2009-02-01` | `2011-08-07` | `501` | `23,398` | `2,338` | `4` | `1` | `1` | `24` | `25` | `23` |

---

## 2. Reproducible SQL Query
- BigQuery DDL script: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)
