// Shell: navigation, search, reporting period, alerts and freshness
{
  const { $, $$, esc, fmt: F } = MI, S = MI.store, ORDER = ['overview', 'weekly-brief', 'congestion-risk', 'fleet-trade', 'emissions-esg'], drawn = {}, stale = {};
  // Anchors inside a section, so links and search can jump to them
  const HOME = { 'live-vessels': 'weekly-brief', ais: 'weekly-brief', 'ship-recycling': 'fleet-trade', 'intelligence-brief': 'weekly-brief', 'diversion-calculator': 'congestion-risk', 'risk-map': 'congestion-risk', 'chokepoint-traffic': 'congestion-risk', 'chokepoint-history': 'congestion-risk', 'risk-register': 'congestion-risk', 'port-congestion': 'congestion-risk', freight: 'fleet-trade', 'trade-growth': 'fleet-trade', 'fleet-supply': 'fleet-trade', valuations: 'fleet-trade', 'port-facts': 'congestion-risk', 'seaborne-trade': 'fleet-trade', shipbuilding: 'fleet-trade', connectivity: 'fleet-trade', 'country-profile': 'fleet-trade', sources: 'fleet-trade', 'voyage-emissions': 'emissions-esg', 'cii-timeline': 'emissions-esg', regulations: 'emissions-esg' };
  let cur;
  const show = (id, anchor) => {
    const v = MI.views[id], box = $('#v-' + id), change = cur !== id; cur = id; MI.tip(); close();
    ORDER.forEach(k => { $('#v-' + k).hidden = k !== id; const a = $(`.nav [href="#${k}"]`); k === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    if (!drawn[id]) { drawn[id] = 1; v.render(box); frame(id, box); v.select(); } else if (stale[id]) v.update();
    stale[id] = 0; if (change && !MI.calm()) box.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 220);
    const t = anchor && document.getElementById(anchor); if (t) t.scrollIntoView({ block: 'start' }); else if (change) scrollTo(0, 0);
  };
  // Page title and jump links for the longer sections
  const PAGES = {
    'weekly-brief': ['Weekly <em>brief</em>', 'What the data means this week, and what to do about it.', []],
    'congestion-risk': ['Congestion <em>and risk</em>', 'Price a diversion, see where disruption is building and check port delays.', [['diversion-calculator', 'Suez or Cape'], ['risk-map', 'Risk map'], ['chokepoint-traffic', 'Traffic'], ['chokepoint-history', 'History'], ['risk-register', 'Register'], ['port-congestion', 'Ports'], ['port-facts', 'Port facts']]],
    'fleet-trade': ['Fleet, valuations <em>and trade</em>', 'Follow freight rates, recycling prices, ship values and trade lanes.', [['freight', 'Freight'], ['ship-recycling', 'Ship recycling'], ['trade-growth', 'Trade lanes'], ['fleet-supply', 'Fleet and orders'], ['valuations', 'Vessel values'], ['seaborne-trade', 'Seaborne trade'], ['shipbuilding', 'Shipbuilding'], ['connectivity', 'Connections'], ['country-profile', 'Countries'], ['sources', 'Sources']]],
    'emissions-esg': ['Emissions <em>and ESG</em>', 'See what a voyage emits and which rules apply to it.', [['voyage-emissions', 'Voyage emissions'], ['cii-timeline', 'CII timeline'], ['regulations', 'Regulations']]]
  };
  const frame = (id, box) => {
    const p = PAGES[id]; if (!p) return;
    box.insertAdjacentHTML('afterbegin', `<header class="page"><h1>${p[0]}</h1><p>${p[1]}</p></header>${p[2].length ? `<nav class="jump" aria-label="On this page">${p[2].map(x => `<a href="#${x[0]}"${x[0] === 'ship-recycling' ? ' class="hot"' : ''}>${x[1]}</a>`).join('')}</nav>` : ''}`); if (!p[2].length) return;
    const links = $$('.jump a', box), mark = () => { if (cur !== id) return; let on = 0; p[2].forEach((x, i) => { if (document.getElementById(x[0]).getBoundingClientRect().top < 220) on = i; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && scrollY > 0) on = links.length - 1; links.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    addEventListener('scroll', mark, { passive: true }); mark();
  };
  const scrolled = () => document.body.classList.toggle('scrolled', scrollY > 8); addEventListener('scroll', scrolled, { passive: true });
  const route = () => { const h = location.hash.slice(1); if (ORDER.includes(h)) show(h); else if (HOME[h]) show(HOME[h], h); else show(cur || 'overview'); };
  MI.go = (id, anchor) => { const h = '#' + (anchor || id); if (location.hash === h) route(); else location.hash = h; };
  addEventListener('hashchange', route);

  const pop = $('#pop'); let opener;
  const close = () => { pop.hidden = true; $('#bell').setAttribute('aria-expanded', false); $('#fresh').setAttribute('aria-expanded', false); if (opener) { opener.focus({ preventScroll: true }); opener = null; } };
  MI.pop = html => { opener = document.activeElement; pop.innerHTML = `<button type="button" class="x" aria-label="Close">×</button>${html}`; pop.hidden = false; $('.x', pop).onclick = close; $('.x', pop).focus(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) close(); }); document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('#bell,#fresh,.q')) { opener = null; close(); } });

  // Alerts come from threshold rules on the data
  const alerts = () => {
    const n = MI.state.weeks, out = [];
    MI.risk.points().map(c => ({ c, t: MI.risk.traffic(c, n) })).filter(x => x.t.change <= -40).sort((a, b) => a.t.change - b.t.change).forEach(({ c, t }) => out.push([`traffic-${c.id}`, `${c.name} traffic is down ${F.n(-t.change)}%`, `${F.n(t.now, 1)} recorded ships a day against ${F.n(t.base, 1)} in 2023. Alert level is a 40% fall.`, 'chokepoint-traffic']));
    MI.port.all().map(p => MI.facts.portNow(p.id)).filter(p => p && p.yr <= -20).forEach(p => out.push([`links-${p.p.code}`, `${p.name} port links are down ${F.n(-p.yr)}%`, `UNCTAD connectivity index ${F.n(p.now)} in ${MI.facts.lastQ}, against a year earlier. Alert level is a 20% fall.`, 'port-facts']));
    MI.freight.all().filter(s => Math.abs(MI.freight.move(s, n)) >= 10).forEach(s => out.push([`freight-${s.id}-${n}`, `${s.name} moved ${F.pct(MI.freight.move(s, n))}`, `Over the ${MI.periodName(n)}. Alert level is 10%. Published rate from ${s.source}.`, 'freight']));
    return out;
  };
  const badge = () => { const k = alerts().filter(a => !MI.state.seen.includes(a[0])).length; $('#bell em').hidden = !k; $('#bell em').textContent = k; $('#bell').setAttribute('aria-label', `Notifications, ${k} new`); };
  $('#bell').onclick = () => { if (!pop.hidden && $('#bell').getAttribute('aria-expanded') === 'true') return close(); const a = alerts(), seen = MI.state.seen; MI.pop(`<h2>Notifications</h2><p>All alerts use published figures: freight rates, IMF PortWatch and UNCTAD.</p><ul style="margin-top:10px">${a.map(x => `<li><a href="#${x[3]}"><b>${esc(x[1])}</b></a>${seen.includes(x[0]) ? '' : ' <small style="color:var(--hi)">New</small>'}<p>${esc(x[2])}</p></li>`).join('') || '<li>No alerts for this period.</li>'}</ul>`); $('#bell').setAttribute('aria-expanded', true); MI.state.seen = [...new Set([...seen, ...a.map(x => x[0])])].slice(-60); MI.save(); badge(); };
  $('#fresh').onclick = () => { if (!pop.hidden && $('#fresh').getAttribute('aria-expanded') === 'true') return close(); const d = F.date(MI.endDate()), r = (n, s, t) => `<li><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><b>${n}</b>${MI.tag(s)}</div><p>${t}</p></li>`; MI.pop(`<h2>Data availability</h2><ul>${[['Freight markets', 'verified', `Drewry, Baltic Exchange, Freightos and Fearnleys, weekly to ${d}. A saved copy, not live`], ['Trade lanes', 'sample', `Weekly, to ${d}`], ['Port congestion', 'sample', `Weekly, to ${d}`], ['Chokepoint traffic', 'verified', `IMF PortWatch via DataHub, weekly to ${F.date(MI.flow.end)}. A saved copy, not live`], ['Chokepoint risk scores', 'sample', 'Only the traffic part, 20% of each score, uses real figures'], ['Port and country connectivity', 'verified', `UNCTAD, to ${MI.facts.lastQ}`], ['Seaborne trade, port throughput', 'verified', 'UNCTAD, yearly to 2024'], ['Port calls and time in port', 'verified', 'UNCTAD, yearly to 2023'], ['Shipbuilding and recycling', 'verified', 'UNCTAD, yearly to 2025'], ['Fleet and orderbook', 'sample', `As of ${d}`], ['Regulations and CII factors', 'verified', 'IMO and European Commission, checked 23 Dec 2026'], ['Listed high-risk areas', 'verified', 'Names from JWLA-035, 16 Sep 2026. Boundaries not shown'], ['Coastlines', 'verified', 'Natural Earth, 1:110 million scale'], ['Vessel positions (AIS)', 'none', 'Needs a licensed provider'], ['Vessel values and asset markets', 'verified', 'Fearnleys, Star Asia, Xclusiv, Frelsea and Best Oasis, to 23 Dec 2026. Older history was not checked one by one. Not live'], ['AI service', 'none', 'The brief uses fixed rules instead']].map(x => r(...x)).join('')}</ul>`); $('#fresh').setAttribute('aria-expanded', true); };

  // Search
  const q = $('#search'), res = $('#sres'); let at = 0, found = [];
  const index = [...MI.trade.lanes().map(l => [l.name, 'Trade lane', () => { MI.set({ lane: l.id, choke: null, port: null }); MI.go('fleet-trade', 'trade-growth'); }]), ['Ship recycling', 'Section', () => MI.go('fleet-trade', 'ship-recycling')], ...MI.risk.points().map(c => [c.name, 'Chokepoint', () => { MI.set({ choke: c.id, lane: null, port: null }); MI.go('congestion-risk', 'risk-register'); }]), ...MI.flow.all().filter(p => !MI.flow.scored(p.id)).map(p => [p.name, 'Chokepoint', () => { MI.set({ choke: p.id, lane: null, port: null }); MI.go('congestion-risk', 'chokepoint-history'); }]), ...MI.port.all().map(p => [`${p.name}, ${p.country}`, 'Port', () => { MI.set({ port: p.id, lane: null, choke: null }); MI.go('congestion-risk', 'port-congestion'); }]), ...MI.facts.profiles().map(c => [MI.facts.name(c), 'Country', () => MI.facts.show(c)]), ...S.regulations.items.map(r => [r.name, 'Regulation', () => { MI.go('emissions-esg', 'regulations'); const d = $('#reg-' + r.id); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 60); } }])];
  const look = () => {
    const t = q.value.trim().toLowerCase(), c = MI.ais.classify(q.value); if (!t) { res.hidden = true; q.setAttribute('aria-expanded', false); return; }
    found = index.filter(x => (x[0] + ' ' + x[1]).toLowerCase().includes(t)).sort((a, b) => b[0].toLowerCase().startsWith(t) - a[0].toLowerCase().startsWith(t)).slice(0, 8);
    if (MI.ais.status().state === 'connected') found.push([`Vessel “${q.value.trim()}”`, 'Vessel', () => { MI.go('weekly-brief'); setTimeout(() => { const i = $('#ais-q'); i.value = c.value || ''; i.dispatchEvent(new Event('input')); }, 80); }]);
    at = Math.max(0, Math.min(at, found.length - 1)); res.innerHTML = (found.length ? '' : '<p>Nothing matches that search.</p>') + found.map((x, i) => `<button type="button" role="option" id="so${i}" data-i="${i}" class="${i === at ? 'cur' : ''}" aria-selected="${i === at}"><span>${esc(x[0])}</span><small>${x[1]}</small></button>`).join(''); res.hidden = false; q.setAttribute('aria-expanded', true); q.setAttribute('aria-activedescendant', 'so' + at);
  };
  const take = i => { const f = found[i]; if (!f) return; q.value = ''; res.hidden = true; q.blur(); f[2](); };
  q.oninput = () => { at = 0; look(); }; q.onfocus = look; q.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); at = (at + 1) % (found.length || 1); look(); } else if (e.key === 'ArrowUp') { e.preventDefault(); at = (at + found.length - 1) % (found.length || 1); look(); } else if (e.key === 'Enter' && !res.hidden) take(at); else if (e.key === 'Escape') { res.hidden = true; q.blur(); } };
  res.onpointerdown = e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b) take(+b.dataset.i); }; q.onblur = () => { res.hidden = true; };

  const per = $('#period'); per.value = MI.state.weeks; if (!per.value) { MI.state.weeks = 4; per.value = 4; }
  per.onchange = () => MI.set({ weeks: +per.value });
  MI.on('state:weeks', () => { ORDER.forEach(k => { stale[k] = 1; }); MI.views[cur].update(); stale[cur] = 0; badge(); });
  let queued; ['lane', 'choke', 'port'].forEach(k => MI.on('state:' + k, () => { if (queued) return; queued = 1; queueMicrotask(() => { queued = 0; ORDER.forEach(o => { if (o !== cur) stale[o] = 1; }); if (drawn[cur]) MI.views[cur].select(); }); }));
  MI.on('voyage', () => { stale['weekly-brief'] = 1; });
  badge(); MI.getVoyageReady = true;
  route();
}
