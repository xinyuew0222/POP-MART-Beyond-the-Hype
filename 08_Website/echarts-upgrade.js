/* Interactive Apache ECharts Enhancement — POP MART Beyond the Hype
   Reads verbatim from window.__POPMART_DATA__ (03_Data/Processed/popmart.json).
   Falls back seamlessly to native SVG charts if offline. */
(function () {
  'use strict';

  function boot() {
    if (typeof window.echarts === 'undefined' || !window.__POPMART_DATA__) return;
    const echarts = window.echarts;
    const DATA = window.__POPMART_DATA__;
    const factMap = new Map();
    DATA.facts.forEach((f) => factMap.set(f.section + '!' + f.cell, f));

    const val = (sec, cell) => {
      const f = factMap.get(sec + '!' + cell);
      return f ? Number(f.value) : null;
    };
    const byMetric = (sec, metric, period) => {
      const f = DATA.facts.find((r) => r.section === sec && r.metric === metric && r.period === period);
      return f && f.value !== null ? Number(f.value) : null;
    };

    const INK = '#17191c';
    const SLATE = '#777b86';
    const ASH = '#979799';
    const SIENNA = '#5d2a1a';
    const PEACH = '#e6b191';
    const PINE = '#2c5e4f';
    const STEEL = '#4a607a';
    const GRID_LINE = '#ececef';
    const FONT = 'Inter, ui-sans-serif, system-ui, sans-serif';

    const instances = new Map();
    function mount(id, heightPx, option) {
      const el = document.getElementById(id);
      if (!el) return null;
      if (instances.has(id)) {
        try { instances.get(id).dispose(); } catch (_) {}
      }
      el.innerHTML = '';
      el.style.width = '100%';
      el.style.height = heightPx + 'px';
      const chart = echarts.init(el, null, { renderer: 'svg' });
      chart.setOption(option, true);
      instances.set(id, chart);
      return chart;
    }

    const baseTooltip = {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 25, 28, 0.94)',
      borderColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: '#ffffff', fontFamily: FONT, fontSize: 12 },
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(23,25,28,0.04)' } }
    };

    /* ----------------------------------------------------------------------
       Module 01 — H1 2025 -> H1 2026 Revenue Growth Bridge (RMB bn / pp)
       ---------------------------------------------------------------------- */
    function renderM01(mode) {
      const rev25 = val('02_Raw_Financials', 'G6') / 1e6;
      const rev26 = val('02_Raw_Financials', 'H6') / 1e6;
      const tm25 = val('03_Raw_IP', 'G6') / 1e6;
      const tm26 = val('03_Raw_IP', 'H6') / 1e6;
      const tw25 = val('03_Raw_IP', 'G12') / 1e6;
      const tw26 = val('03_Raw_IP', 'H12') / 1e6;

      const dTm = tm26 - tm25;
      const dTw = tw26 - tw25;
      const dRest = (rev26 - rev25) - dTm - dTw;

      if (mode === 'pp') {
        const ppTw = (dTw / rev25) * 100;
        const ppRest = (dRest / rev25) * 100;
        const ppTm = (dTm / rev25) * 100;
        const ppTot = ((rev26 - rev25) / rev25) * 100;
        mount('chart-01', 310, {
          animationDuration: 520,
          grid: { left: 48, right: 24, top: 34, bottom: 42 },
          tooltip: {
            ...baseTooltip,
            formatter: (params) => {
              const p = params[0];
              const sign = p.value >= 0 ? '+' : '';
              return `<strong>${p.name}</strong><br/>Growth contribution: <strong>${sign}${p.value.toFixed(2)} pp</strong>`;
            }
          },
          xAxis: {
            type: 'category',
            data: ['Twinkle Twinkle', 'All Other IPs', 'THE MONSTERS', 'Group YoY'],
            axisLine: { lineStyle: { color: GRID_LINE } },
            axisTick: { show: false },
            axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 }
          },
          yAxis: {
            type: 'value',
            axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: (v) => (v > 0 ? '+' : '') + v + ' pp' },
            splitLine: { lineStyle: { color: GRID_LINE } }
          },
          series: [{
            type: 'bar',
            barWidth: 46,
            data: [
              { value: Number(ppTw.toFixed(2)), itemStyle: { color: PINE, borderRadius: [8, 8, 0, 0] } },
              { value: Number(ppRest.toFixed(2)), itemStyle: { color: STEEL, borderRadius: [8, 8, 0, 0] } },
              { value: Number(ppTm.toFixed(2)), itemStyle: { color: SIENNA, borderRadius: [0, 0, 8, 8] } },
              { value: Number(ppTot.toFixed(2)), itemStyle: { color: INK, borderRadius: [8, 8, 0, 0] } }
            ],
            label: {
              show: true,
              position: 'top',
              fontFamily: FONT,
              fontSize: 12,
              fontWeight: 500,
              color: INK,
              formatter: (p) => (p.value >= 0 ? '+' : '') + p.value.toFixed(1) + ' pp'
            }
          }]
        });
      } else {
        // Waterfall bridge in RMB bn
        const base1 = rev25;
        const base2 = rev25 + dTw;
        const base3 = rev25 + dTw + dRest + dTm; // = rev26
        mount('chart-01', 310, {
          animationDuration: 520,
          grid: { left: 52, right: 24, top: 34, bottom: 42 },
          tooltip: {
            ...baseTooltip,
            formatter: (params) => {
              const bar = params[1] || params[0];
              const idx = bar.dataIndex;
              const raw = [rev25, dTw, dRest, dTm, rev26][idx];
              const prefix = idx === 0 || idx === 4 ? 'RMB ' : (raw >= 0 ? '+RMB ' : '-RMB ');
              return `<strong>${bar.name}</strong><br/>${prefix}${Math.abs(raw).toFixed(2)} bn`;
            }
          },
          xAxis: {
            type: 'category',
            data: ['H1 2025', 'Twinkle\nTwinkle', 'All Other\nIPs', 'THE\nMONSTERS', 'H1 2026'],
            axisLine: { lineStyle: { color: GRID_LINE } },
            axisTick: { show: false },
            axisLabel: { interval: 0, color: INK, fontFamily: FONT, fontSize: 11.5, lineHeight: 15 }
          },
          yAxis: {
            type: 'value',
            axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: '¥{value}bn' },
            splitLine: { lineStyle: { color: GRID_LINE } }
          },
          series: [
            {
              name: 'Base',
              type: 'bar',
              stack: 'wf',
              silent: true,
              itemStyle: { color: 'transparent' },
              data: [0, base1, base2, base3, 0]
            },
            {
              name: 'Revenue',
              type: 'bar',
              stack: 'wf',
              barWidth: 44,
              data: [
                { value: Number(rev25.toFixed(2)), itemStyle: { color: '#c8cad0', borderRadius: [8, 8, 0, 0] } },
                { value: Number(dTw.toFixed(2)), itemStyle: { color: PINE, borderRadius: [8, 8, 0, 0] } },
                { value: Number(dRest.toFixed(2)), itemStyle: { color: STEEL, borderRadius: [8, 8, 0, 0] } },
                { value: Number(Math.abs(dTm).toFixed(2)), itemStyle: { color: SIENNA, borderRadius: [8, 8, 0, 0] } },
                { value: Number(rev26.toFixed(2)), itemStyle: { color: INK, borderRadius: [8, 8, 0, 0] } }
              ],
              label: {
                show: true,
                position: 'top',
                fontFamily: FONT,
                fontSize: 12,
                fontWeight: 500,
                color: INK,
                formatter: (p) => {
                  const r = [rev25, dTw, dRest, dTm, rev26][p.dataIndex];
                  if (p.dataIndex === 0 || p.dataIndex === 4) return '¥' + r.toFixed(2) + 'bn';
                  return (r >= 0 ? '+¥' : '-¥') + Math.abs(r).toFixed(2) + 'bn';
                }
              }
            }
          ]
        });
      }
    }

    /* ----------------------------------------------------------------------
       Module 02 — H1 2026 Regional Channel Divergence & Store Footprint
       ---------------------------------------------------------------------- */
    function renderM02() {
      const regions = ['The PRC', 'Asia Pacific', 'Americas', 'Europe & Others'];
      const offYoY = [
        val('04_Raw_Geography', 'F21') * 100,
        val('04_Raw_Geography', 'F23') * 100,
        val('04_Raw_Geography', 'F25') * 100,
        val('04_Raw_Geography', 'F27') * 100
      ];
      const onYoY = [
        val('04_Raw_Geography', 'F22') * 100,
        val('04_Raw_Geography', 'F24') * 100,
        val('04_Raw_Geography', 'F26') * 100,
        val('04_Raw_Geography', 'F28') * 100
      ];
      const totYoY = [
        val('04_Raw_Geography', 'F13') * 100,
        val('04_Raw_Geography', 'F14') * 100,
        val('04_Raw_Geography', 'F15') * 100,
        val('04_Raw_Geography', 'F16') * 100
      ];

      mount('chart-02-h1', 300, {
        animationDuration: 520,
        grid: { left: 48, right: 16, top: 24, bottom: 38 },
        tooltip: {
          ...baseTooltip,
          valueFormatter: (v) => (v >= 0 ? '+' : '') + Number(v).toFixed(1) + '%'
        },
        xAxis: {
          type: 'category',
          data: regions,
          axisLine: { lineStyle: { color: GRID_LINE } },
          axisTick: { show: false },
          axisLabel: { color: INK, fontFamily: FONT, fontSize: 11 }
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: (v) => (v > 0 ? '+' : '') + v + '%' },
          splitLine: { lineStyle: { color: GRID_LINE } }
        },
        series: [
          { name: 'Offline YoY', type: 'bar', barMaxWidth: 18, itemStyle: { color: PINE, borderRadius: [4, 4, 0, 0] }, data: offYoY.map((v) => Number(v.toFixed(1))) },
          { name: 'Online YoY', type: 'bar', barMaxWidth: 18, itemStyle: { color: SIENNA, borderRadius: [4, 4, 0, 0] }, data: onYoY.map((v) => Number(v.toFixed(1))) },
          { name: 'Regional Total', type: 'bar', barMaxWidth: 18, itemStyle: { color: INK, borderRadius: [4, 4, 0, 0] }, data: totYoY.map((v) => Number(v.toFixed(1))) }
        ]
      });

      const storesEl = document.getElementById('chart-02-stores');
      if (storesEl && !document.getElementById('m02-stores-panel')?.classList.contains('hidden')) {
        const s24 = [val('04_Raw_Geography', 'B30'), val('04_Raw_Geography', 'B31'), val('04_Raw_Geography', 'B32'), val('04_Raw_Geography', 'B33')];
        const s25 = [val('04_Raw_Geography', 'C30'), val('04_Raw_Geography', 'C31'), val('04_Raw_Geography', 'C32'), val('04_Raw_Geography', 'C33')];
        const s26 = [val('04_Raw_Geography', 'E30'), val('04_Raw_Geography', 'E31'), val('04_Raw_Geography', 'E32'), val('04_Raw_Geography', 'E33')];
        mount('chart-02-stores', 300, {
          animationDuration: 520,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 12 } },
          grid: { left: 48, right: 20, top: 38, bottom: 38 },
          tooltip: baseTooltip,
          xAxis: { type: 'category', data: regions, axisLine: { lineStyle: { color: GRID_LINE } }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          yAxis: { type: 'value', axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11 }, splitLine: { lineStyle: { color: GRID_LINE } } },
          series: [
            { name: 'FY2024', type: 'bar', barMaxWidth: 22, itemStyle: { color: '#d0d2d7', borderRadius: [4, 4, 0, 0] }, data: s24 },
            { name: 'FY2025', type: 'bar', barMaxWidth: 22, itemStyle: { color: STEEL, borderRadius: [4, 4, 0, 0] }, data: s25 },
            { name: 'H1 2026', type: 'bar', barMaxWidth: 22, itemStyle: { color: INK, borderRadius: [4, 4, 0, 0] }, data: s26 }
          ]
        });
      }
    }

    /* ----------------------------------------------------------------------
       Module 03 — IP Share (H1 2025 vs H1 2026) & FY2021–FY2025 Lifecycle
       ---------------------------------------------------------------------- */
    function renderM03() {
      const h1Panel = document.getElementById('m03-panel-h1');
      if (h1Panel && !h1Panel.classList.contains('hidden')) {
        const rows26 = DATA.lifecycle.filter((r) => r.period === '2026-H1' && r.share !== null).sort((a, b) => b.share - a.share);
        const labels = rows26.map((r) => r.ip.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
        const s26 = rows26.map((r) => Number((r.share * 100).toFixed(2)));
        const s25 = rows26.map((r) => {
          const prev = DATA.lifecycle.find((x) => x.period === '2025-H1' && x.ip === r.ip);
          return prev && prev.share !== null ? Number((prev.share * 100).toFixed(2)) : null;
        });
        mount('chart-03-h1', 340, {
          animationDuration: 520,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 12 } },
          grid: { left: 126, right: 32, top: 36, bottom: 28 },
          tooltip: { ...baseTooltip, valueFormatter: (v) => v !== null ? v.toFixed(2) + '% of revenue' : '—' },
          xAxis: { type: 'value', axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: GRID_LINE } } },
          yAxis: { type: 'category', inverse: true, data: labels, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          series: [
            { name: 'H1 2025 Share', type: 'bar', barMaxWidth: 11, itemStyle: { color: '#d0d2d7', borderRadius: [0, 4, 4, 0] }, data: s25 },
            { name: 'H1 2026 Share', type: 'bar', barMaxWidth: 11, itemStyle: { color: INK, borderRadius: [0, 4, 4, 0] }, data: s26 }
          ]
        });
      }

      const fyPanel = document.getElementById('m03-panel-fy');
      if (fyPanel && !fyPanel.classList.contains('hidden')) {
        const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025'];
        const topIps = ['the_monsters', 'skullpanda', 'crybaby', 'molly', 'dimoo', 'twinkle_twinkle', 'hirono'];
        const palette = [INK, SIENNA, PINE, STEEL, '#9b6b43', PEACH, ASH];
        const series = topIps.map((ip, idx) => ({
          name: ip.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          type: 'line',
          smooth: 0.25,
          connectNulls: false,
          symbolSize: 7,
          lineStyle: { width: idx < 2 ? 2.8 : 1.9, color: palette[idx] },
          itemStyle: { color: palette[idx] },
          emphasis: { focus: 'series' },
          data: periods.map((p) => {
            const rec = DATA.lifecycle.find((r) => r.period === p && r.ip === ip);
            return rec && rec.share !== null ? Number((rec.share * 100).toFixed(2)) : null;
          })
        }));

        mount('chart-03-fy', 330, {
          animationDuration: 580,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 11 } },
          grid: { left: 48, right: 24, top: 48, bottom: 32 },
          tooltip: {
            ...baseTooltip,
            axisPointer: { type: 'cross', lineStyle: { color: '#c5c7ce' } },
            valueFormatter: (v) => v !== null ? v.toFixed(2) + '%' : 'Undisclosed'
          },
          xAxis: { type: 'category', data: periods, axisLine: { lineStyle: { color: GRID_LINE } }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          yAxis: { type: 'value', axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: GRID_LINE } } },
          series
        });
      }
    }

    /* ----------------------------------------------------------------------
       Module 04 — Cash Bridge, Margins & Inventory/Leases
       ---------------------------------------------------------------------- */
    function renderM04() {
      const pBridge = document.getElementById('m04-panel-bridge');
      if (pBridge && !pBridge.classList.contains('hidden')) {
        const cats = ['Profit for Period', 'Operating Cash Flow', 'CapEx', 'Free Cash Flow'];
        const h25 = [
          byMetric('02_Raw_Financials', 'profit_for_period', '2025-H1') / 1e6,
          byMetric('02_Raw_Financials', 'ocf', '2025-H1') / 1e6,
          Math.abs((byMetric('02_Raw_Financials', 'capex_ppe', '2025-H1') || 0) + (byMetric('02_Raw_Financials', 'capex_intangibles', '2025-H1') || 0)) / 1e6,
          byMetric('06_Financial_Quality', 'fcf', '2025-H1') / 1e6
        ];
        const h26 = [
          byMetric('02_Raw_Financials', 'profit_for_period', '2026-H1') / 1e6,
          byMetric('02_Raw_Financials', 'ocf', '2026-H1') / 1e6,
          Math.abs((byMetric('02_Raw_Financials', 'capex_ppe', '2026-H1') || 0) + (byMetric('02_Raw_Financials', 'capex_intangibles', '2026-H1') || 0)) / 1e6,
          byMetric('06_Financial_Quality', 'fcf', '2026-H1') / 1e6
        ];
        mount('chart-04-bridge', 310, {
          animationDuration: 520,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 12 } },
          grid: { left: 52, right: 20, top: 38, bottom: 36 },
          tooltip: { ...baseTooltip, valueFormatter: (v) => 'RMB ' + Number(v).toFixed(2) + ' bn' },
          xAxis: { type: 'category', data: cats, axisLine: { lineStyle: { color: GRID_LINE } }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          yAxis: { type: 'value', axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: '¥{value}bn' }, splitLine: { lineStyle: { color: GRID_LINE } } },
          series: [
            { name: 'H1 2025', type: 'bar', barMaxWidth: 28, itemStyle: { color: '#d0d2d7', borderRadius: [6, 6, 0, 0] }, data: h25.map((v) => Number(v.toFixed(2))) },
            { name: 'H1 2026', type: 'bar', barMaxWidth: 28, itemStyle: { color: INK, borderRadius: [6, 6, 0, 0] }, data: h26.map((v) => Number(v.toFixed(2))) }
          ]
        });
      }

      const pMargins = document.getElementById('m04-panel-margins');
      if (pMargins && !pMargins.classList.contains('hidden')) {
        const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025', '2025-H1', '2026-H1'];
        const labels = ['FY21', 'FY22', 'FY23', 'FY24', 'FY25', 'H1 25', 'H1 26'];
        const getS = (m) => periods.map((p) => {
          const v = byMetric('06_Financial_Quality', m, p);
          return v !== null ? Number((v * 100).toFixed(1)) : null;
        });
        mount('chart-04-margins', 320, {
          animationDuration: 520,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 12 } },
          grid: { left: 48, right: 20, top: 42, bottom: 34 },
          tooltip: { ...baseTooltip, axisPointer: { type: 'cross' }, valueFormatter: (v) => v !== null ? v.toFixed(1) + '%' : '—' },
          xAxis: { type: 'category', data: labels, axisLine: { lineStyle: { color: GRID_LINE } }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          yAxis: { type: 'value', axisLabel: { color: ASH, fontFamily: FONT, fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: GRID_LINE } } },
          series: [
            { name: 'Gross Margin', type: 'line', smooth: 0.25, symbolSize: 7, itemStyle: { color: INK }, lineStyle: { width: 2.5, color: INK }, data: getS('gross_margin') },
            { name: 'Operating Margin', type: 'line', smooth: 0.25, symbolSize: 7, itemStyle: { color: PINE }, lineStyle: { width: 2.5, color: PINE }, data: getS('operating_margin') },
            { name: 'FCF Margin', type: 'line', smooth: 0.25, symbolSize: 7, itemStyle: { color: SIENNA }, lineStyle: { width: 2.5, color: SIENNA, type: 'dashed' }, data: getS('fcf_margin') }
          ]
        });
      }

      const pWork = document.getElementById('m04-panel-working');
      if (pWork && !pWork.classList.contains('hidden')) {
        const periods = ['FY2021', 'FY2022', 'FY2023', 'FY2024', 'FY2025', '2025-H1', '2026-H1'];
        const labels = ['FY21', 'FY22', 'FY23', 'FY24', 'FY25', 'H1 25', 'H1 26'];
        const invDays = periods.map((p) => byMetric('06_Financial_Quality', 'inventory_days', p));
        const leases = periods.map((p) => {
          const v = byMetric('06_Financial_Quality', 'lease_liabilities', p);
          return v !== null ? Number((v / 1e6).toFixed(2)) : null;
        });
        mount('chart-04-working', 320, {
          animationDuration: 520,
          legend: { top: 0, textStyle: { color: SLATE, fontFamily: FONT, fontSize: 12 } },
          grid: { left: 52, right: 54, top: 42, bottom: 34 },
          tooltip: { ...baseTooltip, axisPointer: { type: 'cross' } },
          xAxis: { type: 'category', data: labels, axisLine: { lineStyle: { color: GRID_LINE } }, axisTick: { show: false }, axisLabel: { color: INK, fontFamily: FONT, fontSize: 12 } },
          yAxis: [
            { type: 'value', name: 'Days', nameTextStyle: { color: ASH, fontSize: 11 }, axisLabel: { color: ASH, fontSize: 11, formatter: '{value}d' }, splitLine: { lineStyle: { color: GRID_LINE } } },
            { type: 'value', name: 'Leases (¥bn)', nameTextStyle: { color: ASH, fontSize: 11 }, axisLabel: { color: ASH, fontSize: 11, formatter: '¥{value}bn' }, splitLine: { show: false } }
          ],
          series: [
            { name: 'Lease Liabilities (RMB bn)', type: 'bar', yAxisIndex: 1, barMaxWidth: 26, itemStyle: { color: '#e2e3e8', borderRadius: [6, 6, 0, 0] }, data: leases },
            { name: 'Inventory Turnover Days', type: 'line', yAxisIndex: 0, smooth: 0.25, symbolSize: 8, itemStyle: { color: SIENNA }, lineStyle: { width: 2.8, color: SIENNA }, data: invDays }
          ]
        });
      }
    }

    // Initial render after app.js finishes populating DOM
    function renderAll() {
      const m01Mode = document.getElementById('m01-mode-pp')?.classList.contains('active') ? 'pp' : 'rmb';
      renderM01(m01Mode);
      renderM02();
      renderM03();
      renderM04();
    }

    setTimeout(renderAll, 80);

    // Re-render on existing tab button clicks (short delay lets app.js toggle hidden classes first)
    ['m01-mode-rmb', 'm01-mode-pp'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => setTimeout(() => renderM01(id === 'm01-mode-pp' ? 'pp' : 'rmb'), 25));
    });
    ['m02-view-split', 'm02-view-stores'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => setTimeout(renderM02, 25));
    });
    ['m03-tab-h1', 'm03-tab-fy'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => setTimeout(renderM03, 25));
    });
    ['m04-tab-bridge', 'm04-tab-margins', 'm04-tab-working'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => setTimeout(renderM04, 25));
    });

    window.addEventListener('resize', () => {
      instances.forEach((inst) => { try { inst.resize(); } catch (_) {} });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
