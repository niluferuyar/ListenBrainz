/* ListenBrainz v2 Dashboard Application
   Strictly grounded in ../dashboard_data.json */

(function () {
  "use strict";

  const DATA_URL = "../dashboard_data.json";
  const FULL_ARCHIVE_DISTINCT_USERS = 2684; // From full 1970–2018 archive summary; yearly distinct_users cannot be summed

  const state = {
    data: null,
    scope: "scoped", // "scoped" | "full"
    trendMetric: "records", // "records" | "users"
    distMode: "median_gap", // "median_gap" | "final_bins"
    summaryBy: "hiatus", // "hiatus" | "final_bins" | "year"
    selectedThreshold: 365,
    summarySort: { key: "default", dir: "desc" },
    yearlySort: { key: "year", dir: "asc" },
    profileSort: { key: "final_inactive_days", dir: "desc" },
    profileSearch: "",
    profileSegment: "all",
    selectedProfileUser: null
  };

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function scopeLabel(scope = state.scope) {
    return scope === "full" ? "Full Archive (1970–2018)" : "Scoped (2006–2017)";
  }

  function notAvailableHtml(context = "this metric") {
    return `<div class="not-available-box">
      <strong>—</strong> · ${Shell.escapeHtml(context)} is not measured for Full Archive (1970–2018); scoped to 2006–2017.
    </div>`;
  }

  function showChartTooltip(ev, html) {
    const tip = document.getElementById("chart-tooltip");
    if (!tip) return;
    tip.innerHTML = html;
    tip.hidden = false;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 12, ev.clientX + 14);
    const y = Math.min(window.innerHeight - tip.offsetHeight - 12, ev.clientY + 14);
    tip.style.left = `${Math.max(12, x)}px`;
    tip.style.top = `${Math.max(12, y)}px`;
  }

  function showChartTooltipAtElement(el, html) {
    const tip = document.getElementById("chart-tooltip");
    if (!tip || !el) return;
    tip.innerHTML = html;
    tip.hidden = false;
    const rect = el.getBoundingClientRect();
    const x = Math.min(window.innerWidth - tip.offsetWidth - 12, rect.left + rect.width / 2 - tip.offsetWidth / 2);
    const y = Math.max(12, rect.top - tip.offsetHeight - 10);
    tip.style.left = `${Math.max(12, x)}px`;
    tip.style.top = `${Math.min(window.innerHeight - tip.offsetHeight - 12, y)}px`;
  }

  function hideChartTooltip() {
    const tip = document.getElementById("chart-tooltip");
    if (tip) tip.hidden = true;
  }

  function evaluateActionRules(data) {
    const h365 = data.hiatus_incidence.find((h) => h.threshold_days === 365);
    const prev = data.step3_profiles.previous_gap_1_comparison;
    const totalUsers = data.step3_profiles.summary_stats.total_users;
    const singleSpellPct = ((prev.users_without_completed_gaps / totalUsers) * 100).toFixed(1);
    const scopedRecords = data.yearly_counts.filter((y) => y.included_in_scope).reduce((s, y) => s + y.record_count, 0);
    const fullRecords = data.yearly_counts.reduce((s, y) => s + y.record_count, 0);
    const excludedRecords = fullRecords - scopedRecords;
    const scopedPct = ((scopedRecords / fullRecords) * 100).toFixed(1);
    const excludedPct = ((excludedRecords / fullRecords) * 100).toFixed(1);

    return [
      {
        id: "no-fixed-cutoff",
        tone: "warning",
        badge: "! Threshold not supported",
        title: "Discontinue unsupported churn thresholds",
        why: `${Shell.formatPct(h365.user_pct)} (${Shell.formatCount(h365.user_count)} of ${Shell.formatCount(prev.eligible_users_with_prev_gap_1)} eligible users) had at least one completed gap ≥365 days before another recorded active date.`,
        steps: [
          "Stop short of defining a fixed 30d, 90d, or 365d inactivity churn rate from listening history alone.",
          "Distinguish historical listening records from direct platform engagement or permanent departure.",
          "Proposed future work: re-evaluate only if direct platform-activity or submission-time provenance becomes available."
        ]
      },
      {
        id: "separate-single-spell",
        tone: "info",
        badge: "• Cohort split",
        title: "Keep completed-gap cohort distinct from all scoped users",
        why: `${Shell.formatCount(prev.users_without_completed_gaps)} of ${Shell.formatCount(totalUsers)} scoped users (${singleSpellPct}%) have no positive completed gaps (25 single-active-day and 42 consecutive-day-only accounts).`,
        steps: [
          `Use the ${Shell.formatCount(prev.eligible_users_with_prev_gap_1)}-user eligible cohort as the denominator for completed-gap summaries.`,
          `Retain all ${Shell.formatCount(totalUsers)} scoped users when evaluating final inactivity through 31 Dec 2017.`
        ]
      },
      {
        id: "keep-scoped-baseline",
        tone: "positive",
        badge: "✓ Baseline verified",
        title: "Keep 2006–2017 as the analytical baseline",
        why: `Excludes ${excludedPct}% (${Shell.formatCompact(excludedRecords)}) anomalous or partial records (1970, 1991–2005, 2018) while retaining ${scopedPct}% (${Shell.formatCompact(scopedRecords)}) across 12 complete calendar years.`,
        steps: []
      }
    ];
  }

  /* =========================================================
     LEVEL 1: EXECUTIVE HERO & DRAWER
     ========================================================= */
  function renderHero() {
    const host = document.getElementById("hero-grid");
    const data = state.data;
    if (!host || !data) return;

    const scopedYears = data.yearly_counts.filter((y) => y.included_in_scope);
    const scopedRecords = scopedYears.reduce((s, y) => s + y.record_count, 0);
    const fullRecords = data.yearly_counts.reduce((s, y) => s + y.record_count, 0);
    const excludedRecords = fullRecords - scopedRecords;

    const prev = data.step3_profiles.previous_gap_1_comparison;
    const stats = data.step3_profiles.summary_stats;
    const bins90 = data.step3_profiles.histogram_90d_bins;
    const b0 = bins90[0].user_count; // 0-89d: 1419
    const b1 = bins90[1].user_count; // 90-179d: 422
    const b2 = bins90.slice(2).reduce((s, b) => s + b.user_count, 0); // 180d+: 198
    const h365 = data.hiatus_incidence.find((h) => h.threshold_days === 365);
    const medGap = data.per_user_percentiles.user_median_gap;

    const cat1 = cssVar("--cat-1");
    const cat2 = cssVar("--cat-2");
    const cat3 = cssVar("--cat-3");
    const cat5 = cssVar("--cat-5");
    const perspColor = cssVar("--accent-persp");

    let panel1Html = "";
    let panel2Html = "";

    if (state.scope === "full") {
      panel1Html = `
        <section class="hero-panel">
          <div class="hero-eyebrow">FULL ARCHIVE VOLUME</div>
          <div class="hero-headline-row">
            <span class="hero-big-number">${Shell.formatCompact(fullRecords)}<span class="hero-unit">listens</span></span>
          </div>
          <p class="hero-definition">All archived listening records from 1 Jan 1970 to 24 Jul 2018.
            ${Shell.infoHtml("Full archive records", "Total listening events across all 18 calendar years in the raw archive. Includes 1970 Unix Epoch placeholders and partial 2005/2018 years.")}</p>
          <div class="hero-subs">${Shell.subsHtml([
            { label: "Distinct users", value: Shell.formatCount(FULL_ARCHIVE_DISTINCT_USERS), caption: `vs ${Shell.formatCount(stats.total_users)} scoped`, info: "Total distinct listeners across 1970–2018. Yearly user counts cannot be summed because listeners appear in multiple years." },
            { label: "Out-of-scope records", value: Shell.formatPct((excludedRecords / fullRecords) * 100), caption: `${Shell.formatCount(excludedRecords)} excluded` },
            { label: "Gap metrics", value: "—", caption: "not measured for Full Archive" }
          ])}</div>
          <div class="hero-component">${Shell.stackBarHtml([
            { label: "2006–2017 Scoped", value: scopedRecords, color: perspColor },
            { label: "Excluded years", value: excludedRecords, color: cat5 }
          ])}</div>
          <p class="hero-footnote">${Shell.footnoteHtml("Includes 1970 Unix Epoch placeholders and partial 2005/2018 years.")}</p>
        </section>
      `;

      const y1970 = data.yearly_counts.find((y) => y.year === 1970)?.record_count ?? 0;
      const y2005 = data.yearly_counts.find((y) => y.year === 2005)?.record_count ?? 0;
      const y2018 = data.yearly_counts.find((y) => y.year === 2018)?.record_count ?? 0;
      const ySparse = data.yearly_counts.filter((y) => [1991, 2000, 2004].includes(y.year)).reduce((s, y) => s + y.record_count, 0);

      const archiveDrivers = [
        { name: "2006–2017 Scoped", val: scopedRecords, color: perspColor },
        { name: "2018 Partial (to 24 Jul)", val: y2018, color: cat2 },
        { name: "2005 Ramp-up (from 13 Feb)", val: y2005, color: cat1 },
        { name: "1970 Epoch placeholder", val: y1970, color: cat3 },
        { name: "1991–2004 Sparse", val: ySparse, color: cat5 }
      ];

      panel2Html = `
        <section class="hero-panel">
          <div class="hero-eyebrow">ARCHIVE COMPOSITION</div>
          <div class="hero-headline-row">
            <span class="hero-big-number">${Shell.formatCount(data.yearly_counts.length)}<span class="hero-unit">calendar years</span></span>
          </div>
          <p class="hero-definition">Record distribution across scoped (2006–2017) and excluded years.
            ${Shell.infoHtml("Archive composition", "Breakdown of all 146,914,257 listening events by inclusion status. Sorted highest to lowest by record volume.")}</p>
          <div class="hero-component">
            <ul class="driver-list">
              ${archiveDrivers.map((d) => `
                <li class="driver-row">
                  <span class="driver-name"><span class="legend-dot" style="background:${d.color}"></span><span>${Shell.escapeHtml(d.name)}</span></span>
                  <span class="driver-val">${Shell.formatCount(d.val)}<span class="driver-pct">${Shell.formatPct((d.val / fullRecords) * 100)}</span></span>
                </li>
              `).join("")}
            </ul>
          </div>
          <p class="hero-footnote">12 complete years retained; 6 partial or anomalous years excluded.</p>
        </section>
      `;
    } else {
      const p1Eyebrow = "CHURN SIGNAL FEASIBILITY & COHORT";
      const p1Headline = `${Shell.formatPct(h365.user_pct)}<span class="hero-unit">${Shell.formatCount(h365.user_count)} of ${Shell.formatCount(prev.eligible_users_with_prev_gap_1)} eligible users</span>`;
      const p1Def = `Share of ${Shell.formatCount(prev.eligible_users_with_prev_gap_1)} eligible users (from ${Shell.formatCount(stats.total_users)} scoped listeners) with at least one completed gap ≥365 days before another recorded active date.`;
      const p1Info = "Total scoped cohort (2,039) minus 67 users without positive completed gaps equals 1,972 eligible users (eligible_users_with_prev_gap_1). Proportion with user_max_gap >= 365 days is completed-gap incidence, not a conditional probability of returning.";

      const p1Subs = [
        { label: "Typical completed gap", value: `${medGap.p50} day`, caption: `Median of medians · P90: ${medGap.p90}d · P95: ${medGap.p95}d`, info: "Median of each user's median positive completed gap across the 1,972 eligible users." },
        { label: "Median final inactivity", value: `${stats.p50} days`, caption: `Mean: ${stats.mean}d · ${Shell.formatPct(stats.active_on_cutoff_0d_pct)} active on cutoff`, info: "Days between each user's last recorded active date and 31 Dec 2017 (final_inactive_days; right-censored). 669 of 2,039 users had 0 days on 31 Dec 2017; does not establish current activity." },
        { label: "Final gap > prior gap", value: Shell.formatPct(prev.final_gt_previous_gap_1_pct), caption: `${Shell.formatCount(prev.final_gt_previous_gap_1_users)} of ${Shell.formatCount(prev.eligible_users_with_prev_gap_1)} eligible`, info: "Users whose right-censored final inactivity through 31 Dec 2017 exceeds their most recent positive completed gap." }
      ];

      panel1Html = `
        <section class="hero-panel">
          <div class="hero-eyebrow">${p1Eyebrow}</div>
          <div class="hero-headline-row">
            <span class="hero-big-number">${p1Headline}</span>
          </div>
          <p class="hero-definition">${p1Def} ${Shell.infoHtml("Headline metric", p1Info)}</p>
          <div class="hero-subs">${Shell.subsHtml(p1Subs)}</div>
          <div class="hero-component">${Shell.stackBarHtml([
            { label: "0–89d final inactivity", value: b0, color: cat1 },
            { label: "90–179d final inactivity", value: b1, color: cat2 },
            { label: "180d+ final inactivity", value: b2, color: cat3 }
          ])}</div>
          <p class="hero-footnote">${Shell.footnoteHtml(
            "Scoped 2006–2017 (2,039 users; 1,972 with completed gaps; 67 without). Observation cutoff: 31 Dec 2017.",
            "Cohort basis",
            "All gap and final-inactivity metrics are computed over complete calendar years 2006–2017 with fixed observation cutoff 31 Dec 2017."
          )}</p>
        </section>
      `;

      const scopedDrivers = [
        { name: "0–89d final inactivity", val: b0, pct: (b0 / stats.total_users) * 100, color: cat1 },
        { name: "90–179d final inactivity", val: b1, pct: (b1 / stats.total_users) * 100, color: cat2 },
        { name: "180d+ final inactivity", val: b2, pct: (b2 / stats.total_users) * 100, color: cat3 },
        { name: "No completed gaps (single-spell)", val: prev.users_without_completed_gaps, pct: (prev.users_without_completed_gaps / stats.total_users) * 100, color: cat5 }
      ];

      panel2Html = `
        <section class="hero-panel">
          <div class="hero-eyebrow">COHORT DRIVERS</div>
          <div class="hero-headline-row">
            <span class="hero-big-number">${Shell.formatCompact(scopedRecords)}<span class="hero-unit">${Shell.formatPct((scopedRecords / fullRecords) * 100)} of archive</span></span>
          </div>
          <p class="hero-definition">Listening volume and user base retained in the 2006–2017 analysis window.
            ${Shell.infoHtml("Cohort drivers", "Final inactivity buckets sum to 2,039 scoped users (1,419 + 422 + 198 = 2,039). The 67 single-spell users are a subset without completed prior gaps.")}</p>
          <div class="hero-component">
            <ul class="driver-list">
              ${scopedDrivers.map((d) => `
                <li class="driver-row">
                  <span class="driver-name"><span class="legend-dot" style="background:${d.color}"></span><span>${Shell.escapeHtml(d.name)}</span></span>
                  <span class="driver-val">${Shell.formatCount(d.val)}<span class="driver-pct">${Shell.formatPct(d.pct)}</span></span>
                </li>
              `).join("")}
            </ul>
          </div>
          <p class="hero-footnote">1,048 users have final gap &gt; prior gap; 924 have final gap &le; prior gap.</p>
        </section>
      `;
    }

    const actions = evaluateActionRules(data);
    const panel3Html = `
      <section class="hero-panel">
        <div class="hero-eyebrow">ANALYTICAL FINDINGS</div>
        <div class="hero-headline-row">
          <span class="hero-big-number">${actions.length}<span class="hero-unit">findings</span></span>
          <span class="pill" data-tone="warning">! Threshold not supported</span>
        </div>
        <p class="hero-definition">Evidence-based findings grounded in observed completed-gap incidence and cohort scope.
          ${Shell.infoHtml("Analytical findings", "Each finding is evaluated directly from dashboard_data.json counts. Preserves the decision to discontinue unsupported churn analysis.")}</p>
        <div class="hero-component">
          <div class="action-list">
            ${actions.map((a) => `
              <div class="action-card">
                <div class="action-card-top">
                  <h3 class="action-title">${Shell.escapeHtml(a.title)}</h3>
                  <span class="pill" data-tone="${a.tone}">${Shell.escapeHtml(a.badge)}</span>
                </div>
                <p class="action-why">${Shell.escapeHtml(a.why)}</p>
              </div>
            `).join("")}
          </div>
        </div>
        <p class="hero-footnote">See Methodology &amp; Scope tab for full action steps.</p>
      </section>
    `;

    host.innerHTML = panel1Html + panel2Html + panel3Html;
  }

  function renderDrawer() {
    const host = document.getElementById("kpi-drawer");
    const note = document.getElementById("drawer-scope-note");
    if (!host || !state.data) return;

    if (note) {
      note.textContent = state.scope === "full"
        ? "Gap and cutoff metrics are not measured for Full Archive (1970–2018); scoped to 2006–2017."
        : "Second-tier gap and cutoff measures for Scoped (2006–2017).";
    }

    const p = state.data.per_user_percentiles;
    const s = state.data.step3_profiles.summary_stats;
    const prev = state.data.step3_profiles.previous_gap_1_comparison;
    const isFull = state.scope === "full";

    const cards = [
      {
        label: "Typical completed gap",
        val: isFull ? "—" : `${p.user_median_gap.p50}`,
        unit: isFull ? "" : "day",
        comp: isFull ? "not measured for Full Archive" : `Median of user medians · P90: ${p.user_median_gap.p90}d`,
        info: "Median of per-user median positive completed gaps across 1,972 eligible users in 2006–2017."
      },
      {
        label: "Median longest completed gap",
        val: isFull ? "—" : `${p.user_max_gap.p50}`,
        unit: isFull ? "" : "days",
        comp: isFull ? "not measured for Full Archive" : `P90: ${p.user_max_gap.p90}d · Max: ${Shell.formatCount(p.user_max_gap.global_max)}d`,
        info: "Median of each user's longest completed gap between active dates across 1,972 eligible users."
      },
      {
        label: "Median final inactivity",
        val: isFull ? "—" : `${s.p50}`,
        unit: isFull ? "" : "days",
        comp: isFull ? "not measured for Full Archive" : `Through 31 Dec 2017 · Mean: ${s.mean}d`,
        info: "Median days between last recorded active date and 31 Dec 2017 across all 2,039 scoped users (right-censored)."
      },
      {
        label: "Prior-gap median",
        val: isFull ? "—" : `${prev.previous_gap_1_percentiles.p50}`,
        unit: isFull ? "" : "days",
        comp: isFull ? "not measured for Full Archive" : `${Shell.formatCount(prev.eligible_users_with_prev_gap_1)} eligible users`,
        info: "Median duration of the most recent positive completed gap before the final active spell."
      },
      {
        label: "Active on 31 Dec 2017",
        val: isFull ? "—" : Shell.formatCount(s.active_on_cutoff_0d_users),
        unit: isFull ? "" : "users",
        comp: isFull ? "not measured for Full Archive" : `${Shell.formatPct(s.active_on_cutoff_0d_pct)} of ${Shell.formatCount(s.total_users)}`,
        info: "Users whose last recorded active date in the scoped window was 31 Dec 2017 (0 days final inactivity). Does not establish current activity."
      }
    ];

    host.innerHTML = cards.map((c) => `
      <article class="metric-card">
        <div class="metric-card-label">
          <span>${Shell.escapeHtml(c.label)}</span>
          ${Shell.infoHtml(c.label, c.info)}
        </div>
        <div class="metric-card-value">${Shell.escapeHtml(c.val)}${c.unit ? `<span class="metric-card-unit">${Shell.escapeHtml(c.unit)}</span>` : ""}</div>
        <div class="metric-card-comp">${Shell.escapeHtml(c.comp)}</div>
      </article>
    `).join("");
  }

  /* =========================================================
     LEVEL 2: TREND CHART (CANVAS)
     ========================================================= */
  function getTrendRows() {
    const rows = state.data?.yearly_counts ?? [];
    return state.scope === "scoped" ? rows.filter((y) => y.included_in_scope) : rows;
  }

  function renderTrend() {
    const titleEl = document.getElementById("trend-section-title");
    const stripEl = document.getElementById("trend-period-strip");
    const canvas = document.getElementById("trend-canvas");
    if (!state.data || !canvas) return;

    const label = scopeLabel();
    if (titleEl) titleEl.textContent = `Listening Volume & Active Users, ${label}`;

    const rows = getTrendRows();
    const totalRecords = rows.reduce((s, r) => s + r.record_count, 0);
    const peak = rows.reduce((best, r) => (r.record_count > best.record_count ? r : best), rows[0]);

    if (stripEl) {
      stripEl.innerHTML = `
        <div class="period-stat">
          <span class="period-stat-label">Total records (${Shell.escapeHtml(label)})</span>
          <span class="period-stat-val">${Shell.formatCount(totalRecords)}</span>
        </div>
        <div class="period-stat">
          <span class="period-stat-label">Peak year</span>
          <span class="period-stat-val">${peak.year} · ${Shell.formatCount(peak.record_count)} listens</span>
        </div>
        <div class="period-stat">
          <span class="period-stat-label">Peak year distinct users</span>
          <span class="period-stat-val">${Shell.formatCount(peak.distinct_users)} users</span>
        </div>
        <div class="period-stat">
          <span class="period-stat-label">Calendar years shown</span>
          <span class="period-stat-val">${rows.length} years</span>
        </div>
      `;
    }

    drawTrendCanvas(canvas, rows);
  }

  function drawTrendCanvas(canvas, rows) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width || canvas.parentElement.clientWidth || 720);
    const height = 270;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const textMuted = cssVar("--text-muted");
    const gridColor = cssVar("--chart-grid");
    const perspColor = cssVar("--accent-persp");
    const mutedBar = cssVar("--cat-5");
    const isUsers = state.trendMetric === "users";

    canvas.setAttribute(
      "aria-label",
      `Annual ${isUsers ? "distinct users" : "listening records"} for ${scopeLabel()}, ${rows.length} years`
    );

    const pad = { top: 18, right: 16, bottom: 34, left: 68 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const values = rows.map((r) => (isUsers ? r.distinct_users : r.record_count));
    const scale = Shell.niceScale(Math.max(...values, 1), 4);

    ctx.font = `12px ${cssVar("--font-mono")}`;
    ctx.textBaseline = "middle";

    scale.ticks.forEach((tick) => {
      const y = pad.top + plotH - (tick / scale.max) * plotH;
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.textAlign = "right";
      ctx.fillText(Shell.formatCompact(tick), pad.left - 8, y);
    });

    const slotW = plotW / rows.length;
    const barW = Math.max(6, Math.min(36, slotW * 0.62));
    const bars = [];

    rows.forEach((row, i) => {
      const val = isUsers ? row.distinct_users : row.record_count;
      const barH = (val / scale.max) * plotH;
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - barH;

      ctx.fillStyle = row.included_in_scope ? perspColor : mutedBar;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, Math.max(2, barH), [3, 3, 0, 0]);
      ctx.fill();

      bars.push({ x, y, w: barW, h: Math.max(2, barH), row, val });

      if (rows.length <= 14 || i % 2 === 0 || row.year === 2018) {
        ctx.fillStyle = textMuted;
        ctx.textAlign = "center";
        ctx.fillText(String(row.year), x + barW / 2, height - 14);
      }
    });

    canvas._bars = bars;
    if (!canvas._boundHover) {
      canvas._boundHover = true;
      canvas.addEventListener("mousemove", (ev) => {
        const bRect = canvas.getBoundingClientRect();
        const mx = ev.clientX - bRect.left;
        const hit = (canvas._bars || []).find((b) => mx >= b.x - 4 && mx <= b.x + b.w + 4);
        if (!hit) {
          hideChartTooltip();
          return;
        }
        const r = hit.row;
        showChartTooltip(ev, `
          <div><strong>${r.year}</strong> (${r.included_in_scope ? "In scope" : "Excluded"})</div>
          <div class="mono">Records: ${Shell.formatCount(r.record_count)}</div>
          <div class="mono">Distinct users: ${Shell.formatCount(r.distinct_users)}</div>
          <div>${Shell.escapeHtml(r.notes)}</div>
        `);
      });
      canvas.addEventListener("mouseleave", hideChartTooltip);
    }
  }

  /* =========================================================
     LEVEL 3: DEEP DIVE CHARTS & SUMMARY TABLE
     ========================================================= */
  function renderDeepDive() {
    const titleEl = document.getElementById("deep-section-title");
    const summaryTitleEl = document.getElementById("summary-table-title");
    if (titleEl) titleEl.textContent = `Inactivity & Completed-Gap Splits, ${scopeLabel()}`;
    if (summaryTitleEl) summaryTitleEl.textContent = `Reconciled Summary Table, ${scopeLabel()}`;

    renderHiatusChart();
    renderDistributionChart();
    renderSummaryTable();
  }

  function renderHiatusChart(focusThreshold = null) {
    const host = document.getElementById("hiatus-chart-host");
    if (!host || !state.data) return;
    if (state.scope === "full") {
      host.innerHTML = notAvailableHtml("Users with completed gaps by minimum duration");
      return;
    }

    const rows = state.data.hiatus_incidence;
    const maxPct = 70;
    const persp = cssVar("--accent-persp");
    const cat2 = cssVar("--cat-2");
    const grid = cssVar("--chart-grid");
    const muted = cssVar("--text-muted");

    const W = 540;
    const H = 220;
    const pad = { top: 14, right: 12, bottom: 32, left: 42 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const slotW = plotW / rows.length;
    const barW = Math.max(12, slotW * 0.65);

    const gridLines = [0, 20, 40, 60].map((v) => {
      const y = pad.top + plotH - (v / maxPct) * plotH;
      return `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="${grid}" stroke-width="1"/>
              <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" fill="${muted}" font-size="11" class="mono">${v}%</text>`;
    }).join("");

    const bars = rows.map((r, i) => {
      const barH = (r.user_pct / maxPct) * plotH;
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - barH;
      const isSelected = r.threshold_days === state.selectedThreshold;
      const fill = isSelected ? persp : cat2;
      return `<g class="hiatus-bar-group" data-days="${r.threshold_days}" tabindex="0" role="button" aria-pressed="${isSelected}" aria-label="${Shell.escapeHtml(r.label)}: ${r.user_pct}% (${Shell.formatCount(r.user_count)} of 1,972 eligible users)">
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="3" fill="${fill}" opacity="${isSelected ? "1" : "0.85"}"></rect>
        <text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" fill="${muted}" font-size="10.5" class="mono">${r.threshold_days}d</text>
      </g>`;
    }).join("");

    const activeRow = rows.find((r) => r.threshold_days === state.selectedThreshold) || rows[0];

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Users with completed inactivity gaps by minimum duration, from 30 days to 395 days">
        ${gridLines}
        ${bars}
      </svg>
      <div class="threshold-inspector">
        <span>Selected minimum duration: <strong class="mono">${Shell.escapeHtml(activeRow.label)}</strong></span>
        <span class="mono"><strong>${Shell.formatPct(activeRow.user_pct)}</strong> (${Shell.formatCount(activeRow.user_count)} of 1,972 eligible users)</span>
      </div>
    `;

    host.querySelectorAll(".hiatus-bar-group").forEach((g) => {
      const days = Number(g.getAttribute("data-days"));
      const row = rows.find((r) => r.threshold_days === days);
      const tipHtml = `
        <div><strong>Completed gap ${Shell.escapeHtml(row.label)}</strong></div>
        <div class="mono">${Shell.formatPct(row.user_pct)} · ${Shell.formatCount(row.user_count)} of 1,972 eligible users</div>
        <div>Select bar to pin threshold</div>
      `;
      g.addEventListener("click", () => {
        state.selectedThreshold = days;
        renderHiatusChart();
      });
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          state.selectedThreshold = days;
          renderHiatusChart(days);
        }
      });
      g.addEventListener("mousemove", (ev) => {
        showChartTooltip(ev, tipHtml);
      });
      g.addEventListener("mouseleave", hideChartTooltip);
      g.addEventListener("focus", () => showChartTooltipAtElement(g, tipHtml));
      g.addEventListener("blur", hideChartTooltip);
    });

    if (focusThreshold !== null) {
      host.querySelector(`.hiatus-bar-group[data-days="${focusThreshold}"]`)?.focus();
    }
  }

  function renderDistributionChart() {
    const host = document.getElementById("dist-chart-host");
    if (!host || !state.data) return;
    if (state.scope === "full") {
      host.innerHTML = notAvailableHtml("Completed vs final inactivity distributions");
      return;
    }

    const isMedian = state.distMode === "median_gap";
    const cat1 = cssVar("--cat-1");
    const cat3 = cssVar("--cat-3");
    const grid = cssVar("--chart-grid");
    const muted = cssVar("--text-muted");

    let items = [];
    let noteText = "";

    if (isMedian) {
      const medHist = state.data.per_user_percentiles.user_median_gap.histogram_1_to_30d;
      const overflow = state.data.per_user_percentiles.user_median_gap.overflow_gt_30d;
      const midSlice = medHist.slice(14); // days 15–30
      const midCount = midSlice.reduce((s, d) => s + d.user_count, 0);
      const midPct = midSlice.reduce((s, d) => s + d.user_pct, 0);
      const midCumPct = midSlice.length ? midSlice[midSlice.length - 1].cumulative_pct : 0;

      items = [
        ...medHist.slice(0, 14).map((d) => ({
          label: d.label,
          count: d.user_count,
          pct: d.user_pct,
          cumPct: d.cumulative_pct
        })),
        {
          label: "15–30d",
          count: midCount,
          pct: midPct,
          cumPct: midCumPct
        },
        {
          label: ">30d",
          count: overflow.user_count,
          pct: overflow.user_pct,
          cumPct: 100
        }
      ];
      noteText = `Floored per-user median gaps: 1–14d, grouped 15–30d (${Shell.formatCount(midCount)} users), and >30d (${Shell.formatCount(overflow.user_count)} users); 1,972 eligible users.`;
    } else {
      const bins = state.data.step3_profiles.histogram_90d_bins;
      const head = bins.slice(0, 12);
      const tail = bins.slice(12);
      const tailCount = tail.reduce((s, b) => s + b.user_count, 0);
      const tailPct = tail.reduce((s, b) => s + b.user_pct, 0);

      items = [
        ...head.map((b) => ({
          label: b.label,
          count: b.user_count,
          pct: b.user_pct,
          cumPct: b.cumulative_pct
        })),
        {
          label: "1,080d+",
          count: tailCount,
          pct: tailPct,
          cumPct: 100
        }
      ];
      noteText = `90d bins (0–1,079d) plus grouped 1,080d+ tail (${tail.length} bins, ${Shell.formatCount(tailCount)} users; max 3,657d; 2,039 scoped users) — see Summary Table below for all ${bins.length} bins.`;
    }

    const maxVal = Math.max(...items.map((x) => x.count), 1);
    const scale = Shell.niceScale(maxVal, 4);
    const W = 540;
    const H = 220;
    const pad = { top: 14, right: 20, bottom: 38, left: 48 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const slotW = plotW / items.length;
    const barW = Math.max(10, slotW * 0.65);

    const gridLines = scale.ticks.map((v) => {
      const y = pad.top + plotH - (v / scale.max) * plotH;
      return `<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="${grid}" stroke-width="1"/>
              <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" fill="${muted}" font-size="11" class="mono">${Shell.formatCount(v)}</text>`;
    }).join("");

    const bars = items.map((item, i) => {
      const barH = (item.count / scale.max) * plotH;
      const x = pad.left + i * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - barH;
      const showLbl = items.length <= 12 || i % 2 === 0 || i === items.length - 1;
      let lblX = x + barW / 2;
      if (items.length > 12 && i === items.length - 2) lblX -= 5;
      if (items.length > 12 && i === items.length - 1) lblX += 5;
      const lblSize = items.length > 12 ? "9.5" : "10";
      return `<g class="dist-bar-group" data-idx="${i}" tabindex="0" role="img" aria-label="${Shell.escapeHtml(item.label)}: ${Shell.formatCount(item.count)} users (${Shell.formatPct(item.pct)}, cumulative ${Shell.formatPct(item.cumPct)})">
        <rect x="${x}" y="${y}" width="${barW}" height="${Math.max(2, barH)}" rx="3" fill="${isMedian ? cat1 : cat3}"></rect>
        ${showLbl ? `<text x="${lblX}" y="${H - 14}" text-anchor="middle" fill="${muted}" font-size="${lblSize}" class="mono">${Shell.escapeHtml(item.label)}</text>` : ""}
      </g>`;
    }).join("");

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${isMedian ? "Floored per-user median completed gap distribution (1,972 eligible users)" : "Final inactivity 90-day bin distribution through 31 Dec 2017 (2,039 scoped users)"}">
        ${gridLines}
        ${bars}
      </svg>
      <div class="threshold-inspector">
        <span>${Shell.escapeHtml(noteText)}</span>
      </div>
    `;

    host.querySelectorAll(".dist-bar-group").forEach((g) => {
      const item = items[Number(g.getAttribute("data-idx"))];
      const tipHtml = `
        <div><strong>${Shell.escapeHtml(item.label)}</strong></div>
        <div class="mono">Users: ${Shell.formatCount(item.count)} (${Shell.formatPct(item.pct)})</div>
        <div class="mono">Cumulative: ${Shell.formatPct(item.cumPct)}</div>
      `;
      g.addEventListener("mousemove", (ev) => {
        showChartTooltip(ev, tipHtml);
      });
      g.addEventListener("mouseleave", hideChartTooltip);
      g.addEventListener("focus", () => showChartTooltipAtElement(g, tipHtml));
      g.addEventListener("blur", hideChartTooltip);
    });
  }

  function renderSummaryTable() {
    const host = document.getElementById("summary-table-host");
    if (!host || !state.data) return;

    if (state.scope === "full" && state.summaryBy !== "year") {
      host.innerHTML = notAvailableHtml("Hiatus and final-inactivity summary rows");
      return;
    }

    const sKey = state.summarySort.key;
    const sDir = state.summarySort.dir;
    const mult = sDir === "asc" ? 1 : -1;

    let columns = [];
    let rows = [];
    let footerHtml = "";

    if (state.summaryBy === "hiatus") {
      columns = [
        { key: "threshold_days", label: "Minimum Gap Duration", numeric: false, sticky: true },
        { key: "user_count", label: "Qualifying Users", numeric: true },
        { key: "user_pct", label: "Share of Eligible (1,972)", numeric: true }
      ];
      rows = [...state.data.hiatus_incidence];
      const sortKey = columns.some((c) => c.key === sKey) ? sKey : "threshold_days";
      rows.sort((a, b) => (a[sortKey] - b[sortKey]) * (sKey === "default" ? 1 : mult));
      footerHtml = `<tr><td class="sticky-col">Eligible cohort</td><td class="num">1,972</td><td class="num">100.0%</td></tr>`;
    } else if (state.summaryBy === "final_bins") {
      columns = [
        { key: "bin_start", label: "Final Inactivity Bin", numeric: false, sticky: true },
        { key: "user_count", label: "Users", numeric: true },
        { key: "user_pct", label: "Share", numeric: true },
        { key: "cumulative_pct", label: "Cumulative", numeric: true }
      ];
      rows = [...state.data.step3_profiles.histogram_90d_bins];
      const sortKey = columns.some((c) => c.key === sKey) ? sKey : "bin_start";
      rows.sort((a, b) => (a[sortKey] - b[sortKey]) * (sKey === "default" ? 1 : mult));
      const totalUsers = rows.reduce((s, r) => s + r.user_count, 0);
      footerHtml = `<tr><td class="sticky-col">Total scoped cohort</td><td class="num">${Shell.formatCount(totalUsers)}</td><td class="num">100.0%</td><td class="num">—</td></tr>`;
    } else {
      columns = [
        { key: "year", label: "Year", numeric: false, sticky: true },
        { key: "record_count", label: "Listening Records", numeric: true },
        { key: "distinct_users", label: "Distinct Users", numeric: true },
        { key: "included_in_scope", label: "Scope Status", numeric: false }
      ];
      rows = getTrendRows().map((r) => ({ ...r }));
      const sortKey = columns.some((c) => c.key === sKey) ? sKey : "year";
      rows.sort((a, b) => (Number(a[sortKey]) - Number(b[sortKey])) * (sKey === "default" ? 1 : mult));
      const totalRec = rows.reduce((s, r) => s + r.record_count, 0);
      footerHtml = `<tr><td class="sticky-col">Total (${rows.length} years)</td><td class="num">${Shell.formatCount(totalRec)}</td><td class="num">— (non-additive)</td><td>—</td></tr>`;
    }

    const headHtml = columns.map((c) => Shell.sortableHeaderHtml({
      key: c.key,
      label: c.label,
      sortKey: sKey === "default" ? columns[0].key : sKey,
      sortDir: sKey === "default" ? "asc" : sDir,
      numeric: c.numeric,
      sticky: c.sticky
    })).join("");

    const bodyHtml = rows.map((r) => {
      if (state.summaryBy === "hiatus") {
        return `<tr>
          <td class="sticky-col mono">${Shell.escapeHtml(r.label)}</td>
          <td class="num">${Shell.formatCount(r.user_count)}</td>
          <td class="num">${Shell.formatPct(r.user_pct)}</td>
        </tr>`;
      }
      if (state.summaryBy === "final_bins") {
        return `<tr>
          <td class="sticky-col mono">${Shell.escapeHtml(r.label)}</td>
          <td class="num">${Shell.formatCount(r.user_count)}</td>
          <td class="num">${Shell.formatPct(r.user_pct)}</td>
          <td class="num">${Shell.formatPct(r.cumulative_pct)}</td>
        </tr>`;
      }
      return `<tr>
        <td class="sticky-col mono">${r.year}</td>
        <td class="num">${Shell.formatCount(r.record_count)}</td>
        <td class="num">${Shell.formatCount(r.distinct_users)}</td>
        <td><span class="pill" data-tone="${r.included_in_scope ? "positive" : "neutral"}">${r.included_in_scope ? "✓ Included" : "• Excluded"}</span></td>
      </tr>`;
    }).join("");

    host.innerHTML = `
      <div class="table-scroll">
        <table class="data-table" id="summary-table">
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
          <tfoot>${footerHtml}</tfoot>
        </table>
      </div>
    `;

    Shell.bindSortableHeaders(document.getElementById("summary-table"), (key) => {
      if (state.summarySort.key === key) {
        state.summarySort.dir = state.summarySort.dir === "asc" ? "desc" : "asc";
      } else {
        state.summarySort = { key, dir: "desc" };
      }
      renderSummaryTable();
    });
  }

  /* =========================================================
     TAB 2: METHODOLOGY & SCOPE
     ========================================================= */
  function renderMethodology() {
    const titleEl = document.getElementById("scope-table-title");
    const host = document.getElementById("yearly-table-host");
    const rulesHost = document.getElementById("methodology-rules-host");
    if (!state.data || !host) return;

    if (titleEl) titleEl.textContent = `Yearly Scope & Exclusion Audit, ${scopeLabel()}`;

    const rows = [...getTrendRows()];
    const { key, dir } = state.yearlySort;
    const mult = dir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (key === "notes") return String(a.notes).localeCompare(String(b.notes)) * mult;
      return (Number(a[key]) - Number(b[key])) * mult;
    });

    const cols = [
      { key: "year", label: "Year", numeric: false, sticky: true },
      { key: "record_count", label: "Listening Records", numeric: true },
      { key: "distinct_users", label: "Distinct Users", numeric: true },
      { key: "included_in_scope", label: "Status", numeric: false },
      { key: "notes", label: "Scope Note", numeric: false }
    ];

    const head = cols.map((c) => Shell.sortableHeaderHtml({ ...c, sortKey: key, sortDir: dir })).join("");
    const body = rows.map((r) => `
      <tr>
        <td class="sticky-col mono">${r.year}</td>
        <td class="num">${Shell.formatCount(r.record_count)}</td>
        <td class="num">${Shell.formatCount(r.distinct_users)}</td>
        <td><span class="pill" data-tone="${r.included_in_scope ? "positive" : "neutral"}">${r.included_in_scope ? "✓ Included" : "• Excluded"}</span></td>
        <td>${Shell.escapeHtml(r.notes)}</td>
      </tr>
    `).join("");

    const totalRecords = rows.reduce((s, r) => s + r.record_count, 0);
    host.innerHTML = `
      <div class="table-scroll">
        <table class="data-table" id="yearly-table">
          <thead><tr>${head}</tr></thead>
          <tbody>${body}</tbody>
          <tfoot>
            <tr>
              <td class="sticky-col">Total (${rows.length} years)</td>
              <td class="num">${Shell.formatCount(totalRecords)}</td>
              <td class="num">— (non-additive)</td>
              <td>—</td>
              <td>Sum matches Level 1 &amp; Level 2 totals.</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

    Shell.bindSortableHeaders(document.getElementById("yearly-table"), (nextKey) => {
      state.yearlySort = state.yearlySort.key === nextKey
        ? { key: nextKey, dir: state.yearlySort.dir === "asc" ? "desc" : "asc" }
        : { key: nextKey, dir: "asc" };
      renderMethodology();
    });

    if (rulesHost) {
      const actions = evaluateActionRules(state.data);
      rulesHost.innerHTML = `
        <div class="action-list">
          ${actions.map((a) => `
            <div class="action-card">
              <div class="action-card-top">
                <h4 class="action-title">${Shell.escapeHtml(a.title)}</h4>
                <span class="pill" data-tone="${a.tone}">${Shell.escapeHtml(a.badge)}</span>
              </div>
              <p class="action-why">${Shell.escapeHtml(a.why)}</p>
              ${a.steps.length ? `<ol class="action-steps">${a.steps.map((st) => `<li>${Shell.escapeHtml(st)}</li>`).join("")}</ol>` : ""}
            </div>
          `).join("")}
        </div>
      `;
    }
  }

  /* =========================================================
     TAB 3: USER PROFILES (LEVEL 4)
     ========================================================= */
  function getFilteredProfiles() {
    const raw = state.data?.step3_profiles?.profiles ?? [];
    const hidden = Shell.names.isHidden();
    const q = state.profileSearch.trim().toLowerCase();

    const indexed = raw.map((p, idx) => ({
      ...p,
      display_name: hidden ? `User #${String(idx + 1).padStart(2, "0")}` : p.user_name
    }));

    const filtered = indexed.filter((p) => {
      if (state.profileSegment !== "all" && p.segment !== state.profileSegment) return false;
      if (q) {
        if (hidden) {
          if (!p.display_name.toLowerCase().includes(q)) return false;
        } else {
          if (!p.display_name.toLowerCase().includes(q) && !p.user_name.toLowerCase().includes(q)) return false;
        }
      }
      return true;
    });

    const { key, dir } = state.profileSort;
    const mult = dir === "asc" ? 1 : -1;
    filtered.sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * mult;
      return String(va).localeCompare(String(vb)) * mult;
    });

    return filtered;
  }

  function renderProfiles(focusUser = null) {
    const titleEl = document.getElementById("profiles-title");
    const host = document.getElementById("profiles-table-host");
    const countPill = document.getElementById("profile-count-pill");
    const spotlight = document.getElementById("profile-spotlight");
    if (!state.data || !host) return;

    if (titleEl) titleEl.textContent = `Representative User Profiles, ${scopeLabel()}`;

    if (state.scope === "full") {
      if (spotlight) spotlight.hidden = true;
      if (countPill) countPill.textContent = "—";
      host.innerHTML = notAvailableHtml("Representative user profiles");
      return;
    }

    const totalSample = (state.data?.step3_profiles?.profiles ?? []).length;
    const rows = getFilteredProfiles();
    if (countPill) countPill.textContent = `${rows.length} of ${totalSample} sample shown`;

    const cols = [
      { key: "display_name", label: "User", numeric: false, sticky: true, info: "Listener account label (maskable via Hide usernames; BigQuery: user_name)" },
      { key: "first_active_date", label: "First Active", numeric: false, info: "First active UTC date in 2006–2017 (BigQuery: first_active_date)" },
      { key: "last_active_date", label: "Last Active", numeric: false, info: "Last active UTC date in 2006–2017 (BigQuery: last_active_date)" },
      { key: "total_active_days", label: "Active Days", numeric: true, info: "Unique active UTC dates in 2006–2017 (BigQuery: total_active_days)" },
      { key: "total_listen_events", label: "Listen Events", numeric: true, info: "Total recorded listening events, not unique active days (BigQuery: total_listen_events)" },
      { key: "final_inactive_days", label: "Final Inactivity (d)", numeric: true, info: "Days from last active date through 31 Dec 2017, right-censored (BigQuery: final_inactive_days)" },
      { key: "previous_gap_1", label: "Previous Gap 1 (d)", numeric: true, info: "Most recent positive completed gap before final spell (BigQuery: previous_gap_1)" },
      { key: "previous_gap_2", label: "Previous Gap 2 (d)", numeric: true, info: "Second most recent positive completed gap (BigQuery: previous_gap_2)" },
      { key: "previous_gap_3", label: "Previous Gap 3 (d)", numeric: true, info: "Third most recent positive completed gap (BigQuery: previous_gap_3)" },
      { key: "active_days_per_month_1", label: "Window 1 (30d)", numeric: true, info: "Active days in the 30 days ending on last active date, L−29 to L (BigQuery: active_days_per_month_1)" },
      { key: "active_days_per_month_2", label: "Window 2 (30d)", numeric: true, info: "Active days in the 30-day window preceding Window 1, L−59 to L−30 (BigQuery: active_days_per_month_2)" },
      { key: "active_days_per_month_3", label: "Window 3 (30d)", numeric: true, info: "Active days in the 30-day window preceding Window 2, L−89 to L−60 (BigQuery: active_days_per_month_3)" }
    ];

    const { key, dir } = state.profileSort;
    const head = cols.map((c) => Shell.sortableHeaderHtml({ ...c, sortKey: key, sortDir: dir })).join("");
    const body = rows.length
      ? rows.map((p) => {
          const selected = state.selectedProfileUser === p.user_name;
          return `<tr class="row-clickable ${selected ? "row-selected" : ""}" data-user="${Shell.escapeHtml(p.user_name)}" tabindex="0" aria-selected="${selected}">
            <td class="sticky-col"><strong>${Shell.escapeHtml(p.display_name)}</strong></td>
            <td>${Shell.escapeHtml(Shell.formatDate(p.first_active_date))}</td>
            <td>${Shell.escapeHtml(Shell.formatDate(p.last_active_date))}</td>
            <td class="num">${Shell.formatCount(p.total_active_days)}</td>
            <td class="num">${Shell.formatCount(p.total_listen_events)}</td>
            <td class="num">${Shell.formatCount(p.final_inactive_days)}</td>
            <td class="num">${Shell.formatCount(p.previous_gap_1)}</td>
            <td class="num">${Shell.formatCount(p.previous_gap_2)}</td>
            <td class="num">${Shell.formatCount(p.previous_gap_3)}</td>
            <td class="num">${Shell.formatCount(p.active_days_per_month_1)}</td>
            <td class="num">${Shell.formatCount(p.active_days_per_month_2)}</td>
            <td class="num">${Shell.formatCount(p.active_days_per_month_3)}</td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="12">No profiles match the current filter.</td></tr>`;

    host.innerHTML = `
      <div class="table-scroll">
        <table class="data-table" id="profiles-table">
          <thead><tr>${head}</tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    `;

    Shell.bindSortableHeaders(document.getElementById("profiles-table"), (nextKey) => {
      state.profileSort = state.profileSort.key === nextKey
        ? { key: nextKey, dir: state.profileSort.dir === "asc" ? "desc" : "asc" }
        : { key: nextKey, dir: nextKey === "display_name" ? "asc" : "desc" };
      renderProfiles();
    });

    host.querySelectorAll("tbody tr.row-clickable").forEach((tr) => {
      const toggleRow = (restoreFocus) => {
        const uname = tr.getAttribute("data-user");
        state.selectedProfileUser = state.selectedProfileUser === uname ? null : uname;
        renderProfiles(restoreFocus ? uname : null);
      };
      tr.addEventListener("click", () => toggleRow(false));
      tr.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggleRow(true);
        }
      });
    });

    if (focusUser) {
      host.querySelector(`tbody tr[data-user="${CSS.escape(focusUser)}"]`)?.focus();
    }

    if (spotlight) {
      const sel = rows.find((r) => r.user_name === state.selectedProfileUser);
      if (!sel) {
        spotlight.hidden = true;
      } else {
        const prevGap1Text = sel.previous_gap_1 !== null && sel.previous_gap_1 !== undefined
          ? `${Shell.formatCount(sel.previous_gap_1)}d`
          : "— (unavailable)";
        spotlight.hidden = false;
        spotlight.innerHTML = `
          <div>
            <strong>${Shell.escapeHtml(sel.display_name)}</strong>
            <span class="pill" data-tone="persp">${Shell.escapeHtml(sel.segment.replace(/_/g, " "))}</span>
          </div>
          <div class="spotlight-meta">
            <span>Span: <strong>${Shell.escapeHtml(Shell.formatDate(sel.first_active_date))}</strong> → <strong>${Shell.escapeHtml(Shell.formatDate(sel.last_active_date))}</strong></span>
            <span>Final inactivity: <strong class="mono">${Shell.formatCount(sel.final_inactive_days)}d</strong></span>
            <span>Previous gap 1: <strong class="mono">${prevGap1Text}</strong></span>
            <span>Listen events: <strong class="mono">${Shell.formatCount(sel.total_listen_events)}</strong></span>
          </div>
          <button type="button" class="icon-btn" id="btn-close-spotlight">Close</button>
        `;
        document.getElementById("btn-close-spotlight")?.addEventListener("click", () => {
          state.selectedProfileUser = null;
          renderProfiles();
        });
      }
    }
  }

  /* =========================================================
     RENDER ALL & BIND CONTROLS
     ========================================================= */
  function renderAll() {
    if (!state.data) return;
    renderHero();
    renderDrawer();
    renderTrend();
    renderDeepDive();
    renderMethodology();
    renderProfiles();
  }

  async function loadData() {
    const loadingEl = document.getElementById("app-state-loading");
    const errorEl = document.getElementById("app-state-error");
    const overviewEl = document.getElementById("panel-overview");

    if (loadingEl) loadingEl.hidden = false;
    if (errorEl) errorEl.hidden = true;

    try {
      const res = await fetch(DATA_URL, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      if (loadingEl) loadingEl.hidden = true;
      Shell.selectTab(Shell.getCurrentTab());
      renderAll();
    } catch (err) {
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) {
        errorEl.hidden = false;
        const msg = document.getElementById("app-error-msg");
        if (msg) msg.textContent = `Unable to load ${DATA_URL} (${err.message}).`;
      }
    }
  }

  function init() {
    Shell.initThemeToggle();
    Shell.initNamesToggle();
    Shell.initTabs("overview");
    Shell.initDrawerToggle();

    Shell.bindSegmented("#scope-picker", (scope) => {
      state.scope = scope === "full" ? "full" : "scoped";
      renderAll();
    });

    Shell.bindSegmented("#trend-metric-picker", (metric) => {
      state.trendMetric = metric === "users" ? "users" : "records";
      renderTrend();
    });

    Shell.bindSegmented("#dist-mode-picker", (mode) => {
      state.distMode = mode === "final_bins" ? "final_bins" : "median_gap";
      renderDistributionChart();
    });

    Shell.bindSegmented("#summary-by-picker", (by) => {
      state.summaryBy = by;
      state.summarySort = { key: "default", dir: "asc" };
      renderSummaryTable();
    });

    document.getElementById("profile-search")?.addEventListener("input", (ev) => {
      state.profileSearch = ev.target.value;
      renderProfiles();
    });

    document.getElementById("profile-segment-filter")?.addEventListener("change", (ev) => {
      state.profileSegment = ev.target.value;
      renderProfiles();
    });

    document.getElementById("btn-export-yearly-csv")?.addEventListener("click", () => {
      if (!state.data) return;
      const rows = getTrendRows();
      Shell.downloadCsv(
        `listenbrainz_yearly_${state.scope}.csv`,
        ["year", "record_count", "distinct_users", "included_in_scope", "notes"],
        rows.map((r) => [r.year, r.record_count, r.distinct_users, r.included_in_scope, r.notes])
      );
      Shell.toast("Exported yearly scope CSV");
    });

    document.getElementById("btn-export-profiles-csv")?.addEventListener("click", () => {
      if (!state.data || state.scope === "full") return;
      const rows = getFilteredProfiles();
      const totalSample = (state.data?.step3_profiles?.profiles ?? []).length;
      Shell.downloadCsv(
        "listenbrainz_profiles_scoped.csv",
        [
          "user", "segment", "first_active_date", "last_active_date",
          "total_active_days", "total_listen_events", "final_inactive_days",
          "previous_gap_1", "previous_gap_2", "previous_gap_3",
          "active_days_window_1_30d", "active_days_window_2_30d", "active_days_window_3_30d"
        ],
        rows.map((p) => [
          p.display_name, p.segment, p.first_active_date, p.last_active_date,
          p.total_active_days, p.total_listen_events, p.final_inactive_days,
          p.previous_gap_1, p.previous_gap_2, p.previous_gap_3,
          p.active_days_per_month_1, p.active_days_per_month_2, p.active_days_per_month_3
        ])
      );
      Shell.toast(`Exported ${rows.length} of ${totalSample} sampled profiles to CSV`);
    });

    document.getElementById("btn-export-profiles-json")?.addEventListener("click", () => {
      if (!state.data || state.scope === "full") return;
      const rows = getFilteredProfiles();
      const totalSample = (state.data?.step3_profiles?.profiles ?? []).length;
      const hidden = Shell.names.isHidden();
      const exportRows = hidden
        ? rows.map(({ user_name, ...rest }) => ({ user_name: rest.display_name, ...rest }))
        : rows;
      Shell.downloadJson("listenbrainz_profiles_scoped.json", exportRows);
      Shell.toast(`Exported ${rows.length} of ${totalSample} sampled profiles to JSON`);
    });

    document.getElementById("btn-retry-load")?.addEventListener("click", loadData);

    window.addEventListener("lb:themechange", () => renderAll());
    window.addEventListener("lb:nameschange", () => renderProfiles());
    window.addEventListener("resize", () => {
      if (state.data) renderTrend();
    });

    loadData();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
