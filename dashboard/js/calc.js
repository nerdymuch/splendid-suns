// Calculation modules. No page code here, so each can be tested or reused alone.
{
  const S = MI.store, clamp = v => Math.max(0, Math.min(100, v));

  // ---- Chokepoint traffic (IMF PortWatch). Its last week can end before the sample data does. ----
  const T = S.traffic, tid = Object.fromEntries(T.points.map(p => [p.id, p])), [ty, tm, td] = T.meta.as_of.split('-').map(Number), END = new Date(ty, tm - 1, td), TONNES = 4;
  const yearOf = b => { const d = new Date(END); d.setDate(d.getDate() - b * 7); return d.getFullYear(); };
  // Weeks back to the same week of 2023
  const to2023 = b => b + 52 * (yearOf(b) - 2023);
  // One week's average per day. seg 0 to 3 is a ship type, 4 is thousand tonnes of cargo, and none is all ships
  const day = (p, b, seg) => { const at = i => p.week[i][p.week[i].length - 1 - b]; return seg === TONNES ? at(TONNES) : (seg == null ? at(0) + at(1) + at(2) + at(3) : at(seg)) / 7; };
  const weeks = (n, back) => Array.from({ length: n }, (_, i) => back + i);
  MI.flow = {
    TONNES, end: END, all: () => T.points, get: id => tid[id], scored: id => S.chokepoints.points.some(c => c.id === id),
    mean: (id, n, back = 0, seg) => MI.avg(weeks(n, back).map(b => day(tid[id], b, seg))),
    now(id, n, back = 0, seg) { const now = MI.flow.mean(id, n, back, seg), base = MI.avg(weeks(n, back).map(b => day(tid[id], to2023(b), seg))); return { now, base, change: MI.change(now, base) }; },
    months: () => T.points[0].month[0].map((_, i) => new Date(2019, i, 1)),
    monthly: (id, seg) => seg == null ? tid[id].month[0].map((_, i) => MI.sum([0, 1, 2, 3].map(k => tid[id].month[k][i]))) : tid[id].month[seg]
  };
  for (const c of S.chokepoints.points) { c.lon = tid[c.id].lon; c.lat = tid[c.id].lat; }

  // ---- Chokepoint risk ----
  MI.risk = {
    points: () => S.chokepoints.points,
    get: id => S.chokepoints.points.find(c => c.id === id),
    traffic: (c, n, back = 0, seg) => MI.flow.now(c.id, n, back, seg),
    // Lost traffic counts more than extra traffic, which only adds crowding
    parts(c, n, back = 0) { const ch = MI.risk.traffic(c, n, back).change; return { geopolitical: MI.avg(MI.slice(c.geopolitical, n, back)), security: c.security, traffic: clamp(ch < 0 ? -ch * 1.4 : ch * .6), weather: c.weather, infrastructure: c.infrastructure }; },
    score(c, n, back = 0) { const p = MI.risk.parts(c, n, back), w = S.chokepoints.weights; return MI.sum(Object.keys(w).map(k => p[k] * w[k])); },
    ranked: n => S.chokepoints.points.map(c => ({ c, score: MI.risk.score(c, n) })).sort((a, b) => b.score - a.score)
  };

  // ---- Trade lanes ----
  MI.trade = {
    lanes: () => S.trade.lanes, get: id => S.trade.lanes.find(l => l.id === id),
    teu: (l, n, back = 0) => MI.sum(MI.slice(l.weekly, n, back)) / 1000, // million TEU
    total: (n, back = 0) => MI.sum(S.trade.lanes.map(l => MI.trade.teu(l, n, back))),
    // Exposure: 60% worst chokepoint, 20% average chokepoint, 20% other operating risk
    exposure(l, n, back = 0) { const s = l.chokepoints.map(id => MI.risk.score(MI.risk.get(id), n, back)); return s.length ? .6 * Math.max(...s) + .2 * MI.avg(s) + .2 * l.operational_risk : .2 * l.operational_risk; },
    highRisk: (l, n, back = 0) => l.chokepoints.some(id => MI.risk.score(MI.risk.get(id), n, back) >= 50),
    highRiskShare: (n, back = 0) => MI.sum(S.trade.lanes.filter(l => MI.trade.highRisk(l, n, back)).map(l => MI.trade.teu(l, n, back))) / MI.trade.total(n, back) * 100,
    stats(l, n) { const now = MI.trade.teu(l, n), yr = MI.trade.teu(l, n, 52), prev = MI.trade.teu(l, n, n), e = MI.trade.exposure(l, n); return { l, now, yr, added: now - yr, yoy: MI.change(now, yr), prev: MI.change(now, prev), share: now / MI.trade.total(n) * 100, exposure: e, level: MI.level(e), high: MI.trade.highRisk(l, n) }; },
    all: n => S.trade.lanes.map(l => MI.trade.stats(l, n))
  };

  // ---- Ports ----
  MI.port = {
    all: () => S.ports.ports, get: id => S.ports.ports.find(p => p.id === id),
    wait: (p, n, back = 0) => MI.avg(MI.slice(p.wait, n, back)), turn: (p, n, back = 0) => MI.avg(MI.slice(p.turnaround, n, back)),
    average: (n, back = 0) => MI.avg(S.ports.ports.map(p => MI.port.wait(p, n, back))),
    // 50% waiting time (0 h = 100, 96 h = 0), 30% turnaround (12 h = 100, 96 h = 0), 20% trend (no change = 50)
    stats(p, n) { const wait = MI.port.wait(p, n), turn = MI.port.turn(p, n), change = MI.change(wait, MI.port.wait(p, n, n)), w = S.ports.weights; return { p, wait, turn, change, waiting: p.vessels_waiting, score: w.wait * clamp(100 - wait / 96 * 100) + w.turnaround * clamp(100 - (turn - 12) / 84 * 100) + w.trend * clamp(50 - change) }; },
    level: h => h >= 60 ? 'Critical' : h >= 42 ? 'High' : h >= 24 ? 'Moderate' : 'Low'
  };

  // ---- Freight ----
  MI.freight = {
    list: () => S.market.series, all: () => S.market.series.filter(s => s.main), // alerts and signals use the three main rates only, so one market is not reported twice
    get: id => S.market.series.find(s => s.id === id),
    last(s, back = 0) { let i = s.values.length - 1 - back; while (i > 0 && s.values[i] == null) i--; return s.values[i]; }, // a week with no published figure uses the one before it
    move: (s, n) => MI.change(MI.freight.last(s), MI.freight.last(s, n))
  };

  // ---- Fleet ----
  MI.fleet = { all: () => S.fleet.segments, ratio: s => s.orderbook / s.fleet * 100 };

  // ---- Sea routes: shortest path over the waypoint network ----
  const key = p => p.join(), nm = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 6880.13 * Math.asin(Math.sqrt(h)); };
  let G; const cache = {};
  const graph = () => { if (G) return G; G = {}; for (const ch of S.network.chains) for (let i = 1; i < ch.length; i++) { const a = ch[i - 1], b = ch[i], d = nm(a, b); (G[key(a)] = G[key(a)] || { p: a, e: [] }).e.push([key(b), d]); (G[key(b)] = G[key(b)] || { p: b, e: [] }).e.push([key(a), d]); } return G; };
  MI.route = (from, to, avoidSuez) => {
    const id = from + to + !!avoidSuez; if (cache[id]) return cache[id];
    const g = graph(), a = key(S.network.ends[from]), z = key(S.network.ends[to]), cut = S.network.suez_edge.map(key), dist = { [a]: 0 }, prev = {}, open = new Set([a]);
    while (open.size) { let u; for (const k of open) if (u === undefined || dist[k] < dist[u]) u = k; open.delete(u); if (u === z) break; for (const [v, d] of g[u].e) { if (avoidSuez && cut.includes(u) && cut.includes(v)) continue; if (dist[v] === undefined || dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; open.add(v); } } }
    const path = []; for (let k = z; k; k = prev[k]) path.unshift(g[k].p);
    const extra = (S.network.extra_nm[from] || 0) + (S.network.extra_nm[to] || 0);
    return cache[id] = { nm: dist[z] + extra, path, suez: path.some((p, i) => i && cut.includes(key(p)) && cut.includes(key(path[i - 1]))) };
  };

  // ---- Voyage economics and emissions ----
  // CO2 factors in tonnes per tonne of fuel: IMO resolution MEPC.364(79), section 2.2.1
  MI.FUELS = { hfo: ['Heavy fuel oil (HFO)', 3.114], lfo: ['Light fuel oil (LFO)', 3.151], mgo: ['Diesel or gas oil (MDO/MGO)', 3.206] };
  MI.COST = [['fuel', 'Bunker fuel', MI.C.main], ['time', 'Vessel time', MI.C.violet], ['toll', 'Canal toll', MI.C.amber], ['port', 'Port and other charges', MI.C.pink], ['carbon', 'EU carbon cost', MI.C.slate], ['war', 'War-risk premium', MI.C.sky]];
  const side = (v, k) => {
    const sail = v[k + '_nm'] / (v.speed * 24), idle = v['delay_' + k], days = sail + idle, laden = v.condition === 'ballast' ? v.ballast_fuel_pct / 100 : 1;
    const tonnes = sail * v.fuel_day * laden + idle * v.idle_day, co2 = tonnes * v.factor;
    const cost = { fuel: tonnes * v.fuel_price, time: days * v.hire, toll: k === 'suez' ? v.toll : 0, port: v['port_' + k], carbon: co2 * v.coverage / 100 * v.eua_eur * v.usd_per_eur, war: v.value_musd * 1e6 * v['war_' + k + '_pct'] / 100 };
    return { nm: v[k + '_nm'], sail, idle, days, tonnes, co2, cost, total: MI.sum(Object.values(cost)), sailCo2: sail * v.fuel_day * laden * v.factor, idleCo2: idle * v.idle_day * v.factor };
  };
  MI.voyage = {
    compute(v) { const suez = side(v, 'suez'), cape = side(v, 'cape'); return { suez, cape, cost: cape.total - suez.total, days: cape.days - suez.days, nm: cape.nm - suez.nm, tonnes: cape.tonnes - suez.tonnes, co2: cape.co2 - suez.co2, co2pct: MI.change(cape.co2, suez.co2), carbon: cape.cost.carbon - suez.cost.carbon, cheaper: cape.total < suez.total ? 'cape' : 'suez' }; },
    // The toll at which both routes cost the same
    breakEvenToll: (v, r) => v.toll + r.cost,
    distances: (from, to) => { const s = MI.route(from, to, false), c = MI.route(from, to, true); return { suez: Math.round(s.nm / 10) * 10, cape: Math.round(c.nm / 10) * 10, viaSuez: s.suez, paths: { suez: s.path, cape: c.path } }; },
    coverage: to => ({ EU: 50, UK: 0, US: 0 }[S.voyage.destinations.find(d => d[0] === to)[2]]),
    defaults() { const vs = S.voyage.vessels[0], m = S.voyage.market; const v = { from: 'shanghai', to: 'rotterdam', condition: 'laden', fuel: 'hfo', factor: 3.114, ...m }; return MI.voyage.applyRoute(MI.voyage.applyVessel(v, vs.id)); },
    applyVessel(v, id) { const s = S.voyage.vessels.find(x => x.id === id); return { ...v, vessel: id, capacity: s.capacity, speed: s.speed, fuel_day: s.fuel_day, idle_day: s.idle_day, hire: s.hire, value_musd: s.value_musd, toll: s.toll, port_suez: s.port_charges, port_cape: s.port_charges }; },
    applyRoute(v) { const d = MI.voyage.distances(v.from, v.to); return { ...v, suez_nm: d.suez, cape_nm: d.cape, coverage: MI.voyage.coverage(v.to) }; },
    invalid: v => Object.keys(v).filter(k => typeof MI.voyage.LIMITS[k] === 'object' && (!isFinite(v[k]) || v[k] === null || v[k] === '' || v[k] < MI.voyage.LIMITS[k][0] || v[k] > MI.voyage.LIMITS[k][1])),
    LIMITS: { suez_nm: [1, 40000], cape_nm: [1, 40000], speed: [1, 30], capacity: [1, 1e7], fuel_day: [0, 1000], idle_day: [0, 500], fuel_price: [0, 1e4], hire: [0, 1e7], toll: [0, 1e7], port_suez: [0, 1e8], port_cape: [0, 1e8], war_suez_pct: [0, 100], war_cape_pct: [0, 100], value_musd: [0, 1e5], eua_eur: [0, 1e4], usd_per_eur: [.1, 10], factor: [0, 10], coverage: [0, 100], delay_suez: [0, 365], delay_cape: [0, 365], ballast_fuel_pct: [1, 150] }
  };

  // ---- Weekly intelligence signals, always derived from the data ----
  // The most disrupted chokepoint is the one with the largest recorded fall in ships, not the highest sample score
  MI.signals = n => {
    const f = MI.max(MI.freight.all(), s => Math.abs(MI.freight.move(s, n))), top = MI.max(S.chokepoints.points.map(c => ({ c, t: MI.risk.traffic(c, n) })), x => -x.t.change), p = MI.max(MI.port.all(), x => MI.port.wait(x, n));
    return { freight: { s: f, move: MI.freight.move(f, n) }, choke: top, port: MI.port.stats(p, n) };
  };

  // ---- Rule-based briefing. Deterministic: the same data always gives the same text. ----
  MI.brief = n => {
    const F = MI.fmt, out = [], add = (cat, pri, headline, metric, why, impact, action, go, src = 'sample', when) => out.push({ cat, pri, headline, metric, why, impact, action, go, src, when });
    const sg = MI.signals(n), per = MI.periodName(n);
    const c = sg.choke.c, t = sg.choke.t, none = c.alternative.startsWith('None'); add('Geopolitical', t.change <= -40 ? 3 : 2, `${c.name} is the most disrupted chokepoint`, `${F.n(t.now, 1)} recorded ships a day, ${F.pct(t.change, 0)} from ${F.n(t.base, 1)} in the same weeks of 2023`, c.summary, none ? 'Cargo that needs this passage has no other sea route.' : 'Longer routings and less reliable schedules on lanes that use it.', none ? 'Check which cargoes and ships depend on it before fixing.' : `Price the alternative (${c.alternative}) before fixing.`, 'chokepoint-history', 'verified', `IMF PortWatch, to ${F.date(MI.flow.end)}`);
    if (MI.recycling) { const r = MI.recycling.lead(); add('Fleet strategy', 3, 'Recyclers are paying more for old ships', `$${F.n(r.now)} per tonne of ship weight for tankers in ${r.country}, ${F.pct(r.change, 0)} since ${F.date(r.from)}`, 'The recycling price sets the lowest value an old ship can have.', 'Selling an ageing ship for recycling brings in more than it did.', 'Compare the recycling price with the trading value of your oldest ships.', 'ship-recycling', 'verified', 'Best Oasis, week to 20 Nov 2026'); }
    const sz = MI.flow.now('suez', n), cp = MI.flow.now('cape', n); if (sz.change < -15 && cp.change > 15) add('Operational', 2, 'Many ships still sail round Africa instead of using Suez', `Suez ${F.pct(sz.change, 0)} and Cape of Good Hope ${F.pct(cp.change, 0)} against the same weeks of 2023`, 'DataHub, which publishes the figures, links the Red Sea fall to attacks on shipping since late 2023.', 'Longer voyages keep more ships busy for the same cargo.', 'Compare both routes in the calculator.', 'chokepoint-history', 'verified', `IMF PortWatch, to ${F.date(MI.flow.end)}`);
    const s = sg.freight.s, m = sg.freight.move; add('Commercial', Math.abs(m) >= 10 ? 3 : 2, `${s.name} ${m >= 0 ? 'rose' : 'fell'} the most`, `${F.pct(m)} over the ${per}, now ${F.n(MI.freight.last(s))} ${s.unit}`, 'Rates react first when the supply of ships tightens or loosens.', m >= 0 ? 'Charterers pay more on open positions. Owners gain on spot exposure.' : 'Owners on spot terms earn less. Charterers can wait on cover.', m >= 0 ? 'Charterers: review forward cover this week.' : 'Owners: test period cover against spot.', 'freight', 'verified', `${s.source}, week ending ${F.date(MI.endDate())}`);
    const p = sg.port; add('Operational', p.wait >= 60 ? 3 : 2, `${p.p.name} has the longest wait`, `${F.n(p.wait)} hours at anchorage, ${F.pct(p.change, 0)} on the previous period`, 'Waiting time burns charter days and breaks connections downstream.', 'Demurrage exposure and missed berth windows.', 'Confirm berth windows and consider slow steaming on approach.', 'congestion-risk');
    const L = MI.trade.all(n), exp = L.filter(x => x.high).sort((a, b) => b.now - a.now)[0]; if (exp) add('Geopolitical', 2, `${exp.l.name} carries the most trade through high-risk waters`, `${F.n(exp.now, 2)}M TEU, exposure ${F.n(exp.exposure)}/100`, `The lane passes ${exp.l.chokepoints.map(i => MI.risk.get(i).name).join(', ')}.`, 'A closure would remove this capacity at short notice.', 'Agree fallback routing and surcharge terms with carriers.', 'trade-growth');
    const g = MI.max(L, x => x.added); add('Commercial', 2, `${g.l.name} adds the most volume`, `${F.sign(g.added, 2)}M TEU on a year ago, ${F.pct(g.yoy)}`, 'Absolute growth shows where new ship capacity is needed.', 'Tighter space on this lane if capacity does not follow.', 'Review allocation on this lane first.', 'fleet-trade');
    const best = L.filter(x => x.exposure < 30 && x.yoy > 0).sort((a, b) => b.yoy - a.yoy)[0]; if (best) add('Commercial', 1, `${best.l.name} grows with low exposure`, `${F.pct(best.yoy)} growth, exposure ${F.n(best.exposure)}/100`, 'Growth without a high-risk chokepoint is easier to plan around.', 'A candidate for extra capacity.', 'Test demand depth before adding capacity.', 'trade-growth');
    const o = MI.max(MI.fleet.all(), MI.fleet.ratio); add('Fleet strategy', MI.fleet.ratio(o) >= 35 ? 3 : 2, `${o.name} have the largest orderbook for their size`, `${F.n(MI.fleet.ratio(o), 1)}% of the existing fleet on order`, 'New ships arrive whether or not demand grows.', 'Downward pressure on earnings as deliveries peak.', 'Stress-test earnings against the delivery schedule.', 'fleet-trade');
    if (MI.facts) {
      const N = MI.facts, d = MI.max(MI.port.all().map(p => N.portNow(p.id)).filter(Boolean), r => Math.abs(r.yr)); if (Math.abs(d.yr) >= 10) add('Operational', Math.abs(d.yr) >= 40 ? 3 : 2, `${d.name} ${d.yr < 0 ? 'lost' : 'gained'} the most container connections`, `Connectivity index ${F.n(d.now)} in ${N.lastQ}, ${F.pct(d.yr, 0)} on a year earlier`, 'The index counts container services, ship sizes and direct links at each tracked port.', d.yr < 0 ? 'Fewer direct services, so more cargo has to change ships elsewhere.' : 'More direct services to choose from.', 'Check current services before booking through this port.', 'port-facts', 'verified', `UNCTAD, ${N.lastQ}`);
      const w = N.val('0000', 'built'), cn = N.val('156', 'built'); add('Fleet strategy', 1, `China built ${F.n(cn / w * 100)}% of the world’s new ship tonnage`, `${F.n(cn / 1000, 1)} of ${F.n(w / 1000, 1)} million gross tonnes in 2025`, 'New ships depend on yards in very few countries.', 'Orders have few other places to go if one country’s yards are held up.', 'Check where the yards on your order list are.', 'shipbuilding', 'verified', 'UNCTAD, 2025');
    }
    const old = MI.max(MI.fleet.all(), x => x.age_pct[4]); add('Fleet strategy', 1, `${old.name} have the oldest ships`, `${old.age_pct[4]}% of capacity is 20 years or older`, 'Older ships face more survey cost and weaker efficiency ratings.', 'More recycling candidates and replacement demand.', 'Rank ships by next special survey date.', 'fleet-trade');
    const v = MI.voyage.compute(MI.voyageInputs || MI.voyage.defaults()); add('Environmental', v.co2pct >= 30 ? 2 : 1, `The Cape route adds ${F.n(v.co2)} tonnes of CO₂ on the current voyage`, `${F.pct(v.co2pct, 0)} against Suez, ${F.sign(v.days)} days`, 'Extra distance raises fuel use and the ship’s yearly carbon intensity total.', `EU carbon cost changes by ${F.usdSign(v.carbon)}.`, 'Compare slower speeds in the calculator.', 'emissions-esg');
    add('Regulatory', 2, 'Shipping pays for all covered emissions from the 2026 year', '100% of 2026 emissions, surrendered by 30 September 2027', 'The EU phase-in covered 40% of 2024 and 70% of 2025 emissions.', 'Carbon cost per voyage is higher than under the 2025 share.', 'Check that charter parties say who supplies allowances.', 'emissions-esg', 'verified');
    add('Regulatory', 1, 'Carbon intensity target tightens in January', '13.625% below 2019 in 2027, up from 11% in 2026', 'The factors to 2030 are set in IMO resolution MEPC.400(83).', 'Ships near a rating boundary may slip a band.', 'Re-run 2027 ratings with the new factor.', 'emissions-esg', 'verified');
    return out.sort((a, b) => b.pri - a.pri || (b.src === 'verified') - (a.src === 'verified'));
  };
}
