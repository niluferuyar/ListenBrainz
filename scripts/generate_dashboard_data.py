#!/usr/bin/env python3
"""
Generate assets/interactive/dashboard_data.json (< 500 KB) combining finalized
Step 1, Step 2, and Step 3 datasets for the ListenBrainz interactive web dashboard.
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_YEARLY = ROOT / "data" / "yearly_record_counts_full_1970_2018.csv"
OUT_JSON = ROOT / "assets" / "interactive" / "dashboard_data.json"


def build_yearly_counts():
    rows = []
    with open(CSV_YEARLY, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            yr = int(r["year"])
            rows.append({
                "year": yr,
                "record_count": int(r["record_count"]),
                "distinct_users": int(r["distinct_users"]),
                "included_in_scope": 2006 <= yr <= 2017,
                "notes": r["notes"],
            })
    return rows


def build_per_user_percentiles():
    total_users = 1972
    # Exact per-user median inactivity gap counts for floor(user_med) in 1..30 (plus 11 users > 30d)
    med_counts_by_day = {
        1: 1052, 2: 649, 3: 147, 4: 38, 5: 26, 6: 17, 7: 5, 8: 6, 9: 3, 10: 1,
        11: 1, 12: 2, 13: 2, 14: 2, 17: 1, 18: 2, 19: 1, 20: 2, 22: 2, 26: 1, 29: 1
    }
    overflow_gt_30 = 11

    med_hist = []
    cum = 0
    for day in range(1, 31):
        cnt = med_counts_by_day.get(day, 0)
        cum += cnt
        med_hist.append({
            "day": day,
            "label": f"{day}d",
            "user_count": cnt,
            "user_pct": round(100.0 * cnt / total_users, 2),
            "cumulative_users": cum,
            "cumulative_pct": round(100.0 * cum / total_users, 2),
        })

    # Exact 30-day binned counts for user_max_gap (1..3510 days across N = 1,972 users)
    max_counts_by_bin_start = {
        1: 703, 31: 284, 61: 137, 91: 101, 121: 79, 151: 59, 181: 54, 211: 59,
        241: 35, 271: 33, 301: 28, 331: 29, 361: 28, 391: 20, 421: 27, 451: 20,
        481: 13, 511: 17, 541: 10, 571: 15, 601: 12, 631: 10, 661: 14, 691: 9,
        721: 12, 751: 7, 781: 7, 811: 8, 841: 10, 871: 2, 901: 5, 931: 4,
        961: 6, 991: 4, 1021: 3, 1051: 5, 1081: 5, 1111: 3, 1141: 2, 1171: 5,
        1201: 4, 1231: 7, 1261: 4, 1291: 3, 1321: 1, 1351: 5, 1381: 4, 1411: 3,
        1441: 2, 1471: 2, 1501: 3, 1531: 2, 1621: 3, 1651: 1, 1681: 2, 1711: 1,
        1741: 4, 1771: 1, 1801: 4, 1831: 4, 1861: 1, 1891: 2, 1951: 2, 2011: 1,
        2041: 1, 2071: 1, 2161: 1, 2251: 1, 2311: 1, 2341: 1, 2371: 1, 2461: 1,
        2491: 1, 2611: 2, 2671: 2, 2761: 1, 2851: 2, 2911: 1, 2941: 1, 3031: 1,
        3151: 1, 3391: 1, 3481: 1
    }

    max_hist = []
    cum_max = 0
    for b_start in range(1, 3511, 30):
        b_end = b_start + 29
        cnt = max_counts_by_bin_start.get(b_start, 0)
        cum_max += cnt
        max_hist.append({
            "bin_start": b_start,
            "bin_end": b_end,
            "label": f"{b_start}–{b_end}d",
            "user_count": cnt,
            "user_pct": round(100.0 * cnt / total_users, 2),
            "cumulative_users": cum_max,
            "cumulative_pct": round(100.0 * cum_max / total_users, 2),
        })

    return {
        "eligible_users": total_users,
        "user_median_gap": {
            "p50": 1,
            "p75": 3,
            "p90": 5,
            "p95": 8.7,
            "p99": 22.4,
            "histogram_1_to_30d": med_hist,
            "overflow_gt_30d": {
                "user_count": overflow_gt_30,
                "user_pct": round(100.0 * overflow_gt_30 / total_users, 2),
            },
        },
        "user_max_gap": {
            "p50": 60,
            "p75": 242,
            "p90": 664.6,
            "p95": 1103.2,
            "p99": 2120.5,
            "global_max": 3507,
            "histogram_30d_bins": max_hist,
        },
    }


def build_hiatus_incidence():
    thresholds = [
        (30, 1282, 65.01),
        (60, 991, 50.25),
        (90, 853, 43.26),
        (120, 751, 38.08),
        (150, 671, 34.03),
        (180, 611, 30.98),
        (210, 558, 28.30),
        (240, 499, 25.30),
        (270, 461, 23.38),
        (300, 431, 21.86),
        (330, 401, 20.33),
        (365, 368, 18.66),
        (395, 340, 17.24),
    ]
    return [
        {
            "threshold_days": t,
            "label": f">= {t}d",
            "user_count": c,
            "user_pct": p,
        }
        for t, c, p in thresholds
    ]


def build_step3_profiles():
    total_scoped_users = 2039
    # Non-empty 90-day bins from BigQuery listenbrainz1.listenbrainz.step3_user_disengagement_analysis
    non_empty_90d = {
        0: (1419, 1382, 471, 11.5, 14.5),
        90: (422, 400, 391, 136.7, 30.4),
        180: (30, 28, 26, 219.0, 78.6),
        270: (21, 19, 18, 309.9, 28.8),
        360: (16, 15, 15, 399.6, 41.5),
        450: (14, 14, 14, 487.9, 17.7),
        540: (11, 11, 11, 593.6, 75.5),
        630: (11, 11, 11, 668.5, 78.3),
        720: (12, 12, 12, 763.5, 60.3),
        810: (7, 7, 7, 861.7, 192.3),
        900: (10, 10, 9, 937.4, 186.5),
        990: (4, 4, 4, 1025.8, 64.0),
        1080: (8, 8, 8, 1123.3, 48.6),
        1170: (4, 4, 4, 1214.0, 6.3),
        1260: (4, 3, 3, 1313.0, 98.0),
        1350: (5, 5, 5, 1378.4, 27.4),
        1440: (2, 2, 2, 1480.5, 7.5),
        1530: (5, 5, 5, 1571.4, 81.0),
        1620: (2, 2, 2, 1669.5, 26.5),
        1710: (1, 1, 1, 1745.0, 1.0),
        1800: (2, 2, 2, 1844.5, 98.0),
        1890: (1, 1, 1, 1914.0, 56.0),
        1980: (1, 1, 1, 1984.0, 1.0),
        2070: (2, 2, 2, 2095.5, 2.0),
        2160: (2, 2, 2, 2191.0, 124.5),
        2250: (4, 3, 3, 2290.8, 24.3),
        2430: (2, 2, 2, 2468.0, 2.5),
        2520: (1, 1, 1, 2574.0, 57.0),
        2610: (1, 1, 1, 2621.0, 41.0),
        2700: (4, 4, 4, 2742.5, 82.3),
        2790: (3, 2, 2, 2825.0, 768.0),
        2880: (2, 2, 2, 2910.5, 80.5),
        3240: (2, 2, 2, 3267.5, 36.0),
        3420: (3, 3, 3, 3489.7, 2.7),
        3600: (1, 1, 1, 3657.0, 463.0),
    }

    bins_90d = []
    cum = 0
    for b_start in range(0, 3690, 90):
        b_end = b_start + 89
        cnt, u_prev1, u_gt_prev1, mean_final, mean_prev1 = non_empty_90d.get(
            b_start, (0, 0, 0, None, None)
        )
        cum += cnt
        bins_90d.append({
            "bin_start": b_start,
            "bin_end": b_end,
            "label": f"{b_start}–{b_end}d",
            "user_count": cnt,
            "user_pct": round(100.0 * cnt / total_scoped_users, 2),
            "cumulative_users": cum,
            "cumulative_pct": round(100.0 * cum / total_scoped_users, 2),
            "users_with_prev_gap_1": u_prev1,
            "users_final_gt_prev_gap_1": u_gt_prev1,
            "pct_final_gt_prev_gap_1": round(100.0 * u_gt_prev1 / u_prev1, 2) if u_prev1 > 0 else None,
            "mean_final_inactive_days": mean_final,
            "mean_previous_gap_1": mean_prev1,
        })

    profiles = [
        # Top 10 longest final_inactive_days users (matching README sample data)
        {"user_name": "Dtach", "first_active_date": "2006-01-01", "last_active_date": "2007-12-27", "total_active_days": 183, "total_listen_events": 6370, "final_inactive_days": 3657, "previous_gap_1": 463, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 1, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "top10_longest_final_inactivity"},
        {"user_name": "kcolebro", "first_active_date": "2008-02-07", "last_active_date": "2008-06-09", "total_active_days": 122, "total_listen_events": 9650, "final_inactive_days": 3492, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": None, "active_days_per_month_1": 29, "active_days_per_month_2": 29, "active_days_per_month_3": 30, "segment": "top10_longest_final_inactivity"},
        {"user_name": "marionette", "first_active_date": "2008-02-07", "last_active_date": "2008-06-09", "total_active_days": 122, "total_listen_events": 9650, "final_inactive_days": 3492, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": None, "active_days_per_month_1": 29, "active_days_per_month_2": 29, "active_days_per_month_3": 30, "segment": "top10_longest_final_inactivity"},
        {"user_name": "psi29a", "first_active_date": "2006-01-06", "last_active_date": "2008-06-16", "total_active_days": 411, "total_listen_events": 26348, "final_inactive_days": 3485, "previous_gap_1": 6, "previous_gap_2": 23, "previous_gap_3": 17, "active_days_per_month_1": 5, "active_days_per_month_2": 6, "active_days_per_month_3": 15, "segment": "top10_longest_final_inactivity"},
        {"user_name": "lastfmisgarbage", "first_active_date": "2008-11-06", "last_active_date": "2009-01-04", "total_active_days": 4, "total_listen_events": 135, "final_inactive_days": 3283, "previous_gap_1": 56, "previous_gap_2": None, "previous_gap_3": None, "active_days_per_month_1": 1, "active_days_per_month_2": 3, "active_days_per_month_3": None, "segment": "top10_longest_final_inactivity"},
        {"user_name": "white.thief", "first_active_date": "2008-07-31", "last_active_date": "2009-02-04", "total_active_days": 38, "total_listen_events": 824, "final_inactive_days": 3252, "previous_gap_1": 16, "previous_gap_2": 77, "previous_gap_3": 11, "active_days_per_month_1": 2, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "top10_longest_final_inactivity"},
        {"user_name": "achmad", "first_active_date": "2008-02-22", "last_active_date": "2009-12-19", "total_active_days": 122, "total_listen_events": 1526, "final_inactive_days": 2934, "previous_gap_1": 153, "previous_gap_2": 85, "previous_gap_3": 50, "active_days_per_month_1": 1, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "top10_longest_final_inactivity"},
        {"user_name": "Hezair", "first_active_date": "2009-12-21", "last_active_date": "2010-02-04", "total_active_days": 13, "total_listen_events": 160, "final_inactive_days": 2887, "previous_gap_1": 8, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 10, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "top10_longest_final_inactivity"},
        {"user_name": "knodalyte", "first_active_date": "2010-01-12", "last_active_date": "2010-03-14", "total_active_days": 4, "total_listen_events": 26, "final_inactive_days": 2849, "previous_gap_1": 58, "previous_gap_2": None, "previous_gap_3": None, "active_days_per_month_1": 2, "active_days_per_month_2": 0, "active_days_per_month_3": None, "segment": "top10_longest_final_inactivity"},
        {"user_name": "slaypnir", "first_active_date": "2006-01-11", "last_active_date": "2010-04-03", "total_active_days": 50, "total_listen_events": 1876, "final_inactive_days": 2829, "previous_gap_1": 1478, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 3, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "top10_longest_final_inactivity"},
        # 10 Sporadic / Extended Inactivity Users (365+ days)
        {"user_name": "zeron1", "first_active_date": "2010-05-04", "last_active_date": "2010-05-05", "total_active_days": 2, "total_listen_events": 50, "final_inactive_days": 2797, "previous_gap_1": None, "previous_gap_2": None, "previous_gap_3": None, "active_days_per_month_1": None, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "dmi3kno", "first_active_date": "2009-04-15", "last_active_date": "2012-04-02", "total_active_days": 307, "total_listen_events": 9761, "final_inactive_days": 2099, "previous_gap_1": 3, "previous_gap_2": 16, "previous_gap_3": 14, "active_days_per_month_1": 7, "active_days_per_month_2": 11, "active_days_per_month_3": 4, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "javasmiths", "first_active_date": "2013-11-28", "last_active_date": "2014-01-07", "total_active_days": 6, "total_listen_events": 27, "final_inactive_days": 1454, "previous_gap_1": 8, "previous_gap_2": 9, "previous_gap_3": 18, "active_days_per_month_1": 5, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "learner_kid", "first_active_date": "2014-01-19", "last_active_date": "2014-11-14", "total_active_days": 36, "total_listen_events": 284, "final_inactive_days": 1143, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 15, "active_days_per_month_2": 7, "active_days_per_month_3": 1, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "chrisingb", "first_active_date": "2011-08-19", "last_active_date": "2015-06-09", "total_active_days": 25, "total_listen_events": 244, "final_inactive_days": 936, "previous_gap_1": 1022, "previous_gap_2": 2, "previous_gap_3": 77, "active_days_per_month_1": 1, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "Chaosbychoice", "first_active_date": "2009-04-01", "last_active_date": "2015-11-15", "total_active_days": 267, "total_listen_events": 9586, "final_inactive_days": 777, "previous_gap_1": 55, "previous_gap_2": 2, "previous_gap_3": 12, "active_days_per_month_1": 1, "active_days_per_month_2": 2, "active_days_per_month_3": 2, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "bondjames12", "first_active_date": "2009-03-01", "last_active_date": "2016-03-08", "total_active_days": 15, "total_listen_events": 266, "final_inactive_days": 663, "previous_gap_1": 80, "previous_gap_2": 18, "previous_gap_3": 1377, "active_days_per_month_1": 1, "active_days_per_month_2": 0, "active_days_per_month_3": 2, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "fliberries", "first_active_date": "2010-10-06", "last_active_date": "2016-06-16", "total_active_days": 1498, "total_listen_events": 125407, "final_inactive_days": 563, "previous_gap_1": 8, "previous_gap_2": 3, "previous_gap_3": 2, "active_days_per_month_1": 17, "active_days_per_month_2": 16, "active_days_per_month_3": 24, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "jazhall", "first_active_date": "2008-03-06", "last_active_date": "2016-10-06", "total_active_days": 1031, "total_listen_events": 50510, "final_inactive_days": 451, "previous_gap_1": 28, "previous_gap_2": 3, "previous_gap_3": 2, "active_days_per_month_1": 2, "active_days_per_month_2": 13, "active_days_per_month_3": 19, "segment": "sporadic_or_extended_inactivity"},
        {"user_name": "Squeaks72", "first_active_date": "2014-06-17", "last_active_date": "2016-12-24", "total_active_days": 672, "total_listen_events": 24983, "final_inactive_days": 372, "previous_gap_1": 94, "previous_gap_2": 4, "previous_gap_3": 1, "active_days_per_month_1": 1, "active_days_per_month_2": 0, "active_days_per_month_3": 0, "segment": "sporadic_or_extended_inactivity"},
        # 10 Intermediate Final Inactivity Users (30–179 days)
        {"user_name": "AJPXIV", "first_active_date": "2013-01-14", "last_active_date": "2017-07-05", "total_active_days": 1526, "total_listen_events": 44731, "final_inactive_days": 179, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 30, "active_days_per_month_2": 27, "active_days_per_month_3": 28, "segment": "intermediate_final_inactivity"},
        {"user_name": "IGLASTE", "first_active_date": "2016-04-27", "last_active_date": "2017-07-25", "total_active_days": 430, "total_listen_events": 16060, "final_inactive_days": 159, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 2, "active_days_per_month_1": 29, "active_days_per_month_2": 30, "active_days_per_month_3": 30, "segment": "intermediate_final_inactivity"},
        {"user_name": "zlapper", "first_active_date": "2009-02-02", "last_active_date": "2017-07-30", "total_active_days": 2358, "total_listen_events": 60992, "final_inactive_days": 154, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 28, "active_days_per_month_2": 25, "active_days_per_month_3": 29, "segment": "intermediate_final_inactivity"},
        {"user_name": "lucasfg3", "first_active_date": "2017-07-19", "last_active_date": "2017-08-04", "total_active_days": 17, "total_listen_events": 701, "final_inactive_days": 149, "previous_gap_1": None, "previous_gap_2": None, "previous_gap_3": None, "active_days_per_month_1": None, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "intermediate_final_inactivity"},
        {"user_name": "peterpixel", "first_active_date": "2006-01-01", "last_active_date": "2017-08-14", "total_active_days": 3867, "total_listen_events": 309407, "final_inactive_days": 139, "previous_gap_1": 1, "previous_gap_2": 2, "previous_gap_3": 3, "active_days_per_month_1": 29, "active_days_per_month_2": 24, "active_days_per_month_3": 29, "segment": "intermediate_final_inactivity"},
        {"user_name": "bobearth", "first_active_date": "2017-08-03", "last_active_date": "2017-08-24", "total_active_days": 10, "total_listen_events": 450, "final_inactive_days": 129, "previous_gap_1": 4, "previous_gap_2": 6, "previous_gap_3": 2, "active_days_per_month_1": None, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "intermediate_final_inactivity"},
        {"user_name": "moarteng", "first_active_date": "2010-06-18", "last_active_date": "2017-09-05", "total_active_days": 743, "total_listen_events": 22160, "final_inactive_days": 117, "previous_gap_1": 7, "previous_gap_2": 1, "previous_gap_3": 2, "active_days_per_month_1": 23, "active_days_per_month_2": 17, "active_days_per_month_3": 1, "segment": "intermediate_final_inactivity"},
        {"user_name": "treethought", "first_active_date": "2008-10-07", "last_active_date": "2017-09-20", "total_active_days": 1129, "total_listen_events": 25530, "final_inactive_days": 102, "previous_gap_1": 3, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 25, "active_days_per_month_2": 12, "active_days_per_month_3": 0, "segment": "intermediate_final_inactivity"},
        {"user_name": "butzwull666", "first_active_date": "2017-10-08", "last_active_date": "2017-10-08", "total_active_days": 1, "total_listen_events": 1, "final_inactive_days": 84, "previous_gap_1": None, "previous_gap_2": None, "previous_gap_3": None, "active_days_per_month_1": None, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "intermediate_final_inactivity"},
        {"user_name": "chthonousdredge", "first_active_date": "2006-01-17", "last_active_date": "2017-10-21", "total_active_days": 3599, "total_listen_events": 226066, "final_inactive_days": 71, "previous_gap_1": 4, "previous_gap_2": 2, "previous_gap_3": 1, "active_days_per_month_1": 27, "active_days_per_month_2": 26, "active_days_per_month_3": 23, "segment": "intermediate_final_inactivity"},
        # 10 Recent-Active Moderate-Frequency Users (1–29 days final gap)
        {"user_name": "ganellon", "first_active_date": "2017-10-14", "last_active_date": "2017-12-04", "total_active_days": 23, "total_listen_events": 270, "final_inactive_days": 27, "previous_gap_1": 1, "previous_gap_2": 11, "previous_gap_3": 2, "active_days_per_month_1": 14, "active_days_per_month_2": None, "active_days_per_month_3": None, "segment": "recent_active_moderate_frequency"},
        {"user_name": "andrew.terekhine@gmail.com", "first_active_date": "2017-09-01", "last_active_date": "2017-12-13", "total_active_days": 18, "total_listen_events": 168, "final_inactive_days": 18, "previous_gap_1": 1, "previous_gap_2": 6, "previous_gap_3": 8, "active_days_per_month_1": 13, "active_days_per_month_2": 1, "active_days_per_month_3": 0, "segment": "recent_active_moderate_frequency"},
        {"user_name": "fanch317", "first_active_date": "2012-10-20", "last_active_date": "2017-12-20", "total_active_days": 1127, "total_listen_events": 47475, "final_inactive_days": 11, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 3, "active_days_per_month_1": 18, "active_days_per_month_2": 20, "active_days_per_month_3": 21, "segment": "recent_active_moderate_frequency"},
        {"user_name": "TheLedFloyd", "first_active_date": "2017-09-19", "last_active_date": "2017-12-22", "total_active_days": 66, "total_listen_events": 2173, "final_inactive_days": 9, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 5, "active_days_per_month_1": 20, "active_days_per_month_2": 21, "active_days_per_month_3": 22, "segment": "recent_active_moderate_frequency"},
        {"user_name": "chitchu", "first_active_date": "2006-12-09", "last_active_date": "2017-12-22", "total_active_days": 2585, "total_listen_events": 115577, "final_inactive_days": 9, "previous_gap_1": 1, "previous_gap_2": 3, "previous_gap_3": 3, "active_days_per_month_1": 16, "active_days_per_month_2": 18, "active_days_per_month_3": 16, "segment": "recent_active_moderate_frequency"},
        {"user_name": "Bliks06", "first_active_date": "2008-11-24", "last_active_date": "2017-12-25", "total_active_days": 2395, "total_listen_events": 105340, "final_inactive_days": 6, "previous_gap_1": 1, "previous_gap_2": 4, "previous_gap_3": 2, "active_days_per_month_1": 18, "active_days_per_month_2": 17, "active_days_per_month_3": 6, "segment": "recent_active_moderate_frequency"},
        {"user_name": "potholehotline", "first_active_date": "2011-02-06", "last_active_date": "2017-12-27", "total_active_days": 2005, "total_listen_events": 146286, "final_inactive_days": 4, "previous_gap_1": 3, "previous_gap_2": 4, "previous_gap_3": 1, "active_days_per_month_1": 22, "active_days_per_month_2": 30, "active_days_per_month_3": 30, "segment": "recent_active_moderate_frequency"},
        {"user_name": "Boris_Neo", "first_active_date": "2007-05-31", "last_active_date": "2017-12-28", "total_active_days": 2861, "total_listen_events": 85456, "final_inactive_days": 3, "previous_gap_1": 1, "previous_gap_2": 2, "previous_gap_3": 1, "active_days_per_month_1": 22, "active_days_per_month_2": 19, "active_days_per_month_3": 23, "segment": "recent_active_moderate_frequency"},
        {"user_name": "Dr-Doctor", "first_active_date": "2008-05-27", "last_active_date": "2017-12-29", "total_active_days": 2778, "total_listen_events": 61356, "final_inactive_days": 2, "previous_gap_1": 8, "previous_gap_2": 2, "previous_gap_3": 2, "active_days_per_month_1": 11, "active_days_per_month_2": 24, "active_days_per_month_3": 18, "segment": "recent_active_moderate_frequency"},
        {"user_name": "amarty", "first_active_date": "2011-01-23", "last_active_date": "2017-12-29", "total_active_days": 2367, "total_listen_events": 245405, "final_inactive_days": 2, "previous_gap_1": 5, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 24, "active_days_per_month_2": 30, "active_days_per_month_3": 29, "segment": "recent_active_moderate_frequency"},
        # 10 Recent-Active High-Frequency Users (0 days final gap, active on 2017-12-31)
        {"user_name": "CatCat", "first_active_date": "2006-01-01", "last_active_date": "2017-12-31", "total_active_days": 3865, "total_listen_events": 1215740, "final_inactive_days": 0, "previous_gap_1": 6, "previous_gap_2": 9, "previous_gap_3": 2, "active_days_per_month_1": 30, "active_days_per_month_2": 30, "active_days_per_month_3": 18, "segment": "recent_active_high_frequency"},
        {"user_name": "Tricksta_P", "first_active_date": "2007-12-01", "last_active_date": "2017-12-31", "total_active_days": 3600, "total_listen_events": 557674, "final_inactive_days": 0, "previous_gap_1": 3, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 30, "active_days_per_month_2": 27, "active_days_per_month_3": 30, "segment": "recent_active_high_frequency"},
        {"user_name": "Gandrushka", "first_active_date": "2008-11-04", "last_active_date": "2017-12-31", "total_active_days": 2742, "total_listen_events": 105554, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 27, "active_days_per_month_2": 29, "active_days_per_month_3": 28, "segment": "recent_active_high_frequency"},
        {"user_name": "brianbotkiller", "first_active_date": "2006-12-29", "last_active_date": "2017-12-31", "total_active_days": 2747, "total_listen_events": 75836, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 30, "active_days_per_month_2": 30, "active_days_per_month_3": 26, "segment": "recent_active_high_frequency"},
        {"user_name": "fawningflapdragon", "first_active_date": "2013-04-07", "last_active_date": "2017-12-31", "total_active_days": 1003, "total_listen_events": 29156, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 3, "previous_gap_3": 1, "active_days_per_month_1": 25, "active_days_per_month_2": 25, "active_days_per_month_3": 24, "segment": "recent_active_high_frequency"},
        {"user_name": "foogs", "first_active_date": "2006-12-03", "last_active_date": "2017-12-31", "total_active_days": 3139, "total_listen_events": 162537, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 25, "active_days_per_month_2": 25, "active_days_per_month_3": 28, "segment": "recent_active_high_frequency"},
        {"user_name": "iliekcomputers", "first_active_date": "2012-09-07", "last_active_date": "2017-12-31", "total_active_days": 1150, "total_listen_events": 53668, "final_inactive_days": 0, "previous_gap_1": 5, "previous_gap_2": 2, "previous_gap_3": 1, "active_days_per_month_1": 30, "active_days_per_month_2": 30, "active_days_per_month_3": 28, "segment": "recent_active_high_frequency"},
        {"user_name": "michaelandkoenig", "first_active_date": "2017-02-21", "last_active_date": "2017-12-31", "total_active_days": 311, "total_listen_events": 17804, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 30, "active_days_per_month_2": 29, "active_days_per_month_3": 30, "segment": "recent_active_high_frequency"},
        {"user_name": "neau", "first_active_date": "2006-10-14", "last_active_date": "2017-12-31", "total_active_days": 2980, "total_listen_events": 237681, "final_inactive_days": 0, "previous_gap_1": 3, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 27, "active_days_per_month_2": 29, "active_days_per_month_3": 30, "segment": "recent_active_high_frequency"},
        {"user_name": "spaceman24", "first_active_date": "2011-07-17", "last_active_date": "2017-12-31", "total_active_days": 231, "total_listen_events": 6728, "final_inactive_days": 0, "previous_gap_1": 1, "previous_gap_2": 1, "previous_gap_3": 1, "active_days_per_month_1": 27, "active_days_per_month_2": 12, "active_days_per_month_3": 0, "segment": "recent_active_high_frequency"},
    ]

    return {
        "summary_stats": {
            "total_users": total_scoped_users,
            "observation_cutoff": "2017-12-31",
            "min": 0,
            "p25": 0,
            "p50": 8,
            "p75": 123,
            "p90": 171,
            "p95": 660,
            "p99": 2285.5,
            "max": 3657,
            "mean": 130.5,
            "sd": 381.8,
            "active_on_cutoff_0d_users": 669,
            "active_on_cutoff_0d_pct": 32.81,
        },
        "previous_gap_1_comparison": {
            "eligible_users_with_prev_gap_1": 1972,
            "users_without_completed_gaps": 67,
            "previous_gap_1_percentiles": {
                "p50": 2,
                "p75": 4,
                "p90": 16,
                "p95": 53.9,
                "p99": 463.6,
                "max": 3394,
                "mean": 23.5,
            },
            "final_gt_previous_gap_1_users": 1048,
            "final_gt_previous_gap_1_pct": 53.14,
            "final_le_previous_gap_1_users": 924,
            "final_le_previous_gap_1_pct": 46.86,
        },
        "histogram_90d_bins": bins_90d,
        "profiles": profiles,
    }


def main():
    payload = {
        "yearly_counts": build_yearly_counts(),
        "per_user_percentiles": build_per_user_percentiles(),
        "hiatus_incidence": build_hiatus_incidence(),
        "step3_profiles": build_step3_profiles(),
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    size_kb = OUT_JSON.stat().st_size / 1024.0
    print(f"Wrote {OUT_JSON} ({size_kb:.2f} KB)")


if __name__ == "__main__":
    main()
