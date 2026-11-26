# 07 — Content and Analytical Storytelling

## Voice and Project Title

Use clear British English, neutral analytical language and readable terminology. Preserve the established narrative title: **ListenBrainz | Exploring Behavioural Churn Through Listening Data**. A compact v2 title may differ without changing the conclusion.

Explain what the analysis observes, what interpretation is possible and why the original questions remain unresolved. Avoid turning every limitation into a warning badge or repeating the same paragraph under every chart.

## Terminology

| Prefer | Avoid unless independently justified |
|---|---|
| Recorded listening activity | Actual platform engagement |
| Completed inactivity gap | Churn episode |
| Final inactivity through the observation cutoff | Permanent departure |
| Users with at least one completed gap ≥365 days | Probability of returning after one year |
| Representative profiles | All users, representative random sample |
| Available historical snapshot | Live retention monitoring |
| Proposed future evidence or investigation | Proven cause or validated intervention |

“Return” means another recorded active date in this analysis. It need not imply a new platform visit. “Active” must retain its time context: an active day in 2017 does not make someone an active user today.

## Metric Copy Patterns

Use “Users with a completed gap ≥365 days” with “18.66% · 368 of 1,972 eligible users” or equivalent nearby denominator context. A compact tooltip may omit the repeated denominator if it is already clearly visible.

Use “Typical completed gap — median of user medians” or another concise label that retains the two-stage aggregation. “Median gap” alone can be ambiguous when shown beside pooled or maximum-gap results.

Use “Final inactivity through 31 Dec 2017” where the fixed cutoff would otherwise be unclear. For recent-window fields, explain “Window 1 is the 30 days ending on the user's last recorded active date; Windows 2 and 3 precede it.” Retain availability qualifications for insufficient history.

These are reusable wording patterns, not permission to replace current labels throughout unrelated surfaces during a narrow task.

## Caption Design

A caption should add interpretation instead of repeating the title and every annotation. Example for maximum completed gaps: “Users' longest completed breaks range from days to nearly a decade; the median is 60 days and the 90th percentile is 664.6 days.” The cohort and positive-gap definition must remain available nearby.

The completed-gap limitation belongs where readers transition into the final-inactivity investigation, with brief local context wherever omission would mislead. Removing redundant lines is appropriate only after confirming equivalent information remains accessible.

Do not infer that an inactivity duration caused disengagement, that a percentile defines a reliable operational threshold, or that a selected profile explains behaviour across the population.

## Scope Rationale and Historical Claims

Preserve the documented exclusion of epoch-like timestamps, sparse early records and partial boundary years when explaining scope. The repository describes 1970 timestamps as Unix Epoch placeholders. The observation that timestamps equal the epoch does not by itself prove the exact upstream failure that created them.

The README also contains historical claims about scrobbling services and platform development. Do not strengthen or add to those claims from memory. If a task requires historical accuracy or revising those passages, verify them against authoritative sources and distinguish documented history from the dataset's observed coverage. Avoid using service-launch history as proof that these particular records represent contemporary platform engagement.

## Conclusion and Future Work

Preserve three points:

1. Historical listening records describe activity and completed return patterns.
2. Recorded gaps do not reliably establish platform engagement, reasons for breaks or permanent departure.
3. The investigation stops short of a churn rate or threshold because the evidence is insufficient.

Suggestions for better future evidence should be labelled as proposals: direct platform activity signals, submission-time provenance, suitable cohorts or a prospective design could support a different investigation. Do not state that those sources exist or have already validated the project.

Frame stopping as an analytical decision supported by evidence. Do not manufacture business impact, retention improvements, model performance or stakeholder adoption to make the portfolio sound stronger.

Related: [Information Architecture](03-information-architecture.md), [Analytical Contract](02-analytical-contract.md), [Acceptance and Verification](08-acceptance-and-verification.md).
