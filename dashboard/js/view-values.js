// Vessel values and asset markets: one panel, with a menu to choose what to see
{
  const { $, $$, esc, fmt: F, chart: K } = MI, V = () => MI.store.values, C = MI.C;
  const st = { view: 'newbuild', nb: 'vlcc', nspan: 120, sh: 'vlcc', hist: 'vlcc', hage: '5', hspan: 120, cmp: 'val', deal: 'all', dq: '', dsort: 'new', steel: 'India', pspan: 120, rec: 'Tanker', cv: 'vlcc', cbr: 's', price: null, life: 25, ldt: null, yard: 'India' };
  const VIEWS = [['newbuild', 'Newbuilding prices'], ['second', 'Second-hand values'], ['deals', 'Sale and purchase deals'], ['steel', 'Scrap steel prices'], ['history', 'Asset value history'], ['curve', 'Value by age']];
  const SPAN = { 12: '1 year', 60: '5 years', 120: '10 years', 0: 'All years' }, AGE = { 0: 'Ready-built resale', 5: '5 years old', 10: '10 years old', 15: '15 years old' }, BC = { f: C.main, s: C.amber, x: C.violet }, REC = { Tankers: 'Tanker', 'Dry bulk': 'Bulker', Containers: 'Container' };
  const mon = d => d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }), day = s => F.date(new Date(s + 'T00:00')), money = v => '$' + F.n(v, v % 1 ? (v * 10 % 1 ? 2 : 1) : 0) + 'M', no = f => x => x == null ? 'no figure' : f(x);
  const months = (n, end) => { const [y, m] = end.split('-').map(Number); return Array.from({ length: n }, (_, i) => new Date(y, m - 1 - (n - 1 - i), 1)); }, weeks = n => { const e = new Date(V().meta.week_end + 'T00:00'); return Array.from({ length: n }, (_, i) => { const d = new Date(e); d.setDate(d.getDate() - 7 * (n - 1 - i)); return d; }); };
  const first = v => v.find(x => x != null), last = v => v.filter(x => x != null).at(-1), firstAt = v => v.findIndex(x => x != null);
  const pad = (v, n) => n > v.length ? Array(n - v.length).fill(null).concat(v) : v.slice(v.length - n);
  const menu = (id, label, opts, cur) => { const o = a => a.map(x => `<option value="${x[0]}" ${String(x[0]) === String(cur) ? 'selected' : ''}>${esc(x[1])}</option>`).join(''); return `<label class="sr" for="${id}">${label}</label><select id="${id}">${Array.isArray(opts) ? o(opts) : Object.entries(opts).map(([g, a]) => `<optgroup label="${g}">${o(a)}</optgroup>`).join('')}</select>`; };
  const groups = a => a.reduce((o, x) => { (o[x.group] = o[x.group] || []).push([x.id, x.name]); return o; }, {}), spans = Object.entries(SPAN).sort((a, b) => (+a[0] || 1e9) - (+b[0] || 1e9));
  const head = (h, big, unit, note) => `<h3>${h}</h3>${big ? `<div style="flex-basis:100%"><b style="font-size:26px">${big}</b> <small>${unit}</small></div>` : ''}<p>${note}</p>`;
  let el; const put = (id, h) => { $('#' + id, el).innerHTML = h; }, plot = o => K.line($('#v-plot', el), { height: 320, tick: mon, when: mon, ...o });
  // Links a publisher's name to the report the figures came from
  const src = (who, text = who, last = true) => { const l = V().meta.files.find(f => f[1].startsWith(who))[3]; return `<a href="${(last ? l.at(-1) : l[0])[1]}" target="_blank" rel="noopener">${text}</a>`; };
  const OLD = 'Older figures come from a public archive and were not checked one by one.', FEARN = ok => `Source: ${src('Fearnleys')}, to 23 Dec 2026, via ${src('Fearnleys', 'a public collection on GitHub', false)}. Each point is the last figure of its month. Not live. ${ok ? 'The latest figure matches the Fearnleys report. ' + OLD : 'These figures come from a public archive and were not checked against a Fearnleys report.'}`;
  const FOOT = 'These are broker estimates, not completed sales.';

  const DRAW = {
    newbuild: {
      tools: () => menu('vt', 'Ship type', groups(V().newbuild), st.nb) + menu('vn', 'History', spans, st.nspan),
      ok: () => V().newbuild.find(x => x.id === st.nb).ok,
      draw() {
        const s = V().newbuild.find(x => x.id === st.nb), n = st.nspan ? Math.min(st.nspan + 1, s.v.length) : s.v.length, v = s.v.slice(-n), L = months(n, V().meta.month_end), now = last(v), q = V().history.find(x => x.id === s.id)?.ages[5], five = q && last(q.b?.at(-1) != null ? q.b : q.j), gap = five && five - now;
        put('v-head', head(`New ${esc(s.name)}, price to order`, money(now), `per ship, ${F.pct(MI.change(now, first(v)))} since ${mon(L[firstAt(v)])}`, five ? `A five-year-old ship of this type is valued at ${money(five)}, ${gap === 0 ? 'the same as' : `${money(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than`} a new order.${gap > 0 ? ' A new order is delivered years later, so a ship that can work now may cost more.' : ''}` : 'There is no matching second-hand value for this type.'));
        plot({ labels: L, join: 13, zero: n > 60, extremes: true, unit: 'million USD', fmt: no(x => F.n(x, 1)), series: [{ name: 'New ship', color: C.main, values: v }], label: `Newbuilding price, ${s.name}` });
        put('v-src', `${FEARN(s.ok)} ${n < 61 && st.nspan !== 12 ? `This series starts in ${mon(L[0])}. ` : ''}These are price estimates, not signed contracts.`); put('v-table', K.table(['Month', 'Million USD'], v.map((x, i) => [mon(L[i]), no(y => F.n(y, 1))(x)]).reverse()));
      }
    },
    second: {
      tools: () => menu('vt', 'Ship type', groups(V().latest), st.sh), ok: () => true,
      draw() {
        const s = V().latest.find(x => x.id === st.sh), B = V().meta.brokers, A = [0, 5, 10, 15].filter(a => s.ages[a]), used = Object.keys(B).filter(b => A.some(a => s.ages[a][b])), five = Object.values(s.ages[5] || s.ages[A[0]]).map(x => x.v), lo = Math.min(...five), hi = Math.max(...five), un = A.some(a => s.ages[a].f?.u), gaps = A.map(a => { const x = Object.values(s.ages[a]).map(y => y.v); return [a, Math.min(...x), Math.max(...x)]; }), wide = MI.max(gaps, g => g[2] / g[1]);
        const w = s.ages[5] ? '5 years old' : AGE[A[0]].toLowerCase(), one = five.length === 1;
        put('v-head', head(`${esc(s.name)}, value by age`, lo === hi ? money(lo) : `${money(lo)} to ${money(hi)}`, `for a ship ${w}`, one ? 'Only one broker covers this type, so there is no range.' : `The range shows how far ${five.length} brokers differ. Their reports have different dates.${wide[2] / wide[1] > 1.3 ? ` The widest gap is at ${wide[0] ? wide[0] + ' years old' : 'resale'}, ${money(wide[1])} to ${money(wide[2])}.` : ''}`) + K.legend(used.map(b => [`${B[b][0]}, ${day(B[b][1])}`, BC[b]])));
        K.bars($('#v-plot', el), A.map(a => ({ id: a, name: AGE[a], bars: used.filter(b => s.ages[a][b]).map(b => ({ v: s.ages[a][b].v, color: BC[b], name: B[b][0], text: money(s.ages[a][b].v) + (s.ages[a][b].e ? ' est.' : '') })) })));
        put('v-src', `Source: ${used.map(b => `${src(B[b][0])} (${day(B[b][1])})`).join(', ')}. Not live. ${FOOT} “est.” means the broker marked the figure as an estimate.${used.length > 1 && s.group === 'Dry bulk' ? ' Fearnleys and Xclusiv values are for Japanese-built ships.' : used.includes('f') && s.group === 'Dry bulk' ? ' Values are for Japanese-built ships.' : used.includes('x') ? ' Xclusiv values are for Japanese-built ships.' : ''}${s.id === 'ultra' ? ' The Xclusiv figure at 15 years is for the smaller Supramax.' : ''}${un ? ' Some Fearnleys figures here come from a public archive and were not in the report checked.' : ''}`);
        put('v-table', K.table(['Age', ...used.map(b => B[b][0] + ', million USD')], A.map(a => [AGE[a], ...used.map(b => s.ages[a][b] ? F.n(s.ages[a][b].v, 1) + (s.ages[a][b].e ? ' (est.)' : '') : 'no figure')])));
      }
    },
    deals: {
      tools: () => `<label class="sr" for="vq">Search deals</label><input type="search" id="vq" placeholder="Search ship, type, buyer or terms" value="${esc(st.dq)}">` + menu('vt', 'Ship group', [['all', 'All ships'], ['Tankers', 'Tankers'], ['Dry bulk', 'Dry bulk']], st.deal) + menu('vn', 'Sort by', [['new', 'Newest report'], ['price', 'Highest price'], ['age', 'Youngest ship'], ['size', 'Largest ship']], st.dsort), ok: () => true,
      draw() {
        const Q = { low: 'low ', high: 'high ', around: 'about ', above: 'over ', mid: 'mid ', 'low to mid': 'low to mid ' }, all = V().deals, t = st.dq.trim().toLowerCase(), key = { new: d => Date.parse(d.d), price: d => d.p ?? -1, age: d => d.y ?? 0, size: d => d.t ?? 0 }[st.dsort], rows = all.filter(d => (st.deal === 'all' || d.g === st.deal) && (!t || [d.n, d.c, d.b, d.m, d.s, d.y].join(' ').toLowerCase().includes(t))).sort((a, b) => key(b) - key(a));
        put('v-head', head('Reported ship sales', F.n(rows.length), `${rows.length === 1 ? 'deal' : 'deals'}, ${F.n(MI.sum(rows.map(d => d.k)))} ships`, 'A selection from three broker reports, 27 Nov to 23 Dec 2026. It is not every sale in the market.'));
        put('v-plot', rows.length ? `<div class="vscroll"><table style="min-width:860px"><thead><tr><th>Ship</th><th>Type</th><th class="num">Built</th><th class="num">Size, dwt</th><th class="num">Price, million USD</th><th>Buyer</th><th>Terms</th><th>Report</th></tr></thead><tbody>${rows.map(d => `<tr><td>${esc(d.n)}</td><td>${esc(d.c)}</td><td class="num">${d.y || 'n/a'}</td><td class="num">${d.t ? F.n(d.t) : 'n/a'}</td><td class="num">${d.p == null ? 'not disclosed' : (Q[d.q] || '') + F.n(d.p, d.p % 1 ? (d.p * 10 % 1 > 1e-6 && d.p * 10 % 1 < .999999 ? 2 : 1) : 0) + (d.all ? ` for all ${d.k}` : d.k > 1 ? ' each' : '')}</td><td>${esc(d.b || 'not disclosed')}</td><td>${esc(d.m || '')}</td><td><a href="${d.u}" target="_blank" rel="noopener">${esc(d.s)}</a><br><small>${day(d.d)}</small></td></tr>`).join('')}</tbody></table></div>` : '<p class="sub">No deals match. Try a shorter search or choose all ships.</p>');
        put('v-src', `Source: ${src('Star Asia')}, ${src('Xclusiv')} and ${src('Frelsea')}. Not live. Deals are as brokers reported them, and closing is not confirmed. The date is the report date, not the sale date.`); put('v-table', '');
      }
    },
    steel: {
      tools: () => menu('vt', 'Country', { 'Price per tonne': ['India', 'Bangladesh', 'Pakistan', 'Türkiye'].map(c => [c, c]), 'Price index': [['us', 'United States index']] }, st.steel) + (st.steel === 'us' ? menu('vn', 'History', spans, st.pspan) : ''), ok: () => true,
      draw() {
        if (st.steel === 'us') {
          const a = V().ppi, n = st.pspan ? Math.min(st.pspan + 1, a.length) : a.length, v = a.slice(-n), L = months(n, V().meta.ppi_end), now = last(v);
          put('v-head', head('United States scrap steel price index', F.n(now, 1), `index, ${F.pct(MI.change(now, first(v)))} since ${mon(L[0])}`, 'An index where 1982 equals 100. It is not a price in dollars.'));
          plot({ labels: L, zero: n > 60, extremes: true, unit: 'index', fmt: no(x => F.n(x, 1)), series: [{ name: 'Price index', color: C.slate, values: v }], label: 'United States scrap steel price index' });
          put('v-src', `Source: US Bureau of Labor Statistics, series WPU1012, via ${src('US Bureau', 'FRED')}, monthly to Nov 2026. Not live. The saved file matches the FRED download of 28 Dec 2026.`); put('v-table', K.table(['Month', 'Index'], v.map((x, i) => [mon(L[i]), no(y => F.n(y, 1))(x)]).reverse())); return;
        }
        const s = V().steel[st.steel], L = weeks(s.hms.length), q = [['Heavy melting steel (HMS 1&2)', s.hms, C.main], ['Shredded steel', s.shred, C.amber]], now = last(s.hms);
        put('v-head', head(`Scrap steel in ${st.steel}`, '$' + F.n(now), `per tonne for heavy melting steel, ${F.pct(MI.change(now, first(s.hms)))} since ${F.date(L[0])}`, `Shredded steel is at $${F.n(last(s.shred))} per tonne. Scrap prices help set what recyclers can pay for ships.`) + K.legend(q.map(x => [x[0], x[2], 'line'])));
        plot({ labels: L, join: 5, tick: undefined, when: undefined, unit: 'USD per tonne', fmt: no(x => F.n(x)), series: q.map(x => ({ name: x[0], values: x[1], color: x[2] })), label: `Scrap steel prices in ${st.steel}` });
        put('v-src', `Source: ${src('Best Oasis', 'Best Oasis weekly reports')}, 5 Dec 2025 to 20 Nov 2026. Not live. Some weeks have no report, and the line joins those gaps.`); put('v-table', K.table(['Week ending', 'HMS 1&2, USD per tonne', 'Shredded, USD per tonne'], L.map((d, i) => [F.date(d), no(F.n)(s.hms[i]), no(F.n)(s.shred[i])]).reverse()));
      }
    },
    history: {
      tools() { const s = V().history.find(x => x.id === st.hist), a = Object.keys(s.ages); if (!a.includes(st.hage)) st.hage = a.includes('5') ? '5' : a[0]; const t = V().charter[st.hist]; if (!t) st.cmp = 'val'; return menu('vt', 'Ship type', groups(V().history), st.hist) + menu('va', 'Ship age', a.map(x => [x, AGE[x]]), st.hage) + menu('vn', 'History', spans, st.hspan) + (t ? menu('vc', 'Compare', [['val', 'Value only'], ['tc', 'Against charter earnings']], st.cmp) : ''); },
      ok: () => !!V().history.find(x => x.id === st.hist).ages[st.hage].ok,
      draw() {
        const s = V().history.find(x => x.id === st.hist), q = s.ages[st.hage], cmp = st.cmp === 'tc', t = cmp && V().charter[s.id], NAME = { b: 'All builders', j: 'Japanese-built', c: 'Chinese-built' }, keys = ['b', 'j', 'c'].filter(k => q[k]), long = Math.max(...keys.map(k => q[k].length)), n0 = st.hspan ? Math.min(st.hspan + 1, long) : long, n = cmp ? Math.min(n0, t.length) : n0, L = months(n, V().meta.month_end), age = AGE[st.hage].toLowerCase();
        const v = keys.map(k => ({ k, v: pad(q[k], n) })).filter(x => first(x.v) != null), main = v.find(x => x.v.at(-1) != null), now = main.v.at(-1), split = v.length > 1, tail = split ? `, ${NAME[main.k]}` : '', col = { b: C.main, j: C.amber, c: C.violet };
        if (cmp) {
          const w = pad(t, n), start = main.v.findIndex((x, i) => x != null && w[i] != null), ix = a => a.map((x, i) => i < start || x == null ? null : x / a[start] * 100), a = ix(main.v), b = ix(w);
          put('v-head', head(`${esc(s.name)}, ${age}: value against earnings`, F.pct(a.at(-1) - 100, 0), `in value since ${mon(L[start])}`, `The one-year charter rate moved ${F.pct(b.at(-1) - 100, 0)} over the same time, to $${F.n(w.at(-1))} a day.`) + K.legend([['Ship value', C.main, 'line'], ['One-year charter rate', C.sky, 'line']]));
          plot({ labels: L, join: 13, zero: true, refs: [{ v: 100, name: '' }], fmt: no(x => F.n(x)), series: [{ name: 'Ship value', color: C.main, values: a }, { name: 'One-year charter rate', color: C.sky, values: b }], label: `${s.name} value and charter rate, indexed` });
          put('v-src', `${FEARN(q.ok)} Both lines start at 100. The charter rate is what it costs to hire the ship for a year, before the owner’s running costs. It is not profit.`); put('v-table', K.table(['Month', 'Value, million USD', 'Charter rate, USD per day'], L.map((d, i) => [mon(d), no(x => F.n(x, 1))(main.v[i]), no(x => F.n(x))(w[i])]).reverse())); return;
        }
        const f = first(main.v), hi = Math.max(...v.flatMap(x => x.v.filter(y => y != null)));
        put('v-head', head(`${esc(s.name)}, ${age}${tail}`, money(now), `per ship, ${F.pct(MI.change(now, f))} since ${mon(L[firstAt(main.v)])}`, now >= hi ? 'This is the highest value in the period shown.' : `The highest value in the period shown is ${money(hi)}.`) + (split ? K.legend(v.map(x => [NAME[x.k], col[x.k], 'line'])) : ''));
        plot({ labels: L, join: 13, zero: n > 60, extremes: v.length === 1, unit: 'million USD', fmt: no(x => F.n(x, 1)), series: v.map(x => ({ name: NAME[x.k], color: col[x.k], values: x.v })), label: `${s.name} value history, ${age}` });
        put('v-src', `${FEARN(q.ok)} ${FOOT}${s.group === 'Dry bulk' ? ' Since February 2026 Fearnleys quotes Japanese-built and Chinese-built ships separately, so those lines are not joined to the older one.' : ''}${n > 280 ? ' Early figures are monthly or less frequent.' : ''}`); put('v-table', K.table(['Month', ...v.map(x => NAME[x.k] + ', million USD')], L.map((d, i) => [mon(d), ...v.map(x => no(y => F.n(y, 1))(x.v[i]))]).reverse()));
      }
    },
    curve: {
      list: () => V().latest.filter(s => s.ages.new), brokers: s => Object.keys(V().meta.brokers).filter(b => s.ages.new?.[b] && ['5', '10', '15'].filter(a => s.ages[a]?.[b]).length > 1),
      tools() { const l = this.list().filter(s => this.brokers(s).length), s = l.find(x => x.id === st.cv), b = this.brokers(s); if (!b.includes(st.cbr)) st.cbr = b[0]; return menu('vt', 'Ship type', groups(l), st.cv) + menu('va', 'Broker', b.map(x => [x, V().meta.brokers[x][0]]), st.cbr); }, ok: () => true,
      draw() {
        const s = V().latest.find(x => x.id === st.cv), b = st.cbr, B = V().meta.brokers[b], nw = s.ages.new[b].v, price = st.price ?? nw, rt = REC[s.group], rate = last(V().recycling[rt][st.yard].v), scrap = (st.ldt || 0) * rate / 1e6, bad = !(price > 0) || !(st.life >= 1 && st.life <= 40) || scrap >= price;
        if (!$('#cv-price', el)) $('#v-more', el).innerHTML = `<h3 style="margin:18px 0 6px">Book value settings</h3><p class="sub">Change these to match a real ship. The ship weight is not in the data, so add it to see a scrap value.</p><div class="vset"><label>Purchase price, million USD<input id="cv-price" type="number" min="1" step="0.5"></label><label>Service life, years<input id="cv-life" type="number" min="1" max="40" step="1"></label><label>Ship weight, LDT<input id="cv-ldt" type="number" min="0" step="500" placeholder="Not set"></label><label>Recycling country<select id="cv-yard">${Object.keys(V().recycling.Tanker).map(c => `<option>${c}</option>`).join('')}</select></label></div>`;
        [['cv-price', price], ['cv-life', st.life], ['cv-ldt', st.ldt ?? '']].forEach(([i, v]) => { const x = $('#' + i, el); if (x !== document.activeElement) x.value = v; }); $('#cv-yard', el).value = st.yard;
        if (bad) { put('v-head', head(`${esc(s.name)}, value by age`, '', '', 'Check the settings below. The price must be above the scrap value, and the service life must be 1 to 40 years.')); put('v-plot', ''); put('v-table', ''); put('v-src', ''); return; }
        const n = Math.max(16, Math.round(st.life) + 1), ages = Array.from({ length: n }, (_, i) => i), book = ages.map(a => Math.max(scrap, price - (price - scrap) * Math.min(a / st.life, 1))), seen = ages.map(a => a === 0 ? nw : s.ages[a]?.[b]?.v ?? null), a10 = s.ages[10]?.[b]?.v, dif = a10 && a10 - book[10];
        put('v-head', head(`${esc(s.name)}, value by age`, a10 ? money(a10) : money(nw), a10 ? 'market value at 10 years old' : 'to order new', `${a10 ? `That is ${money(+Math.abs(dif).toFixed(1))} ${dif >= 0 ? 'above' : 'below'} the book value at that age. ` : ''}${scrap ? `Scrap value is about ${money(+scrap.toFixed(1))}, at $${F.n(rate)} per LDT in ${st.yard}.` : 'No scrap value is included until you add a ship weight.'}`) + K.legend([[`Market value, ${B[0]}`, C.main], ['Book value, straight line', C.slate, 'line'], ...(scrap ? [['Scrap value', C.pink, 'line']] : [])]));
        plot({ labels: ages, tick: a => a, when: a => a === 0 ? 'New ship' : `${a} years old`, zero: true, unit: 'million USD', fmt: x => x == null ? 'no figure' : F.n(x, 1), series: [{ name: 'Market value', color: C.main, values: seen, dots: true }, { name: 'Book value', color: C.slate, values: book }, ...(scrap ? [{ name: 'Scrap value', color: C.pink, values: ages.map(() => scrap) }] : [])], label: `${s.name} value by age in years` });
        put('v-src', `The scale along the bottom is ship age in years. Market values: ${src(B[0])}, ${day(B[1])}. ${FOOT} Only the ages a broker reports are marked, with nothing estimated between them.${b === 'x' ? ' New prices are for ' + (s.group === 'Tankers' ? 'South Korean' : 'Chinese') + ' yards and older ships are Japanese-built.' : ''} Book value is a calculation from your settings, and ${st.life} years is an assumption. Recycling price: ${src('Best Oasis')}, 20 Nov 2026.`);
        put('v-table', K.table(['Age, years', 'Market value, million USD', 'Book value, million USD'], ages.map((a, i) => [a, no(x => F.n(x, 1))(seen[i]), F.n(book[i], 1)])));
      }
    }
  };
  const draw = () => { const d = DRAW[st.view]; $('#v-tag', el).innerHTML = d.ok() ? MI.tag('verified', 'latest figures') : '<span class="tag none" title="From a public archive. Not checked against the publisher’s report."><i aria-hidden="true"></i>Archive figures, not checked</span>'; const open = $('#v-table details', el)?.open; d.draw(); if (open && $('#v-table details', el)) $('#v-table details', el).open = true; };
  // Rebuild the menus and the drawing area when the choice changes
  const reset = () => { const old = $('#v-plot', el); old.replaceWith(Object.assign(document.createElement('div'), { id: 'v-plot', className: 'plot' })); $('#v-more', el).innerHTML = ''; put('v-tools', DRAW[st.view].tools()); draw(); };
  const SET = { newbuild: { vt: 'nb', vn: 'nspan' }, second: { vt: 'sh' }, deals: { vt: 'deal', vn: 'dsort' }, steel: { vt: 'steel', vn: 'pspan' }, history: { vt: 'hist', va: 'hage', vn: 'hspan', vc: 'cmp' }, curve: { vt: 'cv', va: 'cbr' } };
  MI.values = {
    html: () => `<section class="block" id="valuations"><div class="head"><h2>Vessel values and asset markets</h2><span id="v-tag"></span><p>Choose what to look at.</p></div><div class="card"><div class="tools">${menu('vm', 'What to show', VIEWS, st.view)}<span id="v-tools"></span></div><header id="v-head"></header><div class="plot" id="v-plot"></div><p class="sub" id="v-src" style="margin-top:8px"></p><div id="v-table"></div><div id="v-more"></div></div></section>`,
    files: () => V().meta.files.map(f => `<tr><td>${esc(f[0])}</td><td>${esc(f[1])}</td><td>${esc(f[2])}</td><td>${f[3].map(x => `<a href="${x[1]}" target="_blank" rel="noopener">${esc(x[0])}</a>`).join(' ')}</td><td>n/a</td></tr>`).join(''),
    render(root) {
      el = $('#valuations', root);
      el.addEventListener('change', e => {
        const id = e.target.id; if (id === 'vm') { st.view = e.target.value; return reset(); } if (id === 'cv-yard') { st.yard = e.target.value; return draw(); }
        const k = SET[st.view][id]; if (!k) return; st[k] = /span$/.test(k) ? +e.target.value : e.target.value; if (k === 'cv' || k === 'cbr') st.price = null; if (k === 'cv') st.ldt = null;
        reset(); $('#' + id, el)?.focus({ preventScroll: true });
      });
      el.addEventListener('input', e => { const id = e.target.id, v = e.target.value; if (id === 'vq') { st.dq = v; draw(); } else if (id === 'cv-price') { st.price = v === '' ? null : +v; draw(); } else if (id === 'cv-life') { st.life = +v; draw(); } else if (id === 'cv-ldt') { st.ldt = v === '' ? null : Math.max(0, +v); draw(); } });
      reset();
    }
  };

  // ---- Ship recycling: a section of its own on Fleet & Trade ----
  const RT = [['Tanker', 'Tankers'], ['Bulker', 'Bulk carriers'], ['Container', 'Container ships']], RC = { Bangladesh: C.main, India: C.amber, Pakistan: C.violet, Türkiye: C.sky };
  // Best Oasis reports are dated on the Friday, two days before each week ends
  const fridays = n => weeks(n).map(d => { const x = new Date(d); x.setDate(x.getDate() - 2); return x; });
  let R0; const best = R => MI.max(Object.keys(R), c => last(R[c].v)), rp = (id, h) => { $('#' + id, R0).innerHTML = h; };
  const prices = () => {
    const R = V().recycling[st.rec], N = Object.keys(R), L = fridays(R.India.v.length), top = best(R), low = MI.max(N, c => -last(R[c].v)), word = RT.find(x => x[0] === st.rec)[1].toLowerCase();
    rp('r-head', head(`Price paid for ${word}`, '$' + F.n(last(R[top].v)), `per tonne of ship weight (LDT) in ${top}, the highest`, `${F.pct(MI.change(last(R[top].v), first(R[top].v)), 0)} since ${F.date(L[firstAt(R[top].v)])}. ${low} is the lowest at $${F.n(last(R[low].v))}. LDT is the weight of the empty ship.`) + K.legend(N.map(c => [c, RC[c], 'line'])));
    K.line($('#r-plot', R0), { height: 280, labels: L, join: 5, unit: 'USD per LDT', fmt: no(x => F.n(x)), series: N.map(c => ({ name: c, values: R[c].v, color: RC[c] })), label: `Recycling prices by country, ${word}` });
    rp('r-src', `Source: ${src('Best Oasis', 'Best Oasis weekly reports')}, 5 Dec 2025 to 20 Nov 2026. Not live. These are price indications, and a firm offer depends on the ship. Some weeks have no report.`);
    rp('r-table', K.table(['Report date', ...N.map(c => c + ', USD per LDT')], L.map((d, i) => [F.date(d), ...N.map(c => no(F.n)(R[c].v[i]))]).reverse()));
    K.bars($('#r-bars', R0), N.map(c => ({ id: c, name: c, bars: [[R[c].o, 'Best Oasis', C.main], [R[c].f, 'Frelsea', C.slate]].filter(x => x[0] != null).map(x => ({ v: x[0], name: x[1], color: x[2], text: '$' + F.n(x[0]) })) })));
    rp('r-src2', `Source: ${src('Best Oasis, via', 'Best Oasis via VesselNexus')} (18 Dec) and ${src('Frelsea')} (week to 20 Dec). These come from different reports, so they are not joined to the line.`);
  };
  MI.recycling = {
    // The headline used on the Overview and in the brief: the best tanker price
    lead() { const R = V().recycling.Tanker, country = best(R), v = R[country].v, L = fridays(v.length); return { country, now: last(v), change: MI.change(last(v), first(v)), from: L[firstAt(v)], values: v }; },
    html: () => { const l = MI.recycling.lead(); return `<section class="block hot" id="ship-recycling"><div class="head"><h2>Ship recycling</h2>${MI.tag('verified', 'latest figures')}<p class="verdict">Recyclers in ${l.country} pay ${F.n(l.change)}% more for tankers than in December 2025.</p></div><div class="grid"><div class="card s8 full"><div class="tools">${menu('r-type', 'Ship type', RT, st.rec)}</div><header id="r-head"></header><div class="plot" id="r-plot"></div><p class="sub" id="r-src" style="margin-top:8px"></p><div id="r-table"></div></div><div class="card s4 full"><header><h3>Later quotes, December 2026</h3></header>${K.legend([['Best Oasis', C.main], ['Frelsea, approximate', C.slate]])}<div id="r-bars"></div><p class="sub" id="r-src2" style="margin-top:8px"></p></div>${MI.facts.scrapHTML()}</div></section>`; },
    render(root) { R0 = $('#ship-recycling', root); $('#r-type', R0).onchange = e => { st.rec = e.target.value; prices(); }; prices(); }
  };
}
