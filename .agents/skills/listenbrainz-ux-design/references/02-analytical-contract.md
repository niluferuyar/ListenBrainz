# 02 — Analytical Contract

## Governing Boundary

Recorded listening activity is an observation of submitted listening history. It is not a direct measure of platform visits, real-time tracking, intention, satisfaction or permanent departure. Long gaps do not independently identify churn. Do not infer a reason for a break from its duration.

The project's documented conclusion is to discontinue the churn investigation rather than impose an unsupported threshold. A UI task must preserve that conclusion. New evidence can support a separately authorised analytical revision; it must not emerge accidentally from a label or colour change.

## Scope and Populations

These are repository baseline values, not newly queried results:

| Scope | Records/users | Interpretation |
|---|---|---|
| Full archive, 1970–2018 | 146,914,257 records; 2,684 distinct users | Includes excluded early dates and partial years |
| Scoped, 2006–2017 | 138,695,873 records; 2,039 distinct users | `2006-01-01 <= listened_at < 2018-01-01` |
| Completed-gap cohort | 1,972 users | At least one strictly positive completed inactivity gap |
| Other scoped users | 67 users | 25 single-active-day users and 42 with only consecutive active days, per documentation |
| Representative profiles | 50 profiles in the shipped payload | Selected examples; not all 2,039 users or a random sample |

Baseline SQL sources include `listenbrainz1.listenbrainz.listen_analysis_filtered` and the Step 3 target `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`. Retain the original source table identifiers when documenting provenance, but do not execute table-writing queries for a design task.

Do not add annual distinct-user counts across years. The same user can appear in many years. Counts and percentages need their own cohort, even when shown in adjacent cards.

## Active Days and Completed Gaps

Multiple listens on the same UTC date collapse into one active day per user. Between consecutive active dates:

```sql
inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
```

Examples: activity on 1 and 2 January gives zero inactive days; activity on 1 and 3 January gives one. Only `inactive_days >= 1` enters the completed-gap summaries. A gap is completed because another observed active day bounds its end.

Compute user-level summaries first, then percentiles across users. The distribution of user medians is different from the pooled distribution of every gap and from the distribution of user maxima. Heavy listeners must not acquire extra weight simply because a presentation refactor changes the grain.

| Percentile | User-level median gap | User-level maximum gap |
|---|---:|---:|
| P50 | 1 day | 60 days |
| P75 | 3 days | 242 days |
| P90 | 5 days | 664.6 days |
| P95 | 8.7 days | 1,103.2 days |
| P99 | 22.4 days | 2,120.5 days |
| Global maximum | Not a percentile of typical gaps | 3,507 days |

These values are supplied summaries. Do not recompute exact percentiles from binned or floored histogram data, or force a rounded cumulative bin to reproduce a continuous percentile.

## Extended-Gap Incidence

At threshold `T`, the numerator is users with at least one completed gap at or above `T`; the denominator is 1,972 eligible users. A user is counted once for a given threshold and may qualify for multiple thresholds.

Baseline examples: 30 days → 1,282 users / 65.01%; 90 → 853 / 43.26%; 150 → 671 / 34.03%; 365 → 368 / 18.66%; 395 → 340 / 17.24%.

**18.66% is not the probability of returning after reaching 365 days of inactivity.** The eligible cohort and completed-gap construction do not provide the at-risk denominator needed for that claim. Do not label the chart “return probability”, “retention rate” or “churn rate”. Inspect existing labels for that ambiguity when they are within the requested task.

## Final Inactivity and Observation Cutoff

Step 3 includes all 2,039 scoped users and measures:

```sql
final_inactive_days = DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)
```

This interval ends at the fixed observation cutoff, without an observed return. It is right-censored: later behaviour is unknown. Do not subtract an extra day using the completed-gap formula, and never extend the cutoff to today's date during a design update.

Baseline summaries: P50 8 days, P75 123, P90 171, maximum 3,657. There are 669 users active on the cutoff date, with zero final inactivity. That does not establish that they are currently active.

## Recent Completed Gaps and 30-Day Windows

`previous_gap_1` is the most recent positive completed gap, not the longest gap. `_2` and `_3` move backwards chronologically. Null means the corresponding completed gap is unavailable, not zero.

The fields named `active_days_per_month_1..3` are consecutive 30-day windows anchored to each user's last active date `L`, not calendar months and not windows anchored to the cutoff:

| Field | Inclusive dates | Availability condition in Step 3 SQL |
|---|---|---|
| Month 1 | `L - 29` through `L` | Observed span at least 29 days |
| Month 2 | `L - 59` through `L - 30` | Observed span at least 59 days |
| Month 3 | `L - 89` through `L - 60` | Observed span at least 89 days |

Observed span is `DATE_DIFF(last_active_date, first_active_date, DAY)`. An available window may contain zero active days; an unavailable full window remains null. Labels should explain the 30-day basis without changing field mappings.

## Boundary Cases

- A user active only on the cutoff date: zero final inactivity; no completed positive gaps; insufficient history for full windows.
- A single-active-day user: belongs in scoped counts and Step 3, but not the positive completed-gap cohort.
- Two adjacent active dates: no positive completed gap; do not interpret continuous activity as missing data.
- A completed long break: descriptive evidence of an observed return, not proof of platform absence throughout the interval.
- A profile with missing Month 3: preserve null; do not infer inactivity from insufficient observed history.

Related: [Chart Specifications](05-chart-specifications.md), [Components and Interactions](06-components-and-interactions.md), [Content](07-content-and-analytical-storytelling.md).
