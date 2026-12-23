{
  const { $, $$, esc, fmt: F, chart: K } = MI, S = MI.store; let map, el;
  const arrow = (v, goodUp, d = 1) => `<span class="${!isFinite(v) || Math.abs(v) < .05 ? 'flat' : goodUp == null ? '' : (v > 0) === goodUp ? 'up' : 'down'}">${v > 0 ? '▲' : v < 0 ? '▼' : ''} ${F.pct(v, d)}</span>`;
  const weekly = f => Array.from({ length: 26 }, (_, i) => f(1, 25 - i));

  // Six headline indicators. value(n, back) works for any period, so the comparison and trend use the same formula.
  const KPIS = () => [
    { id: 'teu', name: 'Container trade', f: (n, b) => MI.trade.total(n, b), show: v => F.n(v, 2) + '<small> M TEU</small>', good: true, def: 'Sum of container volume on the nine tracked trade lanes over the period, in million twenty-foot equivalent units. It is not a count of all world trade.', src: 'trade' },
    { id: 'share', name: 'High-risk route share', f: (n, b) => MI.trade.highRiskShare(n, b), show: v => F.n(v, 1) + '<small>%</small>', good: false, points: true, def: 'Volume on lanes that pass at least one chokepoint with a risk score of 50 or more, divided by volume on all tracked lanes.', src: 'trade' },
    { id: 'wait', name: 'Average port wait', f: (n, b) => MI.port.average(n, b), show: v => F.n(v, 1) + '<small> hours</small>', good: false, def: 'Simple average of anchorage waiting time across the tracked ports.', src: 'ports' },
    { id: 'high', name: 'High-risk chokepoints', f: (n, b) => MI.risk.points().filter(c => MI.risk.score(c, n, b) >= 50).length, show: v => F.n(v) + `<small> of ${MI.risk.points().length}</small>`, good: false, count: true, def: 'Number of tracked chokepoints with a risk score of 50 or more out of 100.', src: 'chokepoints' },
    { id: 'spot', name: 'Container spot rate', f: (n, b) => MI.freight.last(MI.freight.get('container'), b), show: v => '$' + F.n(v) + '<small> per FEU</small>', good: null, def: 'Benchmark spot rate for one forty-foot container in the last week of the period.', src: 'market' },
    { id: 'book', name: 'Orderbook to fleet', f: (n, b) => { const h = S.fleet.container_history, i = h.fleet.length - 1 - b; return h.orderbook[i] / h.fleet[i] * 100; }, show: v => F.n(v, 1) + '<small>%</small>', good: null, points: true, def: 'TEU capacity on order divided by TEU capacity in service.', src: 'fleet' }];

  const kpis = first => {
    const n = MI.state.weeks;
    $('.kpis', el).innerHTML = KPIS().map(k => { const now = k.f(n, 0), was = k.f(n, n), d = now - was, cls = v => Math.abs(v) < .05 || k.good == null ? 'flat' : (v > 0) === k.good ? 'up' : 'down'; const cmp = k.count ? `<span class="${cls(d)}">${d ? F.sign(d, 0) : 'No change'}</span>` : k.points ? `<span class="${cls(d)}">${F.sign(d, 1)} pts</span>` : arrow(MI.change(now, was), k.good); return `<article class="kpi"><h3>${k.name}</h3><button class="q" type="button" data-k="${k.id}" aria-label="About ${k.name}"></button><div class="v">${k.show(now)}</div><div class="d"><span>${cmp}<br><small>was ${k.show(was).replace(/<\/?small>/g, '')}</small></span>${K.spark(weekly(k.f), '#34D399')}</div></article>`; }).join('');
    if (first) $$('.kpi .v', el).forEach(v => MI.countUp(v.firstChild.nodeType === 3 ? wrap(v) : v));
    $$('.q', el).forEach(b => { b.onclick = () => { const k = KPIS().find(x => x.id === b.dataset.k), m = S[k.src].meta; MI.pop(`<h2>${k.name}</h2><p style="color:var(--ink)">${k.def}</p><dl><dt>Compared with</dt><dd>${n === 1 ? 'the week before' : `the ${n} weeks before`}</dd><dt>Trend line</dt><dd>26 weeks</dd><dt>Source</dt><dd>${esc(m.source)}</dd><dt>Reporting date</dt><dd>${F.date(MI.endDate())}</dd></dl><p style="margin-top:12px">${MI.tag('sample')}</p>`); }; });
  };
  const wrap = v => { const s = document.createElement('span'); s.textContent = v.firstChild.textContent; v.replaceChild(s, v.firstChild); return s; };

  const signals = () => {
    const n = MI.state.weeks, s = MI.signals(n), f = s.freight, c = s.choke, p = s.port;
    const card = (go, label, name, big, delta, spark, col, why) => `<button type="button" class="card glass sig" data-go="${go}"><small>${label}</small><span class="n">${esc(name)}</span><span class="r"><span><b class="big">${big}</b> ${delta}</span>${K.spark(spark, col)}</span><p>${why}</p></button>`;
    $('.sigs', el).innerHTML =
      card('fleet-trade#freight', 'Biggest freight rate movement', f.s.name, F.pct(f.move), `<small style="display:inline">now ${F.n(MI.freight.last(f.s))} ${f.s.unit}</small>`, MI.slice(f.s.values, 26), '#34D399', f.move > 0 ? 'Spot cover costs more. Review open positions this week.' : 'Spot cover costs less. Owners on spot terms earn less.') +
      card('congestion-risk#risk-register', 'Most disrupted chokepoint', c.c.name, `${F.n(c.score)}<small style="display:inline">/100</small>`, `<small style="display:inline">${c.score - c.was >= .05 ? '▲' : c.score - c.was <= -.05 ? '▼' : ''} ${F.sign(c.score - c.was)} pts, transits ${F.pct(c.t.change, 0)} on 2023</small>`, weekly((w, b) => MI.risk.score(c.c, w, b)), MI.levelColor(MI.level(c.score)), esc(c.c.summary) + ` Alternative: ${esc(c.c.alternative)}.`) +
      card('congestion-risk#port-congestion', 'Most congested port', p.p.name, `${F.n(p.wait)}<small style="display:inline"> hours</small>`, arrow(p.change, false), MI.slice(p.p.wait, 26), MI.levelColor(MI.port.level(p.wait)), 'Average time at anchorage. Allow for berth delay and demurrage.');
  };

  // Floating panel for whatever is selected on the map
  MI.lanePanel = id => {
    const r = MI.trade.stats(MI.trade.get(id), MI.state.weeks), l = r.l, areas = l.listed_areas.map(a => S['listed-areas'].areas.find(x => x.id === a).name);
    return `<h3>${esc(l.name)}</h3>${MI.badge(r.level)} <small>risk exposure ${F.n(r.exposure)}/100</small><dl><dt>Reference route</dt><dd>${esc(l.origin)} to ${esc(l.destination)}</dd><dt>Volume, ${MI.periodName(MI.state.weeks)}</dt><dd>${F.n(r.now, 2)}M TEU</dd><dt>Growth on a year ago</dt><dd>${F.pct(r.yoy)}</dd><dt>Listed high-risk waters</dt><dd>${areas.length ? esc(areas.join('; ')) : 'None on this route'}</dd></dl><p style="margin-top:10px;color:var(--mut);font-size:14px">Chokepoints</p><ul>${l.chokepoints.length ? l.chokepoints.map(i => { const c = MI.risk.get(i), s = MI.risk.score(c, MI.state.weeks); return `<li>${esc(c.name)}, ${F.n(s)}/100 (${MI.level(s).toLowerCase()})</li>`; }).join('') : '<li>None of the nine tracked chokepoints</li>'}</ul><p style="margin-top:10px;color:var(--mut);font-size:14px">Operational risks</p><ul>${l.risks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  };
  MI.chokePanel = id => { const c = MI.risk.get(id), n = MI.state.weeks, s = MI.risk.score(c, n), t = MI.risk.traffic(c, n); return `<h3>${esc(c.name)}</h3>${MI.badge(MI.level(s))} <small>risk score ${F.n(s)}/100</small><dl><dt>Main driver</dt><dd>${esc(c.driver)}</dd><dt>Transits a day</dt><dd>${F.n(t.now)}</dd><dt>Same weeks in 2023</dt><dd>${F.n(t.base)} (${F.pct(t.change, 0)})</dd><dt>Alternative</dt><dd>${esc(c.alternative)}</dd></dl><p style="margin-top:10px;font-size:14px">${esc(c.summary)}</p>`; };
  MI.portPanel = id => { const r = MI.port.stats(MI.port.get(id), MI.state.weeks); return `<h3>${esc(r.p.name)}, ${esc(r.p.country)}</h3><dl><dt>Average wait</dt><dd>${F.n(r.wait)} hours</dd><dt>Change on previous period</dt><dd>${F.pct(r.change, 0)}</dd><dt>Turnaround</dt><dd>${F.n(r.turn)} hours</dd><dt>Ships waiting</dt><dd>${r.waiting == null ? 'Not available' : F.n(r.waiting)}</dd><dt>Performance score</dt><dd>${F.n(r.score)}/100</dd></dl>`; };
  MI.areaPanel = id => { const a = S['listed-areas'], x = a.areas.find(q => q.id === id); return `<h3>${esc(x.name)}</h3><p style="font-size:14px;margin:6px 0">On the Joint War Committee list JWLA-035 of 16 September 2026.</p><p style="font-size:14px;margin:6px 0">${esc(a.boundary_note)}</p><p>${MI.tag('verified')} <a href="${a.meta.url}" target="_blank" rel="noopener">TT Club list</a></p><p style="margin-top:8px">${MI.tag('none', 'boundaries')}</p>`; };
  MI.floatFor = (box, m, kinds = ['lane', 'choke', 'port']) => { const st = Object.fromEntries(['lane', 'choke', 'port'].map(k => [k, kinds.includes(k) && MI.state[k]])), h = m.area ? MI.areaPanel(m.area) : st.lane ? MI.lanePanel(st.lane) : st.choke ? MI.chokePanel(st.choke) : st.port ? MI.portPanel(st.port) : ''; const was = box.hidden; box.hidden = !h; box.innerHTML = h && h + `<p style="margin-top:12px">${m.area ? '' : MI.tag('sample')}</p><button type="button" class="x" aria-label="Close details">×</button>`; if (h) $('.x', box).onclick = () => { m.area = null; MI.set({ lane: null, choke: null, port: null }); }; if (h && was && !MI.calm()) box.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 180); };
  MI.pick = m => (type, id) => { m.area = type === 'area' ? id : null; MI.set({ lane: type === 'lane' ? id : null, choke: type === 'choke' ? id : null, port: type === 'port' ? id : null }); };

  const matrix = () => { const box = $('#matrix', el); K.bubbles(box, MI.trade.all(MI.state.weeks), { height: () => innerWidth > 1180 ? Math.max(190, box.clientHeight) : 380, selected: () => MI.state.lane, onpick: id => MI.set({ lane: MI.state.lane === id ? null : id, choke: null, port: null }) }); };
  const select = () => { const on = MI.state.lane; $('#lane-pick', el).value = on || ''; map.follow(); MI.floatFor($('.float', el), map); matrix(); };

  MI.views.overview = {
    title: 'Overview',
    render(root) {
      el = root; root.className = 'view fit stage';
      root.innerHTML = `<section class="stagemap" aria-label="Global trade map"><div id="omap"></div></section>
      <div class="left"><h1>What matters <em>this week</em></h1><p>${MI.tag('sample')}</p><div class="sigs"></div></div><div class="float" hidden></div>
      <section class="card glass right"><header><h3>Growth against risk</h3>${MI.tag('sample')}<label class="sr" for="lane-pick">Highlight a trade lane</label><select id="lane-pick" style="width:100%"><option value="">All trade lanes</option>${MI.trade.lanes().map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></header>${K.legend(['Asia', 'Europe', 'Americas', 'Middle East', 'Africa'].map(r => [r, MI.regionColor(r)]))}<div class="plot" id="matrix" ></div><p class="sub">Bubble size shows volume. Colour shows region.</p></section><div class="kpis glass"></div>`;
      map = new MI.Map($('#omap', el), { layers: ['volume', 'growth', 'choke', 'ports', 'routes', 'areas'], off: ['ports', 'routes', 'areas'], center: [28, 17], pad: [330, 90, 366, 150], label: 'World map of trade lanes, chokepoints and ports. Use the trade lane list to select a lane by keyboard.', onpick: (t, id) => MI.pick(map)(t, id) });
      $('.left', el).onclick = e => { const b = e.target.closest('[data-go]'); if (b) MI.go(...b.dataset.go.split('#')); };
      $('#lane-pick', el).onchange = e => MI.set({ lane: e.target.value || null, choke: null, port: null });
      new ResizeObserver(([e]) => root.style.setProperty('--kh', (Math.round(e.target.offsetHeight) + 'px')) || map.draw()).observe($('.kpis', el));
      kpis(true); signals(); matrix(); let tall = 0; new ResizeObserver(([e]) => { const h = Math.round(e.contentRect.height); if (h && h !== tall) { tall = h; matrix(); } }).observe($('#matrix', el));
    },
    update() { kpis(); signals(); select(); }, select
  };
}
