/* ListenBrainz v2 Shared Shell Script
   Provides window.Shell helpers per metrics-dashboard-ux/references/design-tokens.md */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "lb_theme",
    hideNames: "lb_hide_names",
    drawer: "lb_kpi_drawer:churn"
  };

  let activePopoverBtn = null;
  let activePopoverEl = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCount(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("en-GB");
  }

  function formatCompact(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    const num = Number(n);
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (Math.abs(num) >= 10_000) return `${(num / 1_000).toFixed(1)}k`;
    return num.toLocaleString("en-GB");
  }

  function formatPct(pct, forceOneDecimal) {
    if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return "—";
    const num = Number(pct);
    if (num > 0 && num < 0.1) return "<0.1%";
    if (forceOneDecimal || Math.abs(num) < 10) return `${num.toFixed(1)}%`;
    return `${num.toFixed(1)}%`;
  }

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function formatDate(iso) {
    if (!iso) return "—";
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    if (!m) return String(iso);
    const year = m[1];
    const month = MONTHS[Number(m[2]) - 1] ?? m[2];
    const day = Number(m[3]);
    return `${day} ${month} ${year}`;
  }

  function toast(message) {
    const el = document.getElementById("shell-toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  /* Theme */
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function setTheme(theme, persist = true) {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEYS.theme, next); } catch (_) {}
    }
    const btn = document.getElementById("btn-theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(next === "light"));
      const label = btn.querySelector("[data-theme-label]");
      const icon = btn.querySelector("[data-theme-icon]");
      if (label) label.textContent = next === "dark" ? "Dark theme" : "Light theme";
      if (icon) icon.textContent = next === "dark" ? "☾" : "☀";
    }
    window.dispatchEvent(new CustomEvent("lb:themechange", { detail: { theme: next } }));
  }

  function initThemeToggle(btnId = "btn-theme-toggle") {
    const btn = document.getElementById(btnId);
    setTheme(getTheme(), false);
    if (!btn) return;
    btn.addEventListener("click", () => {
      setTheme(getTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* Hide Names */
  const names = {
    isHidden() {
      const params = new URLSearchParams(window.location.search);
      if (params.get("hide_names") === "1") return true;
      try { return localStorage.getItem(STORAGE_KEYS.hideNames) === "1"; } catch (_) { return false; }
    },
    setHidden(hidden) {
      try { localStorage.setItem(STORAGE_KEYS.hideNames, hidden ? "1" : "0"); } catch (_) {}
      const btn = document.getElementById("btn-hide-names");
      if (btn) btn.setAttribute("aria-pressed", String(hidden));
      window.dispatchEvent(new CustomEvent("lb:nameschange", { detail: { hidden } }));
    }
  };

  function initNamesToggle(btnId = "btn-hide-names") {
    const btn = document.getElementById(btnId);
    const initial = names.isHidden();
    if (btn) {
      btn.setAttribute("aria-pressed", String(initial));
      btn.addEventListener("click", () => {
        names.setHidden(!names.isHidden());
      });
    }
  }

  /* Segmented Control */
  function setSegmentedActive(containerSelector, value) {
    const root = typeof containerSelector === "string"
      ? document.querySelector(containerSelector)
      : containerSelector;
    if (!root) return;
    root.querySelectorAll(".seg-btn").forEach((btn) => {
      const val = btn.getAttribute("data-window") ?? btn.getAttribute("data-value");
      const active = val === value;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function bindSegmented(containerSelector, onChange) {
    const root = typeof containerSelector === "string"
      ? document.querySelector(containerSelector)
      : containerSelector;
    if (!root) return;
    root.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-window") ?? btn.getAttribute("data-value");
        setSegmentedActive(root, val);
        if (typeof onChange === "function") onChange(val);
      });
    });
  }

  /* Tabs */
  let currentTabId = "overview";

  function selectTab(tabId, moveFocus = false) {
    currentTabId = tabId;
    const tabs = Array.from(document.querySelectorAll('.tab[role="tab"]'));
    tabs.forEach((tab) => {
      const selected = tab.getAttribute("data-tab") === tabId;
      tab.setAttribute("aria-selected", String(selected));
      tab.setAttribute("tabindex", selected ? "0" : "-1");
      if (selected && moveFocus) tab.focus();
    });
    document.querySelectorAll('.tab-panel[role="tabpanel"]').forEach((panel) => {
      panel.hidden = panel.getAttribute("data-tab-panel") !== tabId;
    });
    window.dispatchEvent(new CustomEvent("lb:tabchange", { detail: { tab: tabId } }));
  }

  function initTabs(defaultTab = "overview") {
    const tabs = Array.from(document.querySelectorAll('.tab[role="tab"]'));
    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => {
        selectTab(tab.getAttribute("data-tab"));
      });
      tab.addEventListener("keydown", (ev) => {
        let nextIdx = -1;
        if (ev.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === "Home") nextIdx = 0;
        else if (ev.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx >= 0) {
          ev.preventDefault();
          selectTab(tabs[nextIdx].getAttribute("data-tab"), true);
        }
      });
    });
    selectTab(defaultTab);
  }

  /* Drawer Toggle */
  function initDrawerToggle(btnId = "btn-drawer-toggle", drawerId = "kpi-drawer") {
    const btn = document.getElementById(btnId);
    const drawer = document.getElementById(drawerId);
    if (!btn || !drawer) return;
    let open = false;
    try { open = localStorage.getItem(STORAGE_KEYS.drawer) === "1"; } catch (_) {}

    const sync = () => {
      drawer.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Hide extra metric cards ▴" : "Show all metric cards ▾";
    };
    sync();

    btn.addEventListener("click", () => {
      open = !open;
      try { localStorage.setItem(STORAGE_KEYS.drawer, open ? "1" : "0"); } catch (_) {}
      sync();
    });
  }

  /* Info Popovers (one open at a time) */
  function closePopover(restoreFocus = false) {
    const prevBtn = activePopoverBtn;
    if (activePopoverEl) {
      activePopoverEl.hidden = true;
      activePopoverEl = null;
    }
    if (activePopoverBtn) {
      activePopoverBtn.setAttribute("aria-expanded", "false");
      activePopoverBtn = null;
    }
    if (restoreFocus && prevBtn && typeof prevBtn.focus === "function") {
      prevBtn.focus();
    }
  }

  function ensurePopoverEl() {
    let el = document.getElementById("shell-info-popover");
    if (!el) {
      el = document.createElement("div");
      el.id = "shell-info-popover";
      el.className = "info-pop";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-labelledby", "shell-info-popover-title");
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  function bindPopovers() {
    if (bindPopovers._bound) return;
    bindPopovers._bound = true;

    document.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".info-btn[data-info]");
      if (btn) {
        ev.stopPropagation();
        if (activePopoverBtn === btn) {
          closePopover();
          return;
        }
        closePopover();
        const pop = ensurePopoverEl();
        const title = btn.getAttribute("data-info-title") || "Metric definition";
        const body = btn.getAttribute("data-info") || "";
        pop.innerHTML = `<div id="shell-info-popover-title" class="info-pop-title">${escapeHtml(title)}</div><div>${escapeHtml(body)}</div>`;
        pop.hidden = false;
        const rect = btn.getBoundingClientRect();
        const top = Math.min(window.innerHeight - pop.offsetHeight - 12, rect.bottom + 8);
        const left = Math.min(window.innerWidth - pop.offsetWidth - 12, Math.max(12, rect.left - 24));
        pop.style.top = `${Math.max(12, top)}px`;
        pop.style.left = `${left}px`;
        btn.setAttribute("aria-expanded", "true");
        activePopoverBtn = btn;
        activePopoverEl = pop;
        return;
      }
      if (activePopoverEl && !ev.target.closest("#shell-info-popover")) {
        closePopover();
      }
    });

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && activePopoverEl) closePopover(true);
    });
  }

  function infoHtml(title, body) {
    const safeTitle = escapeHtml(title);
    const safeBody = escapeHtml(body);
    return `<button type="button" class="info-btn" aria-label="${safeTitle}: ${safeBody}" aria-expanded="false" title="${safeBody}" data-info-title="${safeTitle}" data-info="${safeBody}">i</button>`;
  }

  function subsHtml(items) {
    return items.slice(0, 3).map((item) => `
      <div class="hero-sub">
        <div class="hero-sub-label">
          <span>${escapeHtml(item.label)}</span>
          ${item.info ? infoHtml(item.label, item.info) : ""}
        </div>
        <div class="hero-sub-value">${escapeHtml(item.value)}</div>
        <div class="hero-sub-caption">${escapeHtml(item.caption ?? "")}</div>
      </div>
    `).join("");
  }

  function stackBarHtml(segments) {
    const total = segments.reduce((acc, s) => acc + (s.value || 0), 0) || 1;
    const bar = segments.map((s) => {
      const width = ((s.value / total) * 100).toFixed(2);
      return `<div class="hero-stack-seg" style="width:${width}%;background:${s.color}" title="${escapeHtml(`${s.label}: ${formatCount(s.value)}`)}"></div>`;
    }).join("");
    const legend = segments.map((s) => `
      <span class="legend-item">
        <span class="legend-dot" style="background:${s.color}"></span>
        <span>${escapeHtml(s.label)}: <strong class="mono">${formatCount(s.value)}</strong></span>
      </span>
    `).join("");
    return `<div class="hero-stack-bar" role="img" aria-label="${escapeHtml(segments.map((s) => `${s.label} ${formatCount(s.value)}`).join(", "))}">${bar}</div><div class="hero-stack-legend">${legend}</div>`;
  }

  function footnoteHtml(text, infoTitle, infoBody) {
    return `${escapeHtml(text)}${infoBody ? infoHtml(infoTitle || "Method", infoBody) : ""}`;
  }

  const freshness = {
    render(elId, { label, tone = "info", tip = "" }) {
      const el = document.getElementById(elId);
      if (!el) return;
      el.className = "pill";
      el.setAttribute("data-tone", tone);
      el.setAttribute("title", tip);
      el.innerHTML = `<span aria-hidden="true">•</span><span>${escapeHtml(label)}</span>`;
    }
  };

  /* Sortable Headers */
  function sortableHeaderHtml({ key, label, sortKey, sortDir, numeric = false, sticky = false, info = "" }) {
    const isSorted = sortKey === key;
    const ariaSort = isSorted ? (sortDir === "asc" ? "ascending" : "descending") : "none";
    const ind = isSorted ? (sortDir === "asc" ? "▲" : "▼") : "↕";
    const classes = ["sortable"];
    if (numeric) classes.push("num");
    if (sticky) classes.push("sticky-col");
    return `<th class="${classes.join(" ")}" aria-sort="${ariaSort}" data-sort-key="${escapeHtml(key)}">
      <div class="th-sort-wrap">
        <button type="button" class="sort-btn">
          <span>${escapeHtml(label)}</span>
          <span class="sort-ind" aria-hidden="true">${ind}</span>
        </button>
        ${info ? infoHtml(label, info) : ""}
      </div>
    </th>`;
  }

  function bindSortableHeaders(tableEl, onSort) {
    if (!tableEl) return;
    tableEl.querySelectorAll("th.sortable .sort-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const th = btn.closest("th.sortable");
        const key = th.getAttribute("data-sort-key");
        onSort(key);
      });
    });
  }

  function niceScale(maxVal, ticks = 4) {
    if (!maxVal || maxVal <= 0) return { max: 1, step: 0.25, ticks: [0, 0.25, 0.5, 0.75, 1] };
    const rough = maxVal / ticks;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
    const frac = rough / pow10;
    let niceFrac = 10;
    if (frac <= 1) niceFrac = 1;
    else if (frac <= 2) niceFrac = 2;
    else if (frac <= 5) niceFrac = 5;
    const step = niceFrac * pow10;
    const niceMax = Math.ceil(maxVal / step) * step;
    const out = [];
    for (let v = 0; v <= niceMax + step * 0.001; v += step) out.push(v);
    return { max: niceMax, step, ticks: out };
  }

  function downloadCsv(filename, headers, rows) {
    const escapeCell = (v) => {
      const s = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(escapeCell).join(",")];
    rows.forEach((r) => lines.push(r.map(escapeCell).join(",")));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function downloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  bindPopovers();

  window.Shell = {
    escapeHtml,
    formatCount,
    formatCompact,
    formatPct,
    formatDate,
    toast,
    theme: { get: getTheme, set: setTheme },
    initThemeToggle,
    names,
    initNamesToggle,
    setSegmentedActive,
    bindSegmented,
    selectTab,
    getCurrentTab: () => currentTabId,
    initTabs,
    initDrawerToggle,
    infoHtml,
    subsHtml,
    stackBarHtml,
    footnoteHtml,
    freshness,
    sortableHeaderHtml,
    bindSortableHeaders,
    niceScale,
    downloadCsv,
    downloadJson
  };
})();
