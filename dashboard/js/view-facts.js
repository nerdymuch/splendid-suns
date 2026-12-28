// Sections built only from UNCTAD Data Hub files. Used inside the Congestion & Risk and Fleet & Trade pages.
{
  const { $, $$, esc, fmt: F, chart: K } = MI, U = MI.store.unctad, C = MI.C, memo = new Map();
  const nums = s => { if (!s) return null; if (!memo.has(s)) memo.set(s, s.split(',').map(x => x === '' ? null : +x)); return memo.get(s); };
  const econ = c => U.econ[c], val = (c, k, back = 0) => { const a = nums(econ(c)[k]); return a ? a[a.length - 1 - back] ?? null : null; };
  const country = c => c.length === 3, codes = Object.keys(U.econ).filter(country), port = c => U.ports.find(p => p.code === c), siteCode = id => (U.ports.find(p => p.site === id) || {}).code;
  const QD = U.quarters.map(q => new Date(+q.slice(0, 4), (q[6] - 1) * 3, 1)), years = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => new Date(a + i, 0, 1));
  const quarter = d => `Q${d.getMonth() / 3 + 1} ${d.getFullYear()}`, year = d => String(d.getFullYear()), lastQ = quarter(QD[QD.length - 1]);
  const ch = (a, b) => a == null || !b ? null : MI.change(a, b), pc = (v, d = 0) => v == null ? 'n/a' : F.pct(v, d);
  const teu = v => v == null ? 'n/a' : v >= 1000 ? F.n(v / 1000, 1) + 'M' : F.n(v) + 'K', mt = v => v == null ? 'n/a' : F.n(v, v < 10 ? 1 : 0), gt = v => v == null ? 'n/a' : v >= 1000 ? F.n(v / 1000, 1) + 'M' : F.n(v, v < 10 ? 1 : 0) + 'K';
  const TAG = d => MI.tag('verified', d || 'UNCTAD'), by = f => (a, b) => f(b) - f(a);
  const src = ids => `<p class="sub" style="margin-top:8px">Source: UNCTAD Data Hub, ${ids.map(i => { const s = U.meta.sets.find(x => x.id === i); return `${esc(s.name.toLowerCase())} (${esc(s.period)})`; }).join('; ')}. <a href="#sources">Check the files</a></p>`;
  const opts = (list, name) => list.slice().sort((a, b) => name(a).localeCompare(name(b))).map(c => `<option value="${c}">${esc(name(c))}</option>`).join('');
  const en = c => econ(c).name, pn = c => port(c).name;
  const pick = (id, label, html) => `<label class="sr" for="${id}">${label}</label><select id="${id}">${html}</select>`;
  const seg = (id, a, cur, label) => `<div class="seg" id="${id}" role="group" aria-label="${label}">${a.map(x => `<button type="button" data-x="${x[0]}" aria-pressed="${x[0] === cur}">${x[1]}</button>`).join('')}</div>`;
  const onSeg = (el, id, f) => { $('#' + id, el).onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; $$(`#${id} button`, el).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.x); }; };
  const line = (el, series, labels, when, unit, fmt, label, height = 280) => K.line(el, { series, labels, zero: true, height, unit, fmt, tick: when === quarter ? year : when, when, label });
  const table = (box, head, labels, when, series, fmt) => { const was = $('details', box)?.open; box.innerHTML = K.table([head, ...series.map(s => s.name)], labels.map((d, i) => [when(d), ...series.map(s => fmt(s.values[i]))]).reverse()); if (was) $('details', box).open = true; };
  const sortHead = (cols, s) => `<thead><tr>${cols.map(c => `<th class="${c[2] ? 'num' : ''}" ${s[0] === c[0] ? `aria-sort="${s[1] > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-s="${c[0]}">${c[1]}${s[0] === c[0] ? s[1] > 0 ? ' ↑' : ' ↓' : ''}</button></th>`).join('')}</tr></thead>`;

  // ---- Ports ----
  let pa = 'AEJEA', pb = 'SGSIN', type = 0, psort = ['now', -1], pq = '', P, W;
  const portRow = p => { const v = nums(p.v), n = v.length - 1; return { p, name: p.name, country: p.country, now: v[n], yr: ch(v[n], v[n - 4]), base: ch(v[n], v[U.quarters.indexOf('2023Q01')]) }; };
  const portLine = () => {
    const two = pb && pb !== pa, s = [{ name: pn(pa), color: C.main, values: nums(port(pa).v) }]; if (two) s.push({ name: pn(pb), color: C.violet, values: nums(port(pb).v) });
    $('#pf-a', P).value = pa; $('#pf-b', P).value = two ? pb : ''; $('#pf-title', P).textContent = `How well connected is ${pn(pa)}?`; $('#pf-leg', P).innerHTML = two ? K.legend(s.map(x => [x.name, x.color, 'line'])) : '';
    line($('#pf-line', P), s, QD, quarter, '', v => F.n(v), `Connectivity index of ${s.map(x => x.name).join(' and ')} since 2006`); table($('#pf-table', P), 'Quarter', QD, quarter, s, v => F.n(v));
    const r = portRow(port(pa)); $('#pf-note', P).textContent = `${pn(pa)} scored ${F.n(r.now)} in ${lastQ}, ${pc(r.yr)} on a year earlier. The average port scored 100 in the first quarter of 2023.`;
  };
  const portTime = () => {
    const k = 'time' + type, rows = Object.keys(U.econ).filter(c => econ(c)[k] && val(c, k) != null).map(c => ({ c, v: val(c, k), was: nums(econ(c)[k])[0] })).sort(by(r => r.v));
    K.bars($('#pf-time', P), rows.map(r => ({ id: r.c, name: en(r.c), bars: [{ v: r.v, color: r.c === '0000' ? C.amber : C.main, text: F.n(r.v, 2) + ' days', name: 'Median in 2023' }], tip: `<div>${r.was == null ? 'No 2018 figure' : `${F.n(r.was, 2)} days in 2018`}</div>` })));
    if (!rows.length) $('#pf-time', P).innerHTML = '<p class="sub">UNCTAD gives no time in port for this ship type in 2023.</p>';
  };
  const portTable = () => {
    const rows = U.ports.map(portRow).filter(r => (r.name + r.country).toLowerCase().includes(pq.toLowerCase())).sort((a, b) => { const x = a[psort[0]], y = b[psort[0]]; return (typeof x === 'string' ? x.localeCompare(y) : (x ?? -1e9) - (y ?? -1e9)) * psort[1]; });
    $('#pf-all', P).innerHTML = sortHead([['name', 'Port'], ['country', 'Country'], ['now', `Index, ${lastQ}`, 1], ['yr', 'On a year ago', 1], ['base', 'Since Q1 2023', 1]], psort) + `<tbody>${rows.map(r => `<tr data-id="${r.p.code}" class="${r.p.code === pa ? 'on' : ''}"><td><button type="button" class="open">${esc(r.name)}</button></td><td>${esc(r.country)}</td><td class="num">${F.n(r.now)}</td><td class="num">${pc(r.yr)}</td><td class="num">${pc(r.base)}</td></tr>`).join('') || '<tr><td colspan="5">No port matches that search.</td></tr>'}</tbody>`;
  };
  const portHTML = `<section class="block" id="port-facts"><div class="head"><h2>Port connectivity and time in port</h2>${TAG()}<p>The connectivity index is higher when a port has more container services, larger ships and more direct links.</p></div><div class="grid"><div class="card s7 full"><header><h3 id="pf-title"></h3></header><div class="tools">${pick('pf-a', 'Port', opts(U.ports.map(p => p.code), pn))}${pick('pf-b', 'Compare with', '<option value="">No comparison</option>' + opts(U.ports.map(p => p.code), pn))}</div><div id="pf-leg"></div><div class="plot" id="pf-line"></div><p class="sub" id="pf-note" style="margin-top:8px"></p><div id="pf-table"></div></div>
    <div class="card s5 full"><header><h3>Median time in port, 2023</h3></header><div class="tools">${pick('pf-type', 'Ship type', U.types.slice(0, 7).map((t, i) => `<option value="${i}">${t}</option>`).join(''))}</div><div id="pf-time" class="vscroll"></div><p class="sub" style="margin-top:8px">UNCTAD publishes this for 22 countries and the world. The latest year in the file is 2023.</p></div>
    <div class="card s12 full"><header><h3>${U.ports.length} ports compared</h3></header><div class="tools"><label class="sr" for="pf-q">Search ports</label><input type="search" id="pf-q" placeholder="Search port or country"></div><div class="scroll vscroll"><table id="pf-all" style="min-width:620px"></table></div><p class="sub" style="margin-top:8px">The ports tracked on this site, plus the 60 best connected in ${lastQ}. Select a row to see its history.</p>${src(['PLSCI', 'PortCalls'])}</div></div></section>`;

  // ---- World shipping, on Fleet & Trade ----
  let sc = '0000', dir = 'loaded', yard = 'built', ca = '156', cb = '784', cc = '156';
  const traders = [...Object.keys(U.econ).filter(c => !country(c)), ...codes.filter(c => val(c, 'sea0') > 0 || val(c, 'sea4') > 0)], liner = codes.filter(c => val(c, 'lsci') != null), profile = codes.filter(c => ['lsci', 'teu', 'built', 'scrap', 'calls0'].some(k => val(c, k) != null) || val(c, 'sea0') >= 1 || val(c, 'sea4') >= 1);
  const tradeOpts = () => traders.filter(c => !country(c)).sort().map(c => `<option value="${c}">${esc(en(c))}</option>`).join('') + opts(traders.filter(country), en);
  const sea = () => {
    const o = dir === 'loaded' ? 0 : 4, Y = years(2000, 2024), none = Y.map(() => null), s = [['Dry cargo', C.main, 3], ['Crude oil', C.violet, 1], ['Other tanker cargo', C.amber, 2]].map(x => ({ name: x[0], color: x[1], values: nums(econ(sc)['sea' + (o + x[2])]) || none }));
    $('#se-c', W).value = sc; $('#se-title', W).textContent = `${en(sc)}: cargo ${dir}, million tonnes`;
    line($('#se-line', W), s, Y, year, 'million tonnes', mt, `Seaborne cargo ${dir}, ${en(sc)}, 2000 to 2024`); table($('#se-table', W), 'Year', Y, year, s, mt);
    const t = val(sc, 'sea' + o), n = econ(sc)[o ? 'noteD' : 'noteL']; $('#se-note', W).textContent = `${mt(t)} million tonnes ${dir} in 2024, ${pc(ch(t, val(sc, 'sea' + o, 1)), 1)} on 2023.` + (n == null ? '' : n >= 3 ? ' UNCTAD marks this figure as mostly estimated.' : n === 1 ? '' : ' UNCTAD worked this figure out mostly from what trading partners reported.');
    const top = codes.map(c => ({ c, v: val(c, 'sea' + o) })).filter(r => r.v).sort(by(r => r.v)).slice(0, 10);
    $('#se-top-h', W).textContent = `Top 10 countries by cargo ${dir}, 2024`; K.bars($('#se-top', W), top.map(r => ({ id: r.c, name: en(r.c), on: r.c === sc, bars: [{ v: r.v, color: C.main, text: mt(r.v), name: 'Million tonnes' }] })), { onpick: c => { sc = sc === c ? '0000' : c; sea(); } });
  };
  const YARD = { built: ['156', '410', '392'], scrap: ['156', '356', '050', '792', '586'] }, YC = { 156: C.main, 410: C.violet, 392: C.amber, 356: C.violet, '050': C.amber, 792: C.pink, 586: C.sky };
  const yards = () => {
    const Y = years(2014, 2025), world = nums(econ('0000')[yard]), list = YARD[yard], s = list.map(c => ({ name: en(c), color: YC[c], values: nums(econ(c)[yard]) })), word = yard === 'built' ? 'built' : 'recycled';
    s.push({ name: 'All others', color: C.slate, values: world.map((v, i) => v - MI.sum(list.map(c => nums(econ(c)[yard])[i] || 0))) });
    $('#sy-title', W).textContent = `Ships ${word}, million gross tonnes a year`; $('#sy-leg', W).innerHTML = K.legend(s.map(x => [x.name, x.color, 'line'])); const f = v => v == null ? 'n/a' : F.n(v / 1000, v < 1000 ? 2 : 1);
    K.line($('#sy-line', W), { series: s, labels: Y, zero: true, height: 280, unit: 'million GT', fmt: f, axis: v => F.n(v / 1000), tick: year, when: year, label: `Gross tonnage ${word} by country, 2014 to 2025` }); table($('#sy-table', W), 'Year', Y, year, s, f);
    const w = world[11]; $('#sy-note', W).textContent = `The world ${word} ${F.n(w / 1000, 1)} million gross tonnes in 2025, ${pc(ch(w, world[10]))} on 2024. Gross tonnage measures a ship’s inside volume, not its cargo.`;
    $('#sy-top-h', W).textContent = `Share of tonnage ${word}, 2025`; K.bars($('#sy-top', W), codes.map(c => ({ c, v: val(c, yard) })).filter(r => r.v).sort(by(r => r.v)).slice(0, 8).map(r => ({ id: r.c, name: en(r.c), bars: [{ v: r.v / w * 100, color: C.main, text: F.n(r.v / w * 100, 1) + '%', name: 'Share', tip: `${F.n(r.v / w * 100, 1)}%, ${gt(r.v)} GT` }] })));
  };
  const links = () => {
    const two = cb && cb !== ca, s = [{ name: en(ca), color: C.main, values: nums(econ(ca).lsci) }]; if (two) s.push({ name: en(cb), color: C.violet, values: nums(econ(cb).lsci) });
    $('#cn-a', W).value = ca; $('#cn-b', W).value = two ? cb : ''; $('#cn-leg', W).innerHTML = two ? K.legend(s.map(x => [x.name, x.color, 'line'])) : '';
    line($('#cn-line', W), s, QD, quarter, '', v => F.n(v), `Liner connectivity of ${s.map(x => x.name).join(' and ')} since 2006`); table($('#cn-table', W), 'Quarter', QD, quarter, s, v => F.n(v));
    $('#cn-note', W).textContent = `${en(ca)} scored ${F.n(val(ca, 'lsci'))} in ${lastQ}, ${pc(ch(val(ca, 'lsci'), val(ca, 'lsci', 4)))} on a year earlier. The average country scored 100 in the first quarter of 2023.`;
    K.bars($('#cn-lanes', W), MI.trade.lanes().map(l => ({ l, v: nums(U.lanes[l.id].v) })).sort(by(r => r.v[20])).map(r => ({ id: r.l.id, name: r.l.name, sub: MI.facts.pair(r.l.id), on: MI.state.lane === r.l.id, bars: [{ v: r.v[20], color: C.main, text: F.n(r.v[20], 2), name: 'Q1 2026' }, { v: r.v[19], color: C.slate, text: F.n(r.v[19], 2), name: 'Q1 2025' }] })), { onpick: id => MI.set({ lane: MI.state.lane === id ? null : id, choke: null, port: null }) });
  };
  const card = () => {
    const w = k => val('0000', k), share = (v, k) => v != null && w(k) ? F.n(v / w(k) * 100, v / w(k) < .01 ? 2 : 1) + '%' : 'n/a', row = (n, k, when, f, back = 1, noShare) => { const v = val(cc, k); return `<tr><td>${n}</td><td>${when}</td><td class="num">${f(v)}</td><td class="num">${pc(ch(v, val(cc, k, back)))}</td><td class="num">${noShare ? 'n/a' : share(v, k)}</td></tr>`; };
    $('#cp-c', W).value = cc; $('#cp-title', W).textContent = en(cc);
    $('#cp-table', W).innerHTML = `<thead><tr><th>Measure</th><th>Period</th><th class="num">Value</th><th class="num">On a year ago</th><th class="num">World share</th></tr></thead><tbody>${row('Liner connectivity index', 'lsci', lastQ, v => F.n(v), 4, 1)}${row('Container port throughput, TEU', 'teu', '2024', teu)}${row('Cargo loaded, million tonnes', 'sea0', '2024', mt)}${row('Cargo discharged, million tonnes', 'sea4', '2024', mt)}${row('Port calls, all ships', 'calls0', '2023', v => F.n(v), 1, 1)}${row('Port calls, container ships', 'calls1', '2023', v => F.n(v), 1, 1)}${row('Median time in port, days', 'time0', '2023', v => F.n(v, 2), 1, 1)}${row('Ships built, gross tonnes', 'built', '2025', gt)}${row('Ships recycled, gross tonnes', 'scrap', '2025', gt)}</tbody>`;
    const a = econ(cc).links; if (a) K.bars($('#cp-links', W), a.map(x => ({ id: x[0], name: en(x[0]), bars: [{ v: x[1], color: C.main, text: F.n(x[1], 2), name: 'Q1 2026' }] })), { onpick: c => { cc = c; card(); } }); else { $('#cp-links', W).onclick = null; $('#cp-links', W).innerHTML = '<p class="sub">No direct link figures for this country.</p>'; }
  };
  const PW = () => MI.store.traffic.meta;
  const worldHTML = () => `<section class="block" id="seaborne-trade"><div class="head"><h2>World seaborne trade</h2>${TAG()}<p>All cargo carried by sea, by weight. The container lanes above are separate sample figures.</p></div><div class="grid"><div class="card s8 full"><header><h3 id="se-title"></h3></header><div class="tools">${pick('se-c', 'Country or region', tradeOpts())}${seg('se-dir', [['loaded', 'Loaded'], ['discharged', 'Discharged']], dir, 'Direction')}</div>${K.legend([['Dry cargo', C.main, 'line'], ['Crude oil', C.violet, 'line'], ['Other tanker cargo', C.amber, 'line']])}<div class="plot" id="se-line"></div><p class="sub" id="se-note" style="margin-top:8px"></p><div id="se-table"></div></div><div class="card s4 full"><header><h3 id="se-top-h"></h3></header><div id="se-top"></div>${src(['SeaborneTrade'])}</div></div></section>
    <section class="block" id="shipbuilding"><div class="head"><h2>Shipbuilding and recycling</h2>${TAG()}<p>Where ships are built, and where they are taken apart.</p></div><div class="grid"><div class="card s8 full"><header><h3 id="sy-title"></h3></header><div class="tools">${seg('sy-k', [['built', 'Built'], ['scrap', 'Recycled']], yard, 'Built or recycled')}</div><div id="sy-leg"></div><div class="plot" id="sy-line"></div><p class="sub" id="sy-note" style="margin-top:8px"></p><div id="sy-table"></div></div><div class="card s4 full"><header><h3 id="sy-top-h"></h3></header><div id="sy-top"></div>${src(['ShipBuilding', 'ShipScrapping'])}</div></div></section>
    <section class="block" id="connectivity"><div class="head"><h2>Container shipping connections</h2>${TAG()}<p>How well countries are linked by scheduled container ships.</p></div><div class="grid"><div class="card s7 full"><header><h3>Country connectivity index</h3></header><div class="tools">${pick('cn-a', 'Country', opts(liner, en))}${pick('cn-b', 'Compare with', '<option value="">No comparison</option>' + opts(liner, en))}</div><div id="cn-leg"></div><div class="plot" id="cn-line"></div><p class="sub" id="cn-note" style="margin-top:8px"></p><div id="cn-table"></div></div><div class="card s5 full"><header><h3>Direct links on your trade lanes</h3></header>${K.legend([['Q1 2026', C.main], ['Q1 2025', C.slate]])}<div id="cn-lanes"></div><p class="sub" style="margin-top:8px">The index runs from 0 to 1 for each lane’s start and end countries, not the whole lane.</p>${src(['LSCI', 'LSBCI'])}</div></div></section>
    <section class="block" id="country-profile"><div class="head"><h2>Country profile</h2>${TAG()}<p>Every UNCTAD figure on this site for one country.</p></div><div class="grid"><div class="card s8 full"><header><h3 id="cp-title"></h3></header><div class="tools">${pick('cp-c', 'Country', opts(profile, en))}</div><div class="scroll"><table id="cp-table" style="min-width:600px"></table></div><p class="sub" style="margin-top:8px">“n/a” means UNCTAD gives no figure, or that a share does not apply.</p></div><div class="card s4 full"><header><h3>Best direct container links, Q1 2026</h3></header><div id="cp-links"></div>${src(['PortCallsArrivals', 'ContPortThroughput'])}</div></div></section>
    <section class="block" id="sources"><div class="head"><h2>Check the sources</h2>${MI.tag('verified')}<p>Download the original files and compare them with this site.</p></div><div class="card"><div class="scroll"><table style="min-width:720px"><thead><tr><th>Dataset</th><th>Publisher</th><th>Period</th><th>Original file</th><th>File fingerprint</th></tr></thead><tbody>${U.meta.sets.map(s => `<tr><td>${esc(s.name)}</td><td>UNCTAD</td><td>${esc(s.period)}</td><td><a href="${s.url}" rel="noopener">US_${s.id}</a></td><td><code title="SHA-256: ${s.sha256}">${s.sha256.slice(0, 12)}…</code></td></tr>`).join('')}<tr><td>Daily chokepoint transits</td><td>IMF PortWatch</td><td>1 Jan 2019 to 13 Dec 2026</td><td><a href="${PW().copy_url}" target="_blank" rel="noopener">DataHub copy</a></td><td>n/a</td></tr>${MI.freight.all().map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.source)}</td><td>${esc(s.period)}</td><td><a href="${s.file}" target="_blank" rel="noopener">GitHub copy</a></td><td>n/a</td></tr>`).join('')}</tbody></table></div><p class="sub" style="margin-top:10px">On 26 December 2026 all nine UNCTAD files used here were identical to the ones UNCTAD publishes. The fingerprint is the start of each file’s SHA-256 code; hover to see all of it. UNCTAD updates its files, so a newer download can differ. Figures are rounded for display.</p><p class="sub">Freight rates come from a <a href="${MI.store.market.meta.url}" target="_blank" rel="noopener">public collection on GitHub</a>, not directly from the publishers. A sample of figures was checked against Drewry, Fearnleys and news reports on 28 December 2026, and all matched. Rights stay with each publisher.</p><p class="sub">Source: United Nations Trade and Development (UNCTAD) Data Hub, <a href="https://creativecommons.org/licenses/by/3.0/igo/" target="_blank" rel="noopener">CC BY 3.0 IGO</a>. UNCTAD does not endorse this site. Country names follow UNCTAD, with some shortened.</p></div></section>`;

  MI.facts = {
    nums, val, port, siteCode, lastQ, name: en, profiles: () => profile,
    pair: id => `${en(U.lanes[id].a)} to ${en(U.lanes[id].b)}`, lane: (id, back = 0) => { const v = nums(U.lanes[id].v); return v[v.length - 1 - back]; },
    portNow: id => { const c = siteCode(id); return c ? portRow(port(c)) : null; },
    portHTML,
    ports(root) {
      P = root; $('#pf-a', P).onchange = e => { pa = e.target.value; portLine(); portTable(); }; $('#pf-b', P).onchange = e => { pb = e.target.value; portLine(); }; $('#pf-type', P).onchange = e => { type = +e.target.value; portTime(); }; $('#pf-q', P).oninput = e => { pq = e.target.value; portTable(); };
      $('#pf-all', P).onclick = e => { const b = e.target.closest('[data-s]'), r = e.target.closest('[data-id]'); if (b) { const k = b.dataset.s; if (psort[0] === k) psort[1] *= -1; else psort = [k, k === 'name' || k === 'country' ? 1 : -1]; portTable(); } else if (r) { pa = r.dataset.id; portLine(); portTable(); } };
      portLine(); portTime(); portTable();
    },
    selectPort(id) { const c = id && siteCode(id); if (!c || !P || c === pa) return; pa = c; portLine(); portTable(); },
    worldHTML,
    world(root) {
      W = root; $('#se-c', W).onchange = e => { sc = e.target.value; sea(); }; onSeg(W, 'se-dir', v => { dir = v; sea(); }); onSeg(W, 'sy-k', v => { yard = v; yards(); });
      $('#cn-a', W).onchange = e => { ca = e.target.value; links(); }; $('#cn-b', W).onchange = e => { cb = e.target.value; links(); }; $('#cp-c', W).onchange = e => { cc = e.target.value; card(); };
      sea(); yards(); links(); card();
    },
    lanes: () => W && links(),
    show(c) { cc = c; if (W) card(); MI.go('fleet-trade', 'country-profile'); }
  };
}
