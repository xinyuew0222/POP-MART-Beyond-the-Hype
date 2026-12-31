/* ==========================================================================
   POP MART — Beyond the Hype
   Interactive Research Charts & Operating Stress-Test Engine
   Data bound strictly to 03_Data/Processed/popmart.json & 07_Report/Web_Copy.json
   ========================================================================== */

(function () {
  'use strict';

  const COLORS = {
    ink: '#1A1A1A',
    secondary: '#3E3B37',
    muted: '#6C665E',
    faint: '#968F85',
    hairline: '#E3DDD3',
    claret: '#8B1E3F',
    claretLight: '#C97B90',
    pine: '#1B4D3E',
    pineLight: '#6CA08E',
    slate: '#2D4A63',
    slateLight: '#7E99B0',
    ochre: '#9A6B2F',
    sand: '#D8CFC2',
    paper: '#FAF8F5',
    white: '#FFFFFF'
  };

  const IP_NAMES = {
    the_monsters: 'THE MONSTERS',
    twinkle_twinkle: 'Twinkle Twinkle',
    molly: 'MOLLY',
    skullpanda: 'SKULLPANDA',
    dimoo: 'DIMOO',
    crybaby: 'CRYBABY',
    hirono: 'HIRONO',
    hacipupu: 'HACIPUPU',
    zsiga: 'Zsiga',
    sweet_bean: 'Sweet Bean',
    pucky: 'PUCKY'
  };

  const IP_PALETTE = {
    the_monsters: '#8B1E3F',
    twinkle_twinkle: '#1B4D3E',
    molly: '#2D4A63',
    skullpanda: '#9A6B2F',
    dimoo: '#5C4D7D',
    crybaby: '#B55D3C',
    hirono: '#3D7A7A',
    hacipupu: '#7A7267',
    zsiga: '#8C6E58',
    sweet_bean: '#A68A64',
    pucky: '#6E7F80'
  };

  let DATA = null;
  let COPY = null;
  let FACT_MAP = new Map();

  /* ------------------------------------------------------------------------
     Formatting & Lookup Utilities
     ------------------------------------------------------------------------ */

  function ipLabel(slug) {
    return IP_NAMES[slug] || slug;
  }

  function getFact(section, cell) {
    return FACT_MAP.get(`${section}!${cell}`) || null;
  }

  function getFacts(section, metric) {
    return DATA.facts.filter((f) => f.section === section && f.metric === metric);
  }

  function getFactByPeriod(section, metric, period) {
    return DATA.facts.find(
      (f) => f.section === section && f.metric === metric && f.period === period
    ) || null;
  }

  function fmtBn(rmbThousand, decimals = 2, signed = false) {
    if (rmbThousand === null || rmbThousand === undefined) return '—';
    const val = rmbThousand / 1e6;
    const abs = Math.abs(val).toFixed(decimals);
    if (val < 0) return `\u2212RMB ${abs}bn`;
    if (signed && val > 0) return `+RMB ${abs}bn`;
    return `RMB ${abs}bn`;
  }

  function fmtM(rmbThousand, signed = false) {
    if (rmbThousand === null || rmbThousand === undefined) return '—';
    const val = rmbThousand / 1e3;
    const abs = Math.round(Math.abs(val)).toLocaleString('en-GB');
    if (val < 0) return `\u2212RMB ${abs}m`;
    if (signed && val > 0) return `+RMB ${abs}m`;
    return `RMB ${abs}m`;
  }

  function fmtPct(ratio, decimals = 2, signed = false) {
    if (ratio === null || ratio === undefined) return '—';
    const val = ratio * 100;
    const abs = Math.abs(val).toFixed(decimals);
    if (val < 0) return `\u2212${abs}%`;
    if (signed && val > 0) return `+${abs}%`;
    return `${abs}%`;
  }

  function fmtPp(ratio, decimals = 2) {
    if (ratio === null || ratio === undefined) return '—';
    const val = ratio * 100;
    const abs = Math.abs(val).toFixed(decimals);
    if (val < 0) return `\u2212${abs} pp`;
    if (val > 0) return `+${abs} pp`;
    return `0.00 pp`;
  }

  function fmtRange(low, high) {
    if (low === null || high === null) return '—';
    const lo = Math.round(low * 100);
    const hi = Math.round(high * 100);
    const fmt = (n) => (n < 0 ? `\u2212${Math.abs(n)}%` : `+${n}%`);
    return `${fmt(lo)} to ${fmt(hi)}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Shared Interactive Tooltip
     ------------------------------------------------------------------------ */

  const tooltipEl = document.getElementById('chart-tooltip');

  function showTooltip(evt, html) {
    tooltipEl.innerHTML = html;
    tooltipEl.classList.add('visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 12) {
      x = evt.clientX - rect.width - pad;
    }
    if (y < 10) {
      y = evt.clientY + 18;
    }
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
  }

  function hideTooltip() {
    tooltipEl.classList.remove('visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }

  function bindTooltips(container) {
    container.querySelectorAll('[data-tip]').forEach((el) => {
      el.addEventListener('mouseenter', (e) => showTooltip(e, el.getAttribute('data-tip')));
      el.addEventListener('mousemove', moveTooltip);
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  /* ------------------------------------------------------------------------
     Data Loading (Live JSON with Verbatim Bundle Fallback)
     ------------------------------------------------------------------------ */

  async function loadDatasets() {
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch('../03_Data/Processed/popmart.json', { cache: 'no-store' }),
          fetch('../07_Report/Web_Copy.json', { cache: 'no-store' })
        ]);
        if (pRes.ok && cRes.ok) {
          DATA = await pRes.json();
          COPY = await cRes.json();
        }
      } catch (_) {
        // Fall through to bundled verbatim snapshot
      }
    }
    if (!DATA && window.__POPMART_DATA__) DATA = window.__POPMART_DATA__;
    if (!COPY && window.__WEB_COPY__) COPY = window.__WEB_COPY__;

    if (!DATA || !COPY) {
      throw new Error('Required datasets could not be loaded.');
    }

    FACT_MAP = new Map();
    for (const f of DATA.facts) {
      FACT_MAP.set(`${f.section}!${f.cell}`, f);
    }
  }

  /* ------------------------------------------------------------------------
     Reader-Facing Method Notes & Complete Source Citations (Modules 01–06)
     ------------------------------------------------------------------------ */

  const PUBLIC_MODULE_META = {
    '01': {
      method: 'Percentage points equal each component\u2019s revenue change divided by prior-period group revenue; contribution share equals each component\u2019s share of net group revenue change.',
      sources: ['SRC-07 pp. 2, 30']
    },
    '02': {
      method: 'PRC includes Hong Kong, Macao and Taiwan. Unaudited Q3 2026 estimated ranges are displayed separately with no midpoint or IP attribution.',
      sources: ['SRC-05 pp. 28, 30\u201332 (FY2024\u2013FY2025 stores)', 'SRC-07 pp. 25, 27\u201329 (H1 2026)', 'SRC-08 p. 1 (Q3 2026 update)']
    },
    '03': {
      method: 'Disclosed IPs are ranked against consolidated group sales, with annual (FY) and interim (H1) periods shown separately. Coverage begins at first disclosure and undisclosed periods remain blank. The 10% hit threshold is a study convention; annual lifecycle stages classify YoY growth as Growth (>+20%), Stable (\u221220% to +20%), or Decline (<\u221220%).',
      sources: ['SRC-01 p. 22', 'SRC-03 p. 30', 'SRC-05 p. 33', 'SRC-07 p. 30', 'SRC-09 p. 24']
    },
    '04': {
      method: 'Cash conversion uses consolidated profit including non-controlling interests. Free cash flow is stated before lease principal repayments; cash taxes paid and accrued tax expense can differ.',
      sources: ['SRC-01 pp. 2, 4\u20135', 'SRC-02 p. 186', 'SRC-03 pp. 2, 4\u20135', 'SRC-04 p. 196', 'SRC-05 pp. 2, 4\u20135', 'SRC-06 p. 226', 'SRC-07 pp. 2, 4\u20135, 35', 'SRC-09 pp. 30, 56\u201357', 'SRC-10 p. 70']
    },
    '05': {
      method: 'Revenue breakeven includes Twinkle Twinkle within the remainder base. The three illustrative FY2026 scenarios model Twinkle Twinkle separately and assign no probabilities.',
      sources: ['SRC-05 pp. 2, 33 (FY2025 baseline)', 'Illustrative Scenario Model']
    },
    '06': {
      method: 'London store observations will be added following completion and review of repeat fieldwork visits. Uncollected fields are displayed as dashes rather than zero.',
      sources: ['London Retail Fieldwork Protocol (Pending)']
    }
  };

  /* ------------------------------------------------------------------------
     Render Editorial Copy & Executive Strip
     ------------------------------------------------------------------------ */

  function renderMastheadAndCopy() {
    const asOf = COPY.as_of || '2026-10-27';
    const asOfPretty = new Date(`${asOf}T00:00:00Z`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC'
    });
    document.getElementById('masthead-as-of').textContent =
      `Data as of ${asOfPretty} \u00B7 Reporting Currency: RMB`;
    document.getElementById('footer-as-of').textContent = `As of ${asOfPretty}`;

    // Executive Key Figures Strip (all deltas derived dynamically from popmart.json)
    const revH125 = getFact('02_Raw_Financials', 'G6').value;
    const revH126 = getFact('02_Raw_Financials', 'H6').value;
    const twH125 = getFact('03_Raw_IP', 'G12').value;
    const twH126 = getFact('03_Raw_IP', 'H12').value;
    const revYoY = getFact('05_IP_Analysis', 'H29').value;
    const twContrib = getFact('05_IP_Analysis', 'H31').value;
    const cashConv26 = getFact('06_Financial_Quality', 'H14').value;
    const cashConv25 = getFact('06_Financial_Quality', 'G14').value;
    const invDays26 = getFact('06_Financial_Quality', 'H22').value;
    const invDays25 = getFact('06_Financial_Quality', 'G22').value;
    const q3Total = getFact('04_Raw_Geography', 'G17');

    const stripItems = [
      {
        label: 'H1 2026 Group Sales',
        value: fmtBn(revH126),
        cls: 'pos',
        note: `${fmtPct(revYoY, 2, true)} YoY (SRC-07 p. 2)`
      },
      {
        label: 'Twinkle Twinkle Share of Net Growth',
        value: fmtPct(twContrib, 1),
        cls: '',
        note: `${fmtBn(twH126 - twH125, 2, true)} of ${fmtBn(revH126 - revH125, 2, true)} net rise`
      },
      {
        label: 'H1 2026 Cash Conversion',
        value: fmtPct(cashConv26, 1),
        cls: 'neg',
        note: `Down from ${fmtPct(cashConv25, 1)} in H1 2025`
      },
      {
        label: 'Inventory Turnover Days',
        value: `${invDays26} days`,
        cls: 'neg',
        note: `Up from ${invDays25} days in H1 2025`
      },
      {
        label: 'Q3 2026 Est. Group YoY',
        value: fmtRange(q3Total.low, q3Total.high),
        cls: 'neg',
        note: 'Unaudited update (SRC-08 p. 1)'
      }
    ];

    document.getElementById('executive-strip').innerHTML = stripItems
      .map(
        (item) => `
      <div class="kf-item">
        <span class="kf-label">${escapeHtml(item.label)}</span>
        <span class="kf-value ${item.cls}">${escapeHtml(item.value)}</span>
        <span class="kf-note">${escapeHtml(item.note)}</span>
      </div>`
      )
      .join('');

    // Render all 6 module copy blocks from Web_Copy.json with reader-facing footers
    for (const mod of COPY.modules) {
      const copyEl = document.getElementById(`copy-${mod.id}`);
      if (copyEl) {
        copyEl.innerHTML = `
          <div class="module-kicker">Module ${escapeHtml(mod.id)} &middot; ${escapeHtml(mod.label)}</div>
          <h2 class="module-headline">${escapeHtml(mod.headline)}</h2>
          <p class="module-standfirst">${escapeHtml(mod.standfirst)}</p>
          <div class="module-prose">
            ${mod.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>
        `;
      }

      const titleEl = document.getElementById(`chart-title-${mod.id}`);
      if (titleEl && mod.visual) {
        titleEl.textContent = mod.visual.title;
      }

      const meta = PUBLIC_MODULE_META[mod.id] || { method: mod.method_note, sources: mod.sources };
      const footerEl = document.getElementById(`footer-${mod.id}`);
      if (footerEl) {
        footerEl.innerHTML = `
          <div><strong>Method:</strong> ${escapeHtml(meta.method)}</div>
          <div><strong>Sources:</strong> ${escapeHtml(meta.sources.join(' \u00B7 '))}</div>
        `;
      }
    }

    // Module 06 concise public pending notice
    document.getElementById('fieldwork-empty-state').textContent =
      'London store observations are pending. Findings will be added following fieldwork.';
  }

  /* ------------------------------------------------------------------------
     MODULE 01: Growth Contribution Waterfall Chart
     ------------------------------------------------------------------------ */

  let m01Mode = 'rmb';

  function renderModule01() {
    const rev25 = getFact('02_Raw_Financials', 'G6').value;
    const rev26 = getFact('02_Raw_Financials', 'H6').value;
    const tw25 = getFact('03_Raw_IP', 'G12').value;
    const tw26 = getFact('03_Raw_IP', 'H12').value;
    const mon25 = getFact('03_Raw_IP', 'G6').value;
    const mon26 = getFact('03_Raw_IP', 'H6').value;

    const netDelta = rev26 - rev25;
    const twDelta = tw26 - tw25;
    const monDelta = mon26 - mon25;
    const otherDelta = netDelta - twDelta - monDelta;

    const revYoY = getFact('05_IP_Analysis', 'H29').value;
    const monContrib = getFact('05_IP_Analysis', 'H30').value;
    const twContrib = getFact('05_IP_Analysis', 'H31').value;
    const exBothYoY = getFact('05_IP_Analysis', 'H34').value;

    const twPp = twDelta / rev25;
    const monPp = monDelta / rev25;
    const otherPp = otherDelta / rev25;
    const otherContrib = otherDelta / netDelta;

    // Mini metrics strip
    document.getElementById('metrics-01').innerHTML = [
      { label: 'Group Revenue YoY', val: fmtPct(revYoY, 2, true), cls: 'pos', sub: `${fmtBn(rev25)} \u2192 ${fmtBn(rev26)}` },
      { label: 'Twinkle Twinkle Share', val: fmtPct(twContrib, 1), cls: 'pos', sub: `${fmtPp(twPp)} of group growth` },
      { label: 'THE MONSTERS Drag', val: fmtPct(monContrib, 1), cls: 'neg', sub: `${fmtPp(monPp)} of group growth` },
      { label: 'Ex-Both Focal IPs YoY', val: fmtPct(exBothYoY, 2, true), cls: 'pos', sub: `${fmtBn(otherDelta, 2, true)} net addition` }
    ]
      .map(
        (m) => `
      <div class="mini-stat">
        <span class="mini-stat-label">${m.label}</span>
        <span class="mini-stat-val ${m.cls}">${m.val}</span>
        <span class="mini-stat-sub">${m.sub}</span>
      </div>`
      )
      .join('');

    const container = document.getElementById('chart-01');
    const W = 620;
    const H = 310;
    const pad = { top: 30, right: 20, bottom: 54, left: 56 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    if (m01Mode === 'rmb') {
      const bars = [
        { label: 'H1 2025\nRevenue', start: 0, end: rev25 / 1e6, val: rev25, color: COLORS.slate, type: 'total', pp: null, share: null },
        { label: 'Twinkle\nTwinkle', start: rev25 / 1e6, end: (rev25 + twDelta) / 1e6, val: twDelta, color: COLORS.pine, type: 'delta', pp: twPp, share: twContrib },
        { label: 'THE\nMONSTERS', start: (rev25 + twDelta) / 1e6, end: (rev25 + twDelta + monDelta) / 1e6, val: monDelta, color: COLORS.claret, type: 'delta', pp: monPp, share: monContrib },
        { label: 'All Other\nBusiness', start: (rev25 + twDelta + monDelta) / 1e6, end: rev26 / 1e6, val: otherDelta, color: COLORS.pineLight, type: 'delta', pp: otherPp, share: otherContrib },
        { label: 'H1 2026\nRevenue', start: 0, end: rev26 / 1e6, val: rev26, color: COLORS.ink, type: 'total', pp: revYoY, share: 1 }
      ];

      const maxY = 20;
      const yScale = (v) => pad.top + plotH - (v / maxY) * plotH;
      const step = plotW / bars.length;
      const barW = Math.min(72, step * 0.56);

      let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      // Gridlines
      for (let t = 0; t <= 20; t += 5) {
        const y = yScale(t);
        svg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
        svg += `<text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${t}bn</text>`;
      }

      // Connectors & Bars
      bars.forEach((b, i) => {
        const cx = pad.left + i * step + step / 2;
        const x = cx - barW / 2;
        const yTop = yScale(Math.max(b.start, b.end));
        const yBot = yScale(Math.min(b.start, b.end));
        const h = Math.max(2, yBot - yTop);

        if (i < bars.length - 1) {
          const nextCx = pad.left + (i + 1) * step + step / 2;
          const connY = yScale(b.end);
          svg += `<line x1="${cx + barW / 2}" y1="${connY}" x2="${nextCx - barW / 2}" y2="${connY}" stroke="${COLORS.faint}" stroke-dasharray="3 3" stroke-width="1" />`;
        }

        const tipHtml = escapeHtml(`
          <div class="tt-title">${b.label.replace('\n', ' ')}</div>
          <div class="tt-row"><span>Amount</span><strong>${b.type === 'delta' ? fmtBn(b.val, 2, true) : fmtBn(b.val, 2)}</strong></div>
          ${b.pp !== null ? `<div class="tt-row"><span>Growth Impact</span><strong>${fmtPp(b.pp)}</strong></div>` : ''}
          ${b.type === 'delta' ? `<div class="tt-row"><span>Share of Net Growth</span><strong>${fmtPct(b.share, 1)}</strong></div>` : ''}
          <div class="tt-muted">SRC-07 pp. 2, 30</div>
        `);

        svg += `<rect x="${x}" y="${yTop}" width="${barW}" height="${h}" rx="2" fill="${b.color}" class="svg-interactive" data-tip="${tipHtml}" />`;

        const valLabel = b.type === 'delta'
          ? (Math.abs(b.val) < 1e6 ? fmtM(b.val, true) : fmtBn(b.val, 2, true))
          : fmtBn(b.val, 2);
        const labelY = b.val < 0 ? yBot + 14 : yTop - 7;
        svg += `<text x="${cx}" y="${labelY}" text-anchor="middle" class="svg-value-label">${valLabel}</text>`;

        const lines = b.label.split('\n');
        lines.forEach((ln, li) => {
          svg += `<text x="${cx}" y="${pad.top + plotH + 18 + li * 13}" text-anchor="middle" class="svg-axis-label">${ln}</text>`;
        });
      });

      svg += `</svg>`;
      container.innerHTML = svg;
    } else {
      // Percentage-point contribution view
      const items = [
        { label: 'Twinkle Twinkle', pp: twPp, share: twContrib, val: twDelta, color: COLORS.pine },
        { label: 'All Other Business', pp: otherPp, share: otherContrib, val: otherDelta, color: COLORS.pineLight },
        { label: 'THE MONSTERS', pp: monPp, share: monContrib, val: monDelta, color: COLORS.claret },
        { label: 'Total Group YoY', pp: revYoY, share: 1, val: netDelta, color: COLORS.ink }
      ];

      const minX = -0.11;
      const maxX = 0.28;
      const xScale = (v) => pad.left + 104 + ((v - minX) / (maxX - minX)) * (plotW - 114);
      const zeroX = xScale(0);
      const rowH = plotH / items.length;

      let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      [-0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((t) => {
        const x = xScale(t);
        svg += `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top + plotH}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
        svg += `<text x="${x}" y="${pad.top + plotH + 18}" text-anchor="middle" class="svg-axis-label">${Math.round(t * 100)} pp</text>`;
      });

      items.forEach((it, idx) => {
        const cy = pad.top + idx * rowH + rowH / 2;
        const barH = 26;
        const x1 = it.pp >= 0 ? zeroX : xScale(it.pp);
        const w = Math.abs(xScale(it.pp) - zeroX);

        const tipHtml = escapeHtml(`
          <div class="tt-title">${it.label}</div>
          <div class="tt-row"><span>Percentage Points</span><strong>${fmtPp(it.pp)}</strong></div>
          <div class="tt-row"><span>RMB Change</span><strong>${fmtBn(it.val, 2, true)}</strong></div>
          <div class="tt-row"><span>Share of Net Growth</span><strong>${fmtPct(it.share, 1)}</strong></div>
        `);

        svg += `<text x="${pad.left + 94}" y="${cy + 4}" text-anchor="end" class="svg-axis-label" style="font-weight:${idx === 3 ? '700' : '500'};fill:${COLORS.ink}">${it.label}</text>`;
        svg += `<rect x="${x1}" y="${cy - barH / 2}" width="${w}" height="${barH}" rx="2" fill="${it.color}" class="svg-interactive" data-tip="${tipHtml}" />`;
        const lblX = it.pp >= 0 ? x1 + w + 7 : x1 - 7;
        const anchor = it.pp >= 0 ? 'start' : 'end';
        svg += `<text x="${lblX}" y="${cy + 4}" text-anchor="${anchor}" class="svg-value-label">${fmtPp(it.pp)}</text>`;
      });

      svg += `</svg>`;
      container.innerHTML = svg;
    }

    bindTooltips(container);
  }

  /* ------------------------------------------------------------------------
     MODULE 02: Turning Point (H1 Channels + Separate Q3 Ranges + Stores)
     ------------------------------------------------------------------------ */

  function renderModule02() {
    // Panel A: H1 2026 YoY by Region & Channel
    const regions = [
      {
        name: 'PRC (incl. HK/MO/TW)',
        total: getFact('04_Raw_Geography', 'F13').value,
        offline: getFact('04_Raw_Geography', 'F21').value,
        online: getFact('04_Raw_Geography', 'F22').value
      },
      {
        name: 'Asia-Pacific',
        total: getFact('04_Raw_Geography', 'F14').value,
        offline: getFact('04_Raw_Geography', 'F23').value,
        online: getFact('04_Raw_Geography', 'F24').value
      },
      {
        name: 'Americas',
        total: getFact('04_Raw_Geography', 'F15').value,
        offline: getFact('04_Raw_Geography', 'F25').value,
        online: getFact('04_Raw_Geography', 'F26').value
      },
      {
        name: 'Europe & Other',
        total: getFact('04_Raw_Geography', 'F16').value,
        offline: getFact('04_Raw_Geography', 'F27').value,
        online: getFact('04_Raw_Geography', 'F28').value
      }
    ];

    const h1El = document.getElementById('chart-02-h1');
    const W1 = 580;
    const H1 = 300;
    const p1 = { top: 14, right: 48, bottom: 32, left: 136 };
    const pw1 = W1 - p1.left - p1.right;
    const ph1 = H1 - p1.top - p1.bottom;
    const min1 = -0.84;
    const max1 = 0.78;
    const x1 = (v) => p1.left + ((v - min1) / (max1 - min1)) * pw1;
    const zero1 = x1(0);
    const groupH = ph1 / regions.length;

    let svg1 = `<svg viewBox="0 0 ${W1} ${H1}" aria-hidden="true">`;
    [-0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].forEach((t) => {
      const gx = x1(t);
      svg1 += `<line x1="${gx}" y1="${p1.top}" x2="${gx}" y2="${p1.top + ph1}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg1 += `<text x="${gx}" y="${p1.top + ph1 + 18}" text-anchor="middle" class="svg-axis-label">${t > 0 ? '+' : ''}${Math.round(t * 100)}%</text>`;
    });

    regions.forEach((r, i) => {
      const gy = p1.top + i * groupH;
      if (i > 0) {
        svg1 += `<line x1="${p1.left}" y1="${gy}" x2="${W1 - p1.right}" y2="${gy}" stroke="${COLORS.hairline}" stroke-dasharray="2 3" />`;
      }
      svg1 += `<text x="${p1.left - 10}" y="${gy + groupH / 2 + 4}" text-anchor="end" class="svg-axis-label" style="fill:${COLORS.ink};font-weight:600">${r.name}</text>`;

      const series = [
        { k: 'Offline YoY', v: r.offline, c: COLORS.pine, offset: 11 },
        { k: 'Online YoY', v: r.online, c: COLORS.claret, offset: 27 },
        { k: 'Regional Total YoY', v: r.total, c: COLORS.slate, offset: 43 }
      ];

      series.forEach((s) => {
        const bx = s.v >= 0 ? zero1 : x1(s.v);
        const bw = Math.max(2, Math.abs(x1(s.v) - zero1));
        const by = gy + s.offset;
        const tip = escapeHtml(`
          <div class="tt-title">${r.name} &middot; ${s.k}</div>
          <div class="tt-row"><span>H1 2026 YoY</span><strong>${fmtPct(s.v, 1, true)}</strong></div>
          <div class="tt-muted">SRC-07 pp. 25, 27–29</div>
        `);
        svg1 += `<rect x="${bx}" y="${by}" width="${bw}" height="12" rx="1.5" fill="${s.c}" class="svg-interactive" data-tip="${tip}" />`;
        const lx = s.v >= 0 ? bx + bw + 5 : bx - 5;
        const anc = s.v >= 0 ? 'start' : 'end';
        svg1 += `<text x="${lx}" y="${by + 9.5}" text-anchor="${anc}" class="svg-axis-label" style="font-size:10px;fill:${COLORS.secondary}">${fmtPct(s.v, 1, true)}</text>`;
      });
    });

    svg1 += `</svg>`;
    h1El.innerHTML = svg1;
    bindTooltips(h1El);

    // Panel B: Separate Unaudited Q3 2026 Ranges (NO MIDPOINT)
    const q3Rows = [
      { label: 'Group Total', fact: getFact('04_Raw_Geography', 'G17'), bold: true },
      { label: 'PRC Total', fact: getFact('04_Raw_Geography', 'G13') },
      { label: 'PRC Offline', fact: getFact('04_Raw_Geography', 'G21') },
      { label: 'PRC Online', fact: getFact('04_Raw_Geography', 'G22') },
      { label: 'Asia-Pacific', fact: getFact('04_Raw_Geography', 'G14') },
      { label: 'Americas', fact: getFact('04_Raw_Geography', 'G15') },
      { label: 'Europe & Other', fact: getFact('04_Raw_Geography', 'G16') }
    ];

    const q3El = document.getElementById('chart-02-q3');
    const W2 = 450;
    const H2 = 300;
    const p2 = { top: 14, right: 94, bottom: 32, left: 106 };
    const pw2 = W2 - p2.left - p2.right;
    const ph2 = H2 - p2.top - p2.bottom;
    const min2 = -0.82;
    const max2 = 0.02;
    const x2 = (v) => p2.left + ((v - min2) / (max2 - min2)) * pw2;
    const rowH2 = ph2 / q3Rows.length;

    let svg2 = `<svg viewBox="0 0 ${W2} ${H2}" aria-hidden="true">`;
    [-0.8, -0.6, -0.4, -0.2, 0].forEach((t) => {
      const gx = x2(t);
      svg2 += `<line x1="${gx}" y1="${p2.top}" x2="${gx}" y2="${p2.top + ph2}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg2 += `<text x="${gx}" y="${p2.top + ph2 + 18}" text-anchor="middle" class="svg-axis-label">${Math.round(t * 100)}%</text>`;
    });

    q3Rows.forEach((row, i) => {
      const cy = p2.top + i * rowH2 + rowH2 / 2;
      const xLo = x2(row.fact.low);
      const xHi = x2(row.fact.high);
      const tip = escapeHtml(`
        <div class="tt-title">Q3 2026 Unaudited &middot; ${row.label}</div>
        <div class="tt-row"><span>Disclosed Range</span><strong>${fmtRange(row.fact.low, row.fact.high)}</strong></div>
        <div class="tt-muted">SRC-08 p. 1 &middot; No midpoint imputed</div>
      `);

      svg2 += `<text x="${p2.left - 10}" y="${cy + 4}" text-anchor="end" class="svg-axis-label" style="fill:${COLORS.ink};font-weight:${row.bold ? '700' : '500'}">${row.label}</text>`;
      svg2 += `<line x1="${xLo}" y1="${cy}" x2="${x2(0)}" y2="${cy}" stroke="${COLORS.hairline}" stroke-width="1" />`;
      svg2 += `<g class="svg-interactive" data-tip="${tip}">
        <rect x="${xLo}" y="${cy - 5}" width="${Math.max(4, xHi - xLo)}" height="10" rx="2" fill="${row.bold ? COLORS.ink : COLORS.claret}" />
        <line x1="${xLo}" y1="${cy - 8}" x2="${xLo}" y2="${cy + 8}" stroke="${row.bold ? COLORS.ink : COLORS.claret}" stroke-width="2" />
        <line x1="${xHi}" y1="${cy - 8}" x2="${xHi}" y2="${cy + 8}" stroke="${row.bold ? COLORS.ink : COLORS.claret}" stroke-width="2" />
      </g>`;
      svg2 += `<text x="${xHi + 7}" y="${cy + 4}" text-anchor="start" class="svg-axis-label" style="font-size:10px;fill:${COLORS.secondary}">${fmtRange(row.fact.low, row.fact.high)}</text>`;
    });

    svg2 += `</svg>`;
    q3El.innerHTML = svg2;
    bindTooltips(q3El);

    // Store Footprint Strip & Chart
    const g25 = getFact('04_Raw_Geography', 'D34').value;
    const g26 = getFact('04_Raw_Geography', 'E34').value;
    const prc25 = getFact('04_Raw_Geography', 'D30').value;
    const prc26 = getFact('04_Raw_Geography', 'E30').value;
    const ov25 = g25 - prc25;
    const ov26 = g26 - prc26;
    const am25 = getFact('04_Raw_Geography', 'D32').value;
    const am26 = getFact('04_Raw_Geography', 'E32').value;
    const prcYoY = getFact('04_Raw_Geography', 'F13').value;
    const amYoY = getFact('04_Raw_Geography', 'F15').value;

    document.getElementById('store-strip-02').innerHTML = [
      { label: 'Global Stores (H1 25\u219226)', val: `${g25} \u2192 ${g26}`, sub: `+${g26 - g25} stores YoY` },
      { label: 'Overseas Stores (H1 25\u219226)', val: `${ov25} \u2192 ${ov26}`, sub: `+${ov26 - ov25} stores (${fmtPct((ov26 - ov25) / ov25, 1, true)})` },
      { label: 'Americas Stores (H1 25\u219226)', val: `${am25} \u2192 ${am26}`, sub: `+${am26 - am25} stores; sales ${fmtPct(amYoY, 1, true)}` },
      { label: 'PRC Stores (H1 25\u219226)', val: `${prc25} \u2192 ${prc26}`, sub: `+${prc26 - prc25} stores; sales ${fmtPct(prcYoY, 1, true)}` }
    ]
      .map(
        (s) => `
      <div class="mini-stat">
        <span class="mini-stat-label">${s.label}</span>
        <span class="mini-stat-val">${s.val}</span>
        <span class="mini-stat-sub">${s.sub}</span>
      </div>`
      )
      .join('');

    renderModule02Stores();
  }

  function renderModule02Stores() {
    const periods = ['FY2024', 'FY2025', '2025-H1', '2026-H1'];
    const metrics = [
      { key: 'prc_stores', label: 'PRC', color: COLORS.slate },
      { key: 'asia_pacific_stores', label: 'Asia-Pacific', color: COLORS.pine },
      { key: 'americas_stores', label: 'Americas', color: COLORS.claret },
      { key: 'europe_other_stores', label: 'Europe & Other', color: COLORS.ochre }
    ];

    const el = document.getElementById('chart-02-stores');
    const W = 760;
    const H = 260;
    const p = { top: 24, right: 24, bottom: 42, left: 48 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const maxY = 750;
    const yScale = (v) => p.top + ph - (v / maxY) * ph;
    const step = pw / periods.length;
    const barW = 68;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 200, 400, 600].forEach((t) => {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${t}</text>`;
    });

    // Divider between FY and H1
    const divX = p.left + step * 2;
    svg += `<line x1="${divX}" y1="${p.top}" x2="${divX}" y2="${p.top + ph}" stroke="${COLORS.faint}" stroke-dasharray="4 4" />`;

    periods.forEach((per, idx) => {
      const cx = p.left + idx * step + step / 2;
      let cum = 0;
      metrics.forEach((m) => {
        const f = getFactByPeriod('04_Raw_Geography', m.key, per);
        const val = f ? f.value : 0;
        const yTop = yScale(cum + val);
        const yBot = yScale(cum);
        const tip = escapeHtml(`
          <div class="tt-title">${per} &middot; ${m.label}</div>
          <div class="tt-row"><span>Store Count</span><strong>${val}</strong></div>
        `);
        svg += `<rect x="${cx - barW / 2}" y="${yTop}" width="${barW}" height="${Math.max(1, yBot - yTop)}" fill="${m.color}" class="svg-interactive" data-tip="${tip}" />`;
        cum += val;
      });
      svg += `<text x="${cx}" y="${yScale(cum) - 7}" text-anchor="middle" class="svg-value-label">${cum}</text>`;
      svg += `<text x="${cx}" y="${p.top + ph + 18}" text-anchor="middle" class="svg-axis-label">${per}</text>`;
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        ${metrics.map((m) => `<span class="legend-item"><i class="swatch" style="background:${m.color}"></i> ${m.label}</span>`).join('')}
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  /* ------------------------------------------------------------------------
     MODULE 03: IP Portfolio & Lifecycle Explorer
     ------------------------------------------------------------------------ */

  let m03HitKey = 'hit';
  let m03SelectedIp = 'the_monsters';

  function renderModule03() {
    const cr1_25 = getFact('05_IP_Analysis', 'G15').value;
    const cr1_26 = getFact('05_IP_Analysis', 'H15').value;
    const cr3_25 = getFact('05_IP_Analysis', 'G16').value;
    const cr3_26 = getFact('05_IP_Analysis', 'H16').value;
    const exMon = getFact('05_IP_Analysis', 'H32').value;
    const exTw = getFact('05_IP_Analysis', 'H33').value;
    const exBoth = getFact('05_IP_Analysis', 'H34').value;

    const mon25Share = DATA.lifecycle.find((r) => r.period === '2025-H1' && r.ip === 'the_monsters').share;
    const tw25Share = DATA.lifecycle.find((r) => r.period === '2025-H1' && r.ip === 'twinkle_twinkle').share;
    const mon26Share = DATA.lifecycle.find((r) => r.period === '2026-H1' && r.ip === 'the_monsters').share;
    const tw26Share = DATA.lifecycle.find((r) => r.period === '2026-H1' && r.ip === 'twinkle_twinkle').share;

    const cr3Delta = cr3_26 - cr3_25;

    document.getElementById('metrics-03').innerHTML = [
      { label: 'Top-1 Share (CR1 \u00B7 H1 25 vs H1 26)', val: `${fmtPct(cr1_25)} \u2192 ${fmtPct(cr1_26)}`, cls: '', sub: `THE MONSTERS (${fmtPp(cr1_26 - cr1_25)})` },
      { label: 'Top-3 Share (CR3 \u00B7 H1 25 vs H1 26)', val: `${fmtPct(cr3_25)} \u2192 ${fmtPct(cr3_26)}`, cls: '', sub: `Change: ${fmtPp(cr3Delta)} YoY` },
      { label: 'Focal Pair (H1 25 vs H1 26)', val: `${fmtPct(mon25Share + tw25Share)} \u2192 ${fmtPct(mon26Share + tw26Share)}`, cls: 'neg', sub: 'THE MONSTERS + Twinkle Twinkle' },
      { label: 'Ex-Twinkle YoY (H1 2026)', val: fmtPct(exTw, 2, true), cls: 'pos', sub: `Ex-Monsters: ${fmtPct(exMon, 2, true)}` },
      { label: 'Ex-Both Focal IPs YoY (H1 2026)', val: fmtPct(exBoth, 2, true), cls: 'pos', sub: 'Six of eight comparable IPs grew' }
    ]
      .map(
        (m) => `
      <div class="mini-stat">
        <span class="mini-stat-label">${m.label}</span>
        <span class="mini-stat-val ${m.cls}">${m.val}</span>
        <span class="mini-stat-sub">${m.sub}</span>
      </div>`
      )
      .join('');

    renderModule03H1();

    // Populate IP dropdown for FY view
    const fyIps = ['the_monsters', 'molly', 'skullpanda', 'dimoo', 'crybaby', 'hirono', 'twinkle_twinkle', 'hacipupu', 'zsiga', 'sweet_bean', 'pucky'];
    const selectEl = document.getElementById('m03-ip-select');
    selectEl.innerHTML = fyIps
      .map((slug) => `<option value="${slug}" ${slug === m03SelectedIp ? 'selected' : ''}>${ipLabel(slug)}</option>`)
      .join('');

    renderModule03FY();
  }

  function renderModule03H1() {
    const h125Map = new Map(DATA.lifecycle.filter((r) => r.period === '2025-H1').map((r) => [r.ip, r]));
    const h126Map = new Map(DATA.lifecycle.filter((r) => r.period === '2026-H1').map((r) => [r.ip, r]));

    const ips = ['the_monsters', 'twinkle_twinkle', 'crybaby', 'dimoo', 'skullpanda', 'hirono', 'molly', 'zsiga', 'hacipupu'];

    const el = document.getElementById('chart-03-h1');
    const W = 820;
    const H = 370;
    const p = { top: 24, right: 135, bottom: 34, left: 132 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const maxShare = 0.38;
    const xScale = (v) => p.left + (v / maxShare) * pw;
    const rowH = ph / ips.length;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.1, 0.2, 0.3].forEach((t) => {
      const gx = xScale(t);
      svg += `<line x1="${gx}" y1="${p.top}" x2="${gx}" y2="${p.top + ph}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${gx}" y="${p.top + ph + 18}" text-anchor="middle" class="svg-axis-label">${Math.round(t * 100)}%</text>`;
    });

    // 10% Hit convention line
    const hitX = xScale(0.1);
    svg += `<line x1="${hitX}" y1="${p.top - 6}" x2="${hitX}" y2="${p.top + ph}" stroke="${COLORS.ochre}" stroke-dasharray="4 3" stroke-width="1.2" />`;
    svg += `<text x="${hitX}" y="${p.top - 10}" text-anchor="middle" class="svg-axis-label" style="fill:${COLORS.ochre};font-weight:600">10% hit convention</text>`;

    ips.forEach((slug, i) => {
      const r25 = h125Map.get(slug);
      const r26 = h126Map.get(slug);
      const y = p.top + i * rowH;

      const rankTag = r26 && r26.rank ? `#${r26.rank}` : '—';
      svg += `<text x="${p.left - 12}" y="${y + rowH / 2 + 4}" text-anchor="end" class="svg-axis-label" style="fill:${COLORS.ink};font-weight:600">${rankTag} ${ipLabel(slug)}</text>`;

      // H1 2025 bar (muted sand)
      if (r25 && r25.share !== null) {
        const w25 = xScale(r25.share) - p.left;
        const tip25 = escapeHtml(`
          <div class="tt-title">${ipLabel(slug)} &middot; H1 2025</div>
          <div class="tt-row"><span>Revenue</span><strong>${fmtBn(r25.revenue)}</strong></div>
          <div class="tt-row"><span>Group Share</span><strong>${fmtPct(r25.share)}</strong></div>
          <div class="tt-row"><span>Rank</span><strong>#${r25.rank}</strong></div>
        `);
        svg += `<rect x="${p.left}" y="${y + 7}" width="${w25}" height="10" rx="1.5" fill="${COLORS.sand}" class="svg-interactive" data-tip="${tip25}" />`;
      }

      // H1 2026 bar (focal claret/pine/slate)
      if (r26 && r26.share !== null) {
        const w26 = xScale(r26.share) - p.left;
        const barColor = slug === 'twinkle_twinkle' ? COLORS.pine : slug === 'the_monsters' ? COLORS.claret : COLORS.slate;
        const tip26 = escapeHtml(`
          <div class="tt-title">${ipLabel(slug)} &middot; H1 2026</div>
          <div class="tt-row"><span>Revenue</span><strong>${fmtBn(r26.revenue)}</strong></div>
          <div class="tt-row"><span>Group Share</span><strong>${fmtPct(r26.share)}</strong></div>
          <div class="tt-row"><span>YoY Growth</span><strong>${fmtPct(r26.yoy, 1, true)}</strong></div>
          <div class="tt-row"><span>Rank Shift</span><strong>#${r25.rank} \u2192 #${r26.rank}</strong></div>
        `);
        svg += `<rect x="${p.left}" y="${y + 19}" width="${w26}" height="12" rx="1.5" fill="${barColor}" class="svg-interactive" data-tip="${tip26}" />`;

        const yoyText = fmtPct(r26.yoy, 1, true);
        const yoyColor = r26.yoy >= 0 ? COLORS.pine : COLORS.claret;
        svg += `<text x="${p.left + w26 + 7}" y="${y + 28.5}" class="svg-axis-label" style="fill:${COLORS.ink};font-weight:600">${fmtPct(r26.share, 1)}</text>`;
        svg += `<text x="${W - p.right + 16}" y="${y + 26}" class="svg-axis-label" style="fill:${yoyColor};font-weight:600">YoY ${yoyText}</text>`;
      } else {
        svg += `<text x="${p.left + 8}" y="${y + 28}" class="svg-axis-label" style="fill:${COLORS.faint};font-style:italic">Not separately disclosed in H1 2026</text>`;
      }
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        <span class="legend-item"><i class="swatch" style="background:${COLORS.sand}"></i> H1 2025 Share</span>
        <span class="legend-item"><i class="swatch swatch-claret"></i> H1 2026 THE MONSTERS</span>
        <span class="legend-item"><i class="swatch swatch-pine"></i> H1 2026 Twinkle Twinkle</span>
        <span class="legend-item"><i class="swatch swatch-slate"></i> H1 2026 Other Disclosed IPs</span>
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  function renderModule03FY() {
    const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025'];
    const ips = ['the_monsters', 'molly', 'skullpanda', 'dimoo', 'crybaby', 'hirono', 'twinkle_twinkle', 'hacipupu', 'zsiga', 'sweet_bean', 'pucky'];
    const thresholdMap = { hit_08: 0.08, hit: 0.10, hit_12: 0.12 };
    const thresholdVal = thresholdMap[m03HitKey];

    const el = document.getElementById('chart-03-fy');
    const W = 860;
    const H = 300;
    const p = { top: 22, right: 175, bottom: 34, left: 52 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const maxY = 0.42;
    const xScale = (idx) => p.left + (idx / (periods.length - 1)) * pw;
    const yScale = (v) => p.top + ph - (v / maxY) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.1, 0.2, 0.3, 0.4].forEach((t) => {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${Math.round(t * 100)}%</text>`;
    });

    periods.forEach((per, idx) => {
      svg += `<text x="${xScale(idx)}" y="${p.top + ph + 20}" text-anchor="middle" class="svg-axis-label">${per}</text>`;
    });

    // Hit threshold line (label placed cleanly on left to avoid colliding with right-hand IP labels)
    const ty = yScale(thresholdVal);
    svg += `<line x1="${p.left}" y1="${ty}" x2="${W - p.right}" y2="${ty}" stroke="${COLORS.ochre}" stroke-dasharray="5 4" stroke-width="1.3" />`;
    svg += `<text x="${p.left + 6}" y="${ty - 6}" text-anchor="start" class="svg-axis-label" style="fill:${COLORS.ochre};font-weight:600">${Math.round(thresholdVal * 100)}% Hit Threshold</text>`;

    // Draw non-selected IPs first, selected IP last on top
    const orderedIps = [...ips.filter((s) => s !== m03SelectedIp), m03SelectedIp];
    orderedIps.forEach((slug) => {
      const isSelected = slug === m03SelectedIp;
      const pts = periods.map((per, idx) => {
        const row = DATA.lifecycle.find((r) => r.period === per && r.ip === slug);
        return { per, idx, row };
      });

      // Build discontinuous path segments (gaps remain gaps, never zero)
      let d = '';
      let penDown = false;
      pts.forEach((pt) => {
        if (pt.row && pt.row.share !== null) {
          const cx = xScale(pt.idx);
          const cy = yScale(pt.row.share);
          d += `${penDown ? 'L' : 'M'}${cx.toFixed(1)},${cy.toFixed(1)} `;
          penDown = true;
        } else {
          penDown = false;
        }
      });

      const stroke = isSelected ? (IP_PALETTE[slug] || COLORS.claret) : COLORS.faint;
      const strokeW = isSelected ? 2.8 : 1.25;
      const opacity = isSelected ? 1 : 0.36;

      if (d) {
        svg += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-opacity="${opacity}" />`;
      }

      pts.forEach((pt) => {
        if (pt.row && pt.row.share !== null) {
          const cx = xScale(pt.idx);
          const cy = yScale(pt.row.share);
          const tip = escapeHtml(`
            <div class="tt-title">${ipLabel(slug)} &middot; ${pt.per}</div>
            <div class="tt-row"><span>Revenue</span><strong>${fmtBn(pt.row.revenue)}</strong></div>
            <div class="tt-row"><span>Group Share</span><strong>${fmtPct(pt.row.share)}</strong></div>
            <div class="tt-row"><span>Rank</span><strong>#${pt.row.rank}</strong></div>
            <div class="tt-row"><span>Revenue vs. Prior Disclosed Peak</span><strong>${pt.row.retention !== null ? fmtPct(pt.row.retention, 1) : '—'}</strong></div>
            <div class="tt-row"><span>Stage</span><strong>${pt.row.stage}</strong></div>
          `);
          svg += `<circle cx="${cx}" cy="${cy}" r="${isSelected ? 4.5 : 3}" fill="${stroke}" fill-opacity="${isSelected ? 1 : 0.5}" stroke="${COLORS.white}" stroke-width="${isSelected ? 1.5 : 0.8}" class="svg-interactive" data-tip="${tip}" />`;
        }
      });

      // End label for selected IP
      if (isSelected) {
        const lastValid = [...pts].reverse().find((pt) => pt.row && pt.row.share !== null);
        if (lastValid) {
          svg += `<text x="${xScale(lastValid.idx) + 9}" y="${yScale(lastValid.row.share) + 4}" class="svg-value-label" style="fill:${stroke}">${ipLabel(slug)} (${fmtPct(lastValid.row.share, 1)})</text>`;
        }
      }
    });

    svg += `</svg>`;
    el.innerHTML = svg;
    bindTooltips(el);

    // Lifecycle summary table
    const tableEl = document.getElementById('table-03-fy');
    const rowsHtml = ips
      .map((slug) => {
        const cells = periods.map((per) => DATA.lifecycle.find((r) => r.period === per && r.ip === slug));
        const r25 = cells[4];
        const disclosedCount = cells.filter((c) => c && c.share !== null).length;
        const hitCount = cells.filter((c) => c && (c[m03HitKey] === 1 || c[m03HitKey] === true)).length;
        const stage = r25 ? r25.stage : 'undisclosed';
        const stageCls = stage === 'growth' ? 'stage-growth' : stage === 'decline' ? 'stage-decline' : stage === 'stable' ? 'stage-stable' : 'stage-muted';
        return `
          <tr class="${slug === m03SelectedIp ? 'is-highlighted' : ''}" data-select-ip="${slug}" style="cursor:pointer">
            <td><strong>${ipLabel(slug)}</strong></td>
            ${cells.map((c) => `<td class="num">${c && c.share !== null ? fmtPct(c.share, 1) : '<span class="muted-dash">&mdash;</span>'}</td>`).join('')}
            <td class="num">${r25 && r25.retention !== null ? fmtPct(r25.retention, 0) : '<span class="muted-dash">&mdash;</span>'}</td>
            <td class="num">${disclosedCount > 0 ? `${hitCount} / ${disclosedCount}` : '<span class="muted-dash">&mdash;</span>'}</td>
            <td><span class="stage-tag ${stageCls}">${stage.replace('_', ' ')}</span></td>
          </tr>
        `;
      })
      .join('');

    tableEl.innerHTML = `
      <table class="editorial-table">
        <thead>
          <tr>
            <th>Disclosed IP</th>
            <th class="num">FY2021</th>
            <th class="num">FY2022</th>
            <th class="num">FY2023</th>
            <th class="num">FY2024</th>
            <th class="num">FY2025</th>
            <th class="num">FY25 vs. Prior Peak</th>
            <th class="num">Hit Years (&ge;${Math.round(thresholdVal * 100)}%)</th>
            <th>FY25 Stage (&plusmn;20% YoY)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    tableEl.querySelectorAll('tr[data-select-ip]').forEach((tr) => {
      tr.addEventListener('click', () => {
        m03SelectedIp = tr.getAttribute('data-select-ip');
        document.getElementById('m03-ip-select').value = m03SelectedIp;
        renderModule03FY();
      });
    });
  }

  /* ------------------------------------------------------------------------
     MODULE 04: Earnings Quality, Cash Bridge & Working Capital
     ------------------------------------------------------------------------ */

  function renderModule04() {
    const gm25 = getFact('06_Financial_Quality', 'G6').value;
    const gm26 = getFact('06_Financial_Quality', 'H6').value;
    const om25 = getFact('06_Financial_Quality', 'G9').value;
    const om26 = getFact('06_Financial_Quality', 'H9').value;
    const cc25 = getFact('06_Financial_Quality', 'G14').value;
    const cc26 = getFact('06_Financial_Quality', 'H14').value;
    const fcfm25 = getFact('06_Financial_Quality', 'G17').value;
    const fcfm26 = getFact('06_Financial_Quality', 'H17').value;
    const inv25 = getFact('06_Financial_Quality', 'G22').value;
    const inv26 = getFact('06_Financial_Quality', 'H22').value;
    const lease25 = getFact('06_Financial_Quality', 'G20').value;
    const lease26 = getFact('06_Financial_Quality', 'H20').value;

    const fcf25 = getFact('06_Financial_Quality', 'G16').value;
    const fcf26 = getFact('06_Financial_Quality', 'H16').value;

    document.getElementById('metrics-04').innerHTML = [
      { label: 'Gross Margin', val: `${fmtPct(gm25, 1)} \u2192 ${fmtPct(gm26, 1)}`, cls: '', sub: 'H1 2025 vs H1 2026' },
      { label: 'Operating Margin', val: `${fmtPct(om25, 1)} \u2192 ${fmtPct(om26, 1)}`, cls: om26 >= om25 ? 'pos' : 'neg', sub: `${fmtPp(om26 - om25)} YoY` },
      { label: 'Cash Conversion', val: `${fmtPct(cc25, 1)} \u2192 ${fmtPct(cc26, 1)}`, cls: cc26 >= cc25 ? 'pos' : 'neg', sub: 'OCF / Consolidated Profit' },
      { label: 'FCF Margin', val: `${fmtPct(fcfm25, 1)} \u2192 ${fmtPct(fcfm26, 1)}`, cls: fcfm26 >= fcfm25 ? 'pos' : 'neg', sub: `FCF ${fmtBn(fcf25)} \u2192 ${fmtBn(fcf26)}` },
      { label: 'Inventory Days', val: `${inv25} \u2192 ${inv26}`, cls: inv26 <= inv25 ? 'pos' : 'neg', sub: 'Stock build began pre-Jan' },
      { label: 'Lease Liabilities', val: `${fmtBn(lease25)} \u2192 ${fmtBn(lease26)}`, cls: lease26 <= lease25 ? 'pos' : 'neg', sub: 'Store network commitments' }
    ]
      .map(
        (m) => `
      <div class="mini-stat">
        <span class="mini-stat-label">${m.label}</span>
        <span class="mini-stat-val ${m.cls}">${m.val}</span>
        <span class="mini-stat-sub">${m.sub}</span>
      </div>`
      )
      .join('');

    renderModule04Bridge();
    renderModule04Margins();
    renderModule04Working();
  }

  function renderModule04Bridge() {
    const items = [
      { label: 'Cash Generated\nfrom Operations', v25: getFact('02_Raw_Financials', 'G48').value, v26: getFact('02_Raw_Financials', 'H48').value },
      { label: 'Interest\nReceived', v25: getFact('02_Raw_Financials', 'G49').value, v26: getFact('02_Raw_Financials', 'H49').value },
      { label: 'Cash Taxes\nPaid', v25: getFact('02_Raw_Financials', 'G50').value, v26: getFact('02_Raw_Financials', 'H50').value },
      { label: 'Operating\nCash Flow', v25: getFact('02_Raw_Financials', 'G40').value, v26: getFact('02_Raw_Financials', 'H40').value },
      { label: 'Free Cash Flow\n(pre-lease)', v25: getFact('06_Financial_Quality', 'G16').value, v26: getFact('06_Financial_Quality', 'H16').value }
    ];

    const el = document.getElementById('chart-04-bridge');
    const W = 820;
    const H = 320;
    const p = { top: 26, right: 24, bottom: 54, left: 60 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const minY = -4;
    const maxY = 8;
    const yScale = (v) => p.top + ph - ((v - minY) / (maxY - minY)) * ph;
    const zeroY = yScale(0);
    const step = pw / items.length;
    const barW = 34;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [-4, -2, 0, 2, 4, 6, 8].forEach((t) => {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${t < 0 ? '\u2212' : ''}${Math.abs(t)}bn</text>`;
    });

    items.forEach((it, i) => {
      const cx = p.left + i * step + step / 2;
      const b25 = it.v25 / 1e6;
      const b26 = it.v26 / 1e6;
      const y25Top = b25 >= 0 ? yScale(b25) : zeroY;
      const h25 = Math.max(2, Math.abs(yScale(b25) - zeroY));
      const y26Top = b26 >= 0 ? yScale(b26) : zeroY;
      const h26 = Math.max(2, Math.abs(yScale(b26) - zeroY));

      const tip = escapeHtml(`
        <div class="tt-title">${it.label.replace('\n', ' ')}</div>
        <div class="tt-row"><span>H1 2025</span><strong>${fmtBn(it.v25)}</strong></div>
        <div class="tt-row"><span>H1 2026</span><strong>${fmtBn(it.v26)}</strong></div>
        <div class="tt-row"><span>YoY Delta</span><strong>${fmtBn(it.v26 - it.v25, 2, true)}</strong></div>
        <div class="tt-muted">SRC-10 p. 70 &middot; SRC-07 pp. 2, 4–5</div>
      `);

      svg += `<g class="svg-interactive" data-tip="${tip}">
        <rect x="${cx - barW - 3}" y="${y25Top}" width="${barW}" height="${h25}" rx="2" fill="${COLORS.slateLight}" />
        <rect x="${cx + 3}" y="${y26Top}" width="${barW}" height="${h26}" rx="2" fill="${b26 < 0 ? COLORS.claret : COLORS.pine}" />
      </g>`;

      svg += `<text x="${cx - barW / 2 - 3}" y="${b25 >= 0 ? y25Top - 5 : y25Top + h25 + 12}" text-anchor="middle" class="svg-axis-label" style="font-size:10px">${b25 < 0 ? '\u2212' : ''}${Math.abs(b25).toFixed(2)}</text>`;
      svg += `<text x="${cx + barW / 2 + 3}" y="${b26 >= 0 ? y26Top - 5 : y26Top + h26 + 12}" text-anchor="middle" class="svg-value-label" style="font-size:10px">${b26 < 0 ? '\u2212' : ''}${Math.abs(b26).toFixed(2)}</text>`;

      it.label.split('\n').forEach((ln, li) => {
        svg += `<text x="${cx}" y="${p.top + ph + 18 + li * 13}" text-anchor="middle" class="svg-axis-label">${ln}</text>`;
      });
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        <span class="legend-item"><i class="swatch" style="background:${COLORS.slateLight}"></i> H1 2025 (RMB bn)</span>
        <span class="legend-item"><i class="swatch swatch-pine"></i> H1 2026 Inflow / Balance (RMB bn)</span>
        <span class="legend-item"><i class="swatch swatch-claret"></i> H1 2026 Tax Outflow (RMB bn)</span>
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  function renderModule04Margins() {
    const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025', '2025-H1', '2026-H1'];
    const series = [
      { key: 'gross_margin', label: 'Gross Margin', color: COLORS.slate },
      { key: 'operating_margin', label: 'Operating Margin', color: COLORS.pine },
      { key: 'fcf_margin', label: 'FCF Margin', color: COLORS.claret }
    ];

    const el = document.getElementById('chart-04-margins');
    const W = 820;
    const H = 290;
    const p = { top: 24, right: 24, bottom: 38, left: 50 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const maxY = 0.80;
    const xScale = (idx) => p.left + (idx / (periods.length - 1)) * pw;
    const yScale = (v) => p.top + ph - (v / maxY) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.2, 0.4, 0.6, 0.8].forEach((t) => {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${Math.round(t * 100)}%</text>`;
    });

    // Separate FY and H1 cleanly
    const sepX = (xScale(4) + xScale(5)) / 2;
    svg += `<line x1="${sepX}" y1="${p.top}" x2="${sepX}" y2="${p.top + ph}" stroke="${COLORS.faint}" stroke-dasharray="4 4" />`;
    svg += `<text x="${sepX - 8}" y="${p.top + 10}" text-anchor="end" class="svg-axis-label">Annual (FY)</text>`;
    svg += `<text x="${sepX + 8}" y="${p.top + 10}" text-anchor="start" class="svg-axis-label">Interim (H1)</text>`;

    periods.forEach((per, idx) => {
      svg += `<text x="${xScale(idx)}" y="${p.top + ph + 20}" text-anchor="middle" class="svg-axis-label">${per}</text>`;
    });

    series.forEach((s) => {
      const vals = periods.map((per) => getFactByPeriod('06_Financial_Quality', s.key, per).value);
      // Annual path (0..4) and Interim path (5..6) kept separate
      const dAnnual = vals.slice(0, 5).map((v, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)},${yScale(v).toFixed(1)}`).join(' ');
      const dInterim = vals.slice(5).map((v, i) => `${i === 0 ? 'M' : 'L'}${xScale(i + 5).toFixed(1)},${yScale(v).toFixed(1)}`).join(' ');
      svg += `<path d="${dAnnual}" fill="none" stroke="${s.color}" stroke-width="2.4" />`;
      svg += `<path d="${dInterim}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-dasharray="5 3" />`;

      vals.forEach((v, idx) => {
        const cx = xScale(idx);
        const cy = yScale(v);
        const tip = escapeHtml(`
          <div class="tt-title">${s.label} &middot; ${periods[idx]}</div>
          <div class="tt-row"><span>Ratio</span><strong>${fmtPct(v)}</strong></div>
        `);
        svg += `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${s.color}" stroke="${COLORS.white}" stroke-width="1.5" class="svg-interactive" data-tip="${tip}" />`;
      });
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        ${series.map((s) => `<span class="legend-item"><i class="swatch" style="background:${s.color}"></i> ${s.label}</span>`).join('')}
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  function renderModule04Working() {
    const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025', '2025-H1', '2026-H1'];
    const invDays = periods.map((per) => getFactByPeriod('06_Financial_Quality', 'inventory_days', per).value);
    const leases = periods.map((per) => getFactByPeriod('06_Financial_Quality', 'lease_liabilities', per).value / 1e6);

    const el = document.getElementById('chart-04-working');
    const W = 820;
    const H = 290;
    const p = { top: 26, right: 56, bottom: 38, left: 52 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const step = pw / periods.length;
    const barW = 36;
    const yDays = (v) => p.top + ph - (v / 240) * ph;
    const yLease = (v) => p.top + ph - (v / 4.2) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 60, 120, 180, 240].forEach((t) => {
      const y = yDays(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${t}d</text>`;
    });

    [0, 1, 2, 3, 4].forEach((t) => {
      const y = yLease(t);
      svg += `<text x="${W - p.right + 8}" y="${y + 4}" text-anchor="start" class="svg-axis-label" style="fill:${COLORS.claret}">${t}bn</text>`;
    });

    const sepX = p.left + step * 5;
    svg += `<line x1="${sepX}" y1="${p.top}" x2="${sepX}" y2="${p.top + ph}" stroke="${COLORS.faint}" stroke-dasharray="4 4" />`;

    // Bars for Inventory Days
    periods.forEach((per, idx) => {
      const cx = p.left + idx * step + step / 2;
      const dVal = invDays[idx];
      const lVal = leases[idx];
      const yTop = yDays(dVal);
      const tip = escapeHtml(`
        <div class="tt-title">${per}</div>
        <div class="tt-row"><span>Inventory Days</span><strong>${dVal} days</strong></div>
        <div class="tt-row"><span>Lease Liabilities</span><strong>RMB ${lVal.toFixed(2)}bn</strong></div>
      `);
      svg += `<rect x="${cx - barW / 2}" y="${yTop}" width="${barW}" height="${p.top + ph - yTop}" rx="2" fill="${idx === 6 ? COLORS.ochre : COLORS.sand}" class="svg-interactive" data-tip="${tip}" />`;
      svg += `<text x="${cx}" y="${yTop + 16}" text-anchor="middle" class="svg-value-label" style="fill:${idx === 6 ? COLORS.white : COLORS.ink};font-size:10.5px">${dVal}d</text>`;
      svg += `<text x="${cx}" y="${p.top + ph + 20}" text-anchor="middle" class="svg-axis-label">${per}</text>`;
    });

    // Line for Lease Liabilities (FY and H1 separated)
    const cxAt = (idx) => p.left + idx * step + step / 2;
    const dAnn = leases.slice(0, 5).map((v, i) => `${i === 0 ? 'M' : 'L'}${cxAt(i).toFixed(1)},${yLease(v).toFixed(1)}`).join(' ');
    const dInt = leases.slice(5).map((v, i) => `${i === 0 ? 'M' : 'L'}${cxAt(i + 5).toFixed(1)},${yLease(v).toFixed(1)}`).join(' ');
    svg += `<path d="${dAnn}" fill="none" stroke="${COLORS.claret}" stroke-width="2.4" />`;
    svg += `<path d="${dInt}" fill="none" stroke="${COLORS.claret}" stroke-width="2.4" stroke-dasharray="5 3" />`;

    leases.forEach((v, idx) => {
      const tip = escapeHtml(`
        <div class="tt-title">${periods[idx]} &middot; Lease Liabilities</div>
        <div class="tt-row"><span>Balance</span><strong>RMB ${v.toFixed(2)}bn</strong></div>
      `);
      svg += `<circle cx="${cxAt(idx)}" cy="${yLease(v)}" r="4.5" fill="${COLORS.claret}" stroke="${COLORS.white}" stroke-width="1.5" class="svg-interactive" data-tip="${tip}" />`;
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        <span class="legend-item"><i class="swatch" style="background:${COLORS.ochre}"></i> Inventory Turnover Days (Left Axis)</span>
        <span class="legend-item"><i class="swatch swatch-claret"></i> Lease Liabilities, RMB bn (Right Axis)</span>
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  /* ------------------------------------------------------------------------
     MODULE 05: Interactive Stress Test & Break-Even Simulator
     ------------------------------------------------------------------------ */

  let simDeclinePct = 30; // percentage points, e.g. 30 => -30%
  let activeScenario = 'base';

  function getFy25Baselines() {
    return {
      monsters: getFact('08_Scenarios', 'B5').value, // 14,161,064
      twinkle: getFact('08_Scenarios', 'B6').value,  // 2,055,580
      rest: getFact('08_Scenarios', 'B7').value,     // 20,903,408
      revenue: getFact('08_Scenarios', 'B8').value,  // 37,120,052
      opMargin: getFact('08_Scenarios', 'B10').value,// 0.4550229...
      opProfit: getFact('08_Scenarios', 'B11').value,// 16,890,474
      otherBase: getFact('08_Scenarios', 'C16').value // 22,958,988
    };
  }

  function renderBreakevenSimulator() {
    const base = getFy25Baselines();
    const d = simDeclinePct / 100;
    const revLoss = -base.monsters * d;
    const reqGrowth = (base.monsters * d) / base.otherBase;
    const newShare = (base.monsters * (1 - d)) / base.revenue;
    const otherTarget = base.otherBase * (1 + reqGrowth);

    document.getElementById('sim-decline-display').textContent = `\u2212${simDeclinePct}%`;
    document.getElementById('sim-required-growth').textContent = fmtPct(reqGrowth, 2, true);
    document.getElementById('sim-rev-loss').textContent = fmtBn(revLoss, 2);
    document.getElementById('sim-new-share').textContent = fmtPct(newShare, 2);
    document.getElementById('sim-other-base').textContent = fmtBn(base.otherBase, 2);
    document.getElementById('sim-other-target').textContent = fmtBn(otherTarget, 2);
    document.getElementById('sim-fy25-rev').textContent = fmtBn(base.revenue, 2);
    document.getElementById('sim-fy25-monsters').textContent = fmtBn(base.monsters, 2);
    document.getElementById('sim-fy25-share').textContent = fmtPct(base.monsters / base.revenue, 2);

    // Populate Bear / Base / Bull preset summaries dynamically from 08_Scenarios
    const caseSummaryMap = [
      { id: 'case-meta-bear', revCell: 'C9', opCell: 'C12' },
      { id: 'case-meta-base', revCell: 'D9', opCell: 'D12' },
      { id: 'case-meta-bull', revCell: 'E9', opCell: 'E12' }
    ];
    caseSummaryMap.forEach(({ id, revCell, opCell }) => {
      const el = document.getElementById(id);
      if (el) {
        const rYoY = getFact('08_Scenarios', revCell).value;
        const oYoY = getFact('08_Scenarios', opCell).value;
        el.textContent = `Rev ${fmtPct(rYoY, 1, true)} \u00B7 OP ${fmtPct(oYoY, 1, true)}`;
      }
    });

    document.querySelectorAll('#sim-presets .preset-btn').forEach((btn) => {
      const val = Number(btn.getAttribute('data-decline'));
      btn.classList.toggle('active', val === simDeclinePct);
    });

    // Render Breakeven Hurdle SVG
    const benchmarks = [
      { dec: 10, req: getFact('08_Scenarios', 'D16').value },
      { dec: 20, req: getFact('08_Scenarios', 'D17').value },
      { dec: 30, req: getFact('08_Scenarios', 'D18').value },
      { dec: 40, req: getFact('08_Scenarios', 'D19').value },
      { dec: 50, req: getFact('08_Scenarios', 'D20').value }
    ];

    const el = document.getElementById('chart-05-breakeven');
    const W = 520;
    const H = 290;
    const p = { top: 24, right: 24, bottom: 44, left: 52 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const xScale = (dec) => p.left + ((dec - 5) / 55) * pw;
    const yScale = (req) => p.top + ph - (req / 0.40) * ph;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    [0, 0.1, 0.2, 0.3, 0.4].forEach((t) => {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">+${Math.round(t * 100)}%</text>`;
    });

    [10, 20, 30, 40, 50, 60].forEach((t) => {
      const x = xScale(t);
      svg += `<line x1="${x}" y1="${p.top}" x2="${x}" y2="${p.top + ph}" class="svg-gridline" />`;
      svg += `<text x="${x}" y="${p.top + ph + 18}" text-anchor="middle" class="svg-axis-label">\u2212${t}%</text>`;
    });

    svg += `<text x="${p.left + pw / 2}" y="${H - 6}" text-anchor="middle" class="svg-axis-label">Assumed Decline in THE MONSTERS Sales (FY2025 Base)</text>`;

    // Linear hurdle line from 5% to 60%
    const xStart = xScale(5);
    const yStart = yScale((base.monsters * 0.05) / base.otherBase);
    const xEnd = xScale(60);
    const yEnd = yScale((base.monsters * 0.60) / base.otherBase);
    svg += `<line x1="${xStart}" y1="${yStart}" x2="${xEnd}" y2="${yEnd}" stroke="${COLORS.slate}" stroke-width="2.2" />`;

    // Benchmark points
    benchmarks.forEach((b) => {
      const cx = xScale(b.dec);
      const cy = yScale(b.req);
      const tip = escapeHtml(`
        <div class="tt-title">Benchmark: \u2212${b.dec}% THE MONSTERS</div>
        <div class="tt-row"><span>Required Growth Elsewhere</span><strong>${fmtPct(b.req, 2, true)}</strong></div>
      `);
      svg += `<circle cx="${cx}" cy="${cy}" r="4" fill="${COLORS.white}" stroke="${COLORS.slate}" stroke-width="2" class="svg-interactive" data-tip="${tip}" />`;
    });

    // Active crosshair & marker
    const ax = xScale(simDeclinePct);
    const ay = yScale(reqGrowth);
    svg += `<line x1="${ax}" y1="${ay}" x2="${ax}" y2="${p.top + ph}" stroke="${COLORS.claret}" stroke-dasharray="3 3" stroke-width="1.3" />`;
    svg += `<line x1="${p.left}" y1="${ay}" x2="${ax}" y2="${ay}" stroke="${COLORS.claret}" stroke-dasharray="3 3" stroke-width="1.3" />`;
    svg += `<circle cx="${ax}" cy="${ay}" r="7" fill="${COLORS.claret}" stroke="${COLORS.white}" stroke-width="2.2" />`;
    const badgeX = simDeclinePct > 44 ? ax - 12 : ax + 12;
    const badgeAnc = simDeclinePct > 44 ? 'end' : 'start';
    svg += `<text x="${badgeX}" y="${ay - 10}" text-anchor="${badgeAnc}" class="svg-value-label" style="fill:${COLORS.claret};font-size:12px">${fmtPct(reqGrowth, 2, true)}</text>`;

    svg += `</svg>`;
    el.innerHTML = svg;
    bindTooltips(el);
  }

  function loadScenarioPreset(caseName) {
    activeScenario = caseName;
    const colMap = { bear: 'B', base: 'C', bull: 'D' };
    if (colMap[caseName]) {
      const col = colMap[caseName];
      const mG = Math.round(getFact('07_Assumptions', `${col}5`).value * 100);
      const tG = Math.round(getFact('07_Assumptions', `${col}6`).value * 100);
      const rG = Math.round(getFact('07_Assumptions', `${col}7`).value * 100);
      const mD = getFact('07_Assumptions', `${col}8`).value * 100;

      document.getElementById('drv-monsters').value = mG;
      document.getElementById('drv-twinkle').value = tG;
      document.getElementById('drv-rest').value = rG;
      document.getElementById('drv-margin').value = mD;
    }

    document.querySelectorAll('.case-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-case') === activeScenario);
    });

    renderScenarioSimulator();
  }

  function renderScenarioSimulator() {
    const base = getFy25Baselines();
    const mG = Number(document.getElementById('drv-monsters').value) / 100;
    const tG = Number(document.getElementById('drv-twinkle').value) / 100;
    const rG = Number(document.getElementById('drv-rest').value) / 100;
    const mD = Number(document.getElementById('drv-margin').value) / 100;

    document.getElementById('drv-monsters-val').textContent = fmtPct(mG, 0, true);
    document.getElementById('drv-twinkle-val').textContent = fmtPct(tG, 0, true);
    document.getElementById('drv-rest-val').textContent = fmtPct(rG, 0, true);
    document.getElementById('drv-margin-val').textContent = fmtPp(mD, 1);

    const simRev = base.monsters * (1 + mG) + base.twinkle * (1 + tG) + base.rest * (1 + rG);
    const simRevYoY = simRev / base.revenue - 1;
    const simMargin = base.opMargin + mD;
    const simOp = simRev * simMargin;
    const simOpYoY = simOp / base.opProfit - 1;
    const leverageGap = simOpYoY - simRevYoY;

    document.getElementById('scenario-kpis').innerHTML = [
      { label: 'Simulated FY2026 Revenue', val: fmtBn(simRev), cls: simRevYoY >= 0 ? 'pos' : 'neg', note: `${fmtPct(simRevYoY, 1, true)} vs FY2025` },
      { label: 'Simulated Operating Profit', val: fmtBn(simOp), cls: simOpYoY >= 0 ? 'pos' : 'neg', note: `${fmtPct(simOpYoY, 1, true)} vs FY2025` },
      { label: 'Operating Margin', val: fmtPct(simMargin, 1), cls: '', note: `FY2025 actual: ${fmtPct(base.opMargin, 1)}` },
      { label: 'Operating Leverage Gap', val: fmtPp(leverageGap, 1), cls: leverageGap >= 0 ? 'pos' : 'neg', note: 'Profit YoY minus Revenue YoY' }
    ]
      .map(
        (k) => `
      <div class="sim-kpi">
        <span class="sim-kpi-label">${k.label}</span>
        <span class="sim-kpi-val ${k.cls}" style="font-size:1.35rem">${k.val}</span>
        <span class="sim-kpi-note">${k.note}</span>
      </div>`
      )
      .join('');

    // Scenario Comparison SVG
    const cases = [
      { label: 'FY2025\nActual', rev: base.revenue / 1e6, op: base.opProfit / 1e6, om: base.opMargin, key: 'actual' },
      { label: 'Bear\nCase', rev: getFact('08_Scenarios', 'C8').value / 1e6, op: getFact('08_Scenarios', 'C11').value / 1e6, om: getFact('08_Scenarios', 'C10').value, key: 'bear' },
      { label: 'Base\nCase', rev: getFact('08_Scenarios', 'D8').value / 1e6, op: getFact('08_Scenarios', 'D11').value / 1e6, om: getFact('08_Scenarios', 'D10').value, key: 'base' },
      { label: 'Bull\nCase', rev: getFact('08_Scenarios', 'E8').value / 1e6, op: getFact('08_Scenarios', 'E11').value / 1e6, om: getFact('08_Scenarios', 'E10').value, key: 'bull' }
    ];
    if (activeScenario === 'custom') {
      cases.push({ label: 'Custom\nStress', rev: simRev / 1e6, op: simOp / 1e6, om: simMargin, key: 'custom' });
    }

    const el = document.getElementById('chart-05-scenarios');
    const W = 540;
    const H = 310;
    const p = { top: 28, right: 16, bottom: 48, left: 48 };
    const pw = W - p.left - p.right;
    const ph = H - p.top - p.bottom;
    const maxY = Math.max(50, Math.ceil(Math.max(...cases.map((c) => c.rev)) / 10) * 10);
    const yScale = (v) => p.top + ph - (v / maxY) * ph;
    const step = pw / cases.length;
    const bw = 28;

    let svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    for (let t = 0; t <= maxY; t += 10) {
      const y = yScale(t);
      svg += `<line x1="${p.left}" y1="${y}" x2="${W - p.right}" y2="${y}" class="${t === 0 ? 'svg-zero-line' : 'svg-gridline'}" />`;
      svg += `<text x="${p.left - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${t}bn</text>`;
    }

    cases.forEach((c, idx) => {
      const cx = p.left + idx * step + step / 2;
      const isAct = c.key === activeScenario;
      const revColor = isAct ? COLORS.ink : COLORS.slateLight;
      const opColor = isAct ? COLORS.claret : COLORS.pineLight;
      const yR = yScale(c.rev);
      const yO = yScale(c.op);

      const tip = escapeHtml(`
        <div class="tt-title">${c.label.replace('\n', ' ')}</div>
        <div class="tt-row"><span>Revenue</span><strong>RMB ${c.rev.toFixed(2)}bn</strong></div>
        <div class="tt-row"><span>Operating Profit</span><strong>RMB ${c.op.toFixed(2)}bn</strong></div>
        <div class="tt-row"><span>Operating Margin</span><strong>${fmtPct(c.om, 1)}</strong></div>
      `);

      svg += `<g class="svg-interactive" data-tip="${tip}">
        <rect x="${cx - bw - 2}" y="${yR}" width="${bw}" height="${p.top + ph - yR}" rx="2" fill="${revColor}" />
        <rect x="${cx + 2}" y="${yO}" width="${bw}" height="${p.top + ph - yO}" rx="2" fill="${opColor}" />
      </g>`;

      svg += `<text x="${cx - bw / 2 - 2}" y="${yR - 5}" text-anchor="middle" class="svg-axis-label" style="font-size:10px;font-weight:${isAct ? '700' : '500'}">${c.rev.toFixed(1)}</text>`;
      svg += `<text x="${cx + bw / 2 + 2}" y="${yO - 5}" text-anchor="middle" class="svg-axis-label" style="font-size:10px;font-weight:${isAct ? '700' : '500'};fill:${isAct ? COLORS.claret : COLORS.secondary}">${c.op.toFixed(1)}</text>`;

      c.label.split('\n').forEach((ln, li) => {
        svg += `<text x="${cx}" y="${p.top + ph + 16 + li * 13}" text-anchor="middle" class="svg-axis-label" style="font-weight:${isAct ? '700' : '500'};fill:${isAct ? COLORS.ink : COLORS.muted}">${ln}</text>`;
      });
    });

    svg += `</svg>`;
    el.innerHTML = `
      <div class="chart-legend">
        <span class="legend-item"><i class="swatch" style="background:${COLORS.ink}"></i> Active / Selected Revenue</span>
        <span class="legend-item"><i class="swatch swatch-claret"></i> Active / Selected Operating Profit</span>
      </div>
      ${svg}
    `;
    bindTooltips(el);
  }

  /* ------------------------------------------------------------------------
     APPENDIX: Source Register, Page Citations & Methodology
     ------------------------------------------------------------------------ */

  function renderAppendix() {
    // 1. Source Register
    const srcHtml = `
      <table class="editorial-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Statutory Document Title</th>
            <th>Published</th>
            <th>HKEX Filing</th>
            <th>SHA-256 Digest</th>
          </tr>
        </thead>
        <tbody>
          ${DATA.sources
            .map(
              (s) => `
            <tr>
              <td><strong>${escapeHtml(s.source)}</strong></td>
              <td>${escapeHtml(s.title)}</td>
              <td style="white-space:nowrap">${escapeHtml(s.published)}</td>
              <td><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="source-link">PDF &nearr;</a></td>
              <td><span class="mono-hash" title="${escapeHtml(s.sha256)}">${escapeHtml(s.sha256.slice(0, 14))}&hellip;</span></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
    document.getElementById('appendix-sources-table').innerHTML = srcHtml;

    // 2. Module Methodology & Page Citations
    const methHtml = `
      <div class="method-list">
        ${COPY.modules
          .map((m) => {
            const meta = PUBLIC_MODULE_META[m.id] || { method: m.method_note, sources: m.sources };
            return `
          <div class="method-item">
            <h4>Module ${escapeHtml(m.id)} &middot; ${escapeHtml(m.label)}</h4>
            <p>${escapeHtml(meta.method)}</p>
            <div class="method-src"><strong>Citations:</strong> ${escapeHtml(meta.sources.join(' \u00B7 '))}</div>
          </div>`;
          })
          .join('')}
      </div>
    `;
    document.getElementById('appendix-methodology').innerHTML = methHtml;

    // 3. Accounting Basis, Units & Analytical Conventions
    const asOf = COPY.as_of || '2026-10-27';
    const asOfPretty = new Date(`${asOf}T00:00:00Z`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC'
    });
    document.getElementById('appendix-integrity').innerHTML = `
      <div class="method-list">
        <div class="method-item">
          <h4>Reporting Currency &amp; Financial Basis</h4>
          <p>All monetary amounts are reported in Renminbi (RMB), sourced from statutory HKEX filings in RMB thousands and displayed in RMB billions or millions for readability. Cash conversion uses consolidated profit including non-controlling interests; free cash flow is stated before lease principal repayments.</p>
        </div>
        <div class="method-item">
          <h4>Period Separation &amp; Unaudited Ranges</h4>
          <p>Audited full-year (FY2021&ndash;FY2025) and reviewed interim (H1 2025&ndash;H1 2026) series are presented separately. Unaudited Q3 2026 business-update figures are shown exclusively as disclosed low&ndash;high ranges with no midpoint imputation or IP attribution.</p>
        </div>
        <div class="method-item">
          <h4>IP Lifecycle &amp; Threshold Conventions</h4>
          <p>IP coverage begins upon first separate disclosure in statutory filings; undisclosed periods remain blank rather than zero. Hit years are counted against each IP&rsquo;s actual disclosed annual periods under a 10% base share threshold (with 8% and 12% sensitivity checks). Annual lifecycle stages classify YoY revenue growth as Growth (&gt;+20%), Stable (&minus;20% to +20%), or Decline (&lt;&minus;20%).</p>
        </div>
        <div class="method-item">
          <h4>Research Cutoff &amp; Scope</h4>
          <p>Data cutoff: <strong>${escapeHtml(asOfPretty)}</strong> &middot; Statutory filing coverage: <strong>${DATA.sources.length} HKEX announcements and reports (SRC-01 to SRC-10)</strong>. Illustrative FY2026 stress-test scenarios carry no assigned probabilities.</p>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Scroll Spy
     ------------------------------------------------------------------------ */

  function bindInteractions() {
    // Module 01 mode toggle
    document.querySelectorAll('#m01-mode-rmb, #m01-mode-pp').forEach((btn) => {
      btn.addEventListener('click', () => {
        m01Mode = btn.getAttribute('data-mode');
        document.getElementById('m01-mode-rmb').classList.toggle('active', m01Mode === 'rmb');
        document.getElementById('m01-mode-pp').classList.toggle('active', m01Mode === 'pp');
        renderModule01();
      });
    });

    // Module 02 view toggle
    document.querySelectorAll('#m02-view-split, #m02-view-stores').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        document.getElementById('m02-view-split').classList.toggle('active', view === 'split');
        document.getElementById('m02-view-stores').classList.toggle('active', view === 'stores');
        document.getElementById('m02-panels').classList.toggle('hidden', view !== 'split');
        document.getElementById('m02-stores-panel').classList.toggle('hidden', view !== 'stores');
      });
    });

    // Module 03 tabs
    document.querySelectorAll('#m03-tab-h1, #m03-tab-fy').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        document.getElementById('m03-tab-h1').classList.toggle('active', tab === 'h1');
        document.getElementById('m03-tab-fy').classList.toggle('active', tab === 'fy');
        document.getElementById('m03-panel-h1').classList.toggle('hidden', tab !== 'h1');
        document.getElementById('m03-panel-fy').classList.toggle('hidden', tab !== 'fy');
      });
    });

    // Module 03 IP select & hit sensitivity
    document.getElementById('m03-ip-select').addEventListener('change', (e) => {
      m03SelectedIp = e.target.value;
      renderModule03FY();
    });

    document.querySelectorAll('#m03-hit-08, #m03-hit-10, #m03-hit-12').forEach((btn) => {
      btn.addEventListener('click', () => {
        m03HitKey = btn.getAttribute('data-hit');
        document.querySelectorAll('#m03-hit-08, #m03-hit-10, #m03-hit-12').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderModule03FY();
      });
    });

    // Module 04 tabs
    document.querySelectorAll('#m04-tab-bridge, #m04-tab-margins, #m04-tab-working').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        ['bridge', 'margins', 'working'].forEach((t) => {
          document.getElementById(`m04-tab-${t}`).classList.toggle('active', t === tab);
          document.getElementById(`m04-panel-${t}`).classList.toggle('hidden', t !== tab);
        });
      });
    });

    // Module 05 tabs
    document.querySelectorAll('#m05-tab-breakeven, #m05-tab-scenarios').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        document.getElementById('m05-tab-breakeven').classList.toggle('active', tab === 'breakeven');
        document.getElementById('m05-tab-scenarios').classList.toggle('active', tab === 'scenarios');
        document.getElementById('m05-panel-breakeven').classList.toggle('hidden', tab !== 'breakeven');
        document.getElementById('m05-panel-scenarios').classList.toggle('hidden', tab !== 'scenarios');
      });
    });

    // Module 05 Breakeven slider & presets
    const slider = document.getElementById('sim-decline-slider');
    slider.addEventListener('input', () => {
      simDeclinePct = Number(slider.value);
      renderBreakevenSimulator();
    });

    document.querySelectorAll('#sim-presets .preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        simDeclinePct = Number(btn.getAttribute('data-decline'));
        slider.value = simDeclinePct;
        renderBreakevenSimulator();
      });
    });

    // Module 05 Scenario buttons & sliders
    document.querySelectorAll('.case-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadScenarioPreset(btn.getAttribute('data-case'));
      });
    });

    ['drv-monsters', 'drv-twinkle', 'drv-rest', 'drv-margin'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        activeScenario = 'custom';
        document.querySelectorAll('.case-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-case') === 'custom');
        });
        renderScenarioSimulator();
      });
    });

    // Sticky chapter navigation active observer
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const sections = navLinks
      .map((a) => document.getElementById(a.getAttribute('data-target')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('data-target') === id);
            });
          }
        });
      },
      { rootMargin: '-25% 0px -65% 0px', threshold: 0 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */

  async function init() {
    try {
      await loadDatasets();
      renderMastheadAndCopy();
      renderModule01();
      renderModule02();
      renderModule03();
      renderModule04();
      renderBreakevenSimulator();
      loadScenarioPreset('base');
      renderAppendix();
      bindInteractions();
    } catch (err) {
      console.error(err);
      document.getElementById('main-content').innerHTML = `
        <div class="empty-state-banner" style="margin-top:40px">
          Unable to initialize research dataset: ${escapeHtml(err.message)}
        </div>
      `;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
