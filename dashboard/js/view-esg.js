{
  const { $, $$, esc, fmt: F, chart: K } = MI; let el, year = 2026;
  const emissions = () => {
    const v = MI.getVoyage(), bad = MI.voyage.invalid(v).length; $('#e-bad', el).hidden = !bad; if (bad) return;
    const r = MI.voyage.compute(v), d = k => MI.store.voyage[k], name = (a, id) => a.find(x => x[0] === id)[1], T = x => F.n(x);
    $('#e-voy', el).innerHTML = `${esc(name(d('origins'), v.from))} to ${esc(name(d('destinations'), v.to))}, ${esc(d('vessels').find(x => x.id === v.vessel).name.toLowerCase())}, ${F.n(v.speed, 1)} knots. <a href="#diversion-calculator">Change the voyage</a>`;
    $('#e-head', el).textContent = Math.abs(r.co2) < .5 ? 'Both routes emit the same CO₂.' : `The Cape route emits ${T(Math.abs(r.co2))} tonnes ${r.co2 > 0 ? 'more' : 'less'} CO₂ than Suez (${F.pct(r.co2pct)}).`;
    $('#e-stats', el).innerHTML = [['Via Suez', T(r.suez.co2), 'tonnes of CO₂'], ['Via the Cape', T(r.cape.co2), 'tonnes of CO₂'], ['Difference', F.sign(r.co2, 0), `tonnes, ${F.pct(r.co2pct)}`], ['Extra fuel', F.sign(r.tonnes, 0), 'tonnes'], ['EU carbon cost', F.usdSign(r.carbon), `${F.usd(r.suez.cost.carbon)} against ${F.usd(r.cape.cost.carbon)}`]].map(x => `<div><small>${x[0]}</small><b>${x[1]}</b><small>${x[2]}</small></div>`).join('');
    K.columns($('#e-bars', el), [{ name: 'Suez', v: r.suez.co2, color: MI.C.main, text: T(r.suez.co2), tip: T(r.suez.co2) + ' tonnes of CO₂' }, { name: 'Cape', v: r.cape.co2, color: MI.C.amber, text: T(r.cape.co2), tip: T(r.cape.co2) + ' tonnes of CO₂' }], { height: 230, wide: 70, label: 'CO₂ by route' });
    const extra = r.cape.sailCo2 - r.suez.sailCo2;
    K.waterfall($('#e-fall', el), [{ name: 'Via Suez', v: r.suez.co2, total: 1, color: MI.C.main, text: T(r.suez.co2) }, { name: 'Extra sailing distance', v: extra, color: MI.C.pink, text: F.sign(extra, 0) }, { name: 'Suez delay avoided', v: -r.suez.idleCo2, color: MI.C.sky, text: F.sign(-r.suez.idleCo2, 0) }, { name: 'Cape delay added', v: r.cape.idleCo2, color: MI.C.pink, text: F.sign(r.cape.idleCo2, 0) }, { name: 'Via the Cape', v: r.cape.co2, total: 1, color: MI.C.amber, text: T(r.cape.co2) }], { unit: 'tonnes of CO₂', label: 'What makes up the extra CO₂ on the Cape route' });
  };
  const cii = () => {
    const c = MI.store.regulations.cii, now = MI.endDate().getFullYear(), cols = c.years.map(([y, v]) => ({ name: String(y), y, v, text: F.n(v, v % 1 ? 1 : 0) + '%', color: y <= now ? MI.C.main : 'rgba(18,168,122,.28)', stroke: y <= now ? '' : '#34D399', tip: `${F.n(v, v % 1 ? 3 : 0)}% below 2019<br>${y <= now ? 'Adopted and in effect' : 'Adopted, takes effect in ' + y}` }));
    cols.push({ name: '2031+', y: 2031, v: null, tip: 'No factor has been adopted' });
    K.columns($('#cii', el), cols, { height: 270, max: 25, suffix: '%', wide: 40, label: 'Required CII reduction by year against 2019', onpick: q => { year = q.y; cii(); } });
    $('#cii-y', el).innerHTML = [...c.years.map(y => y[0]), 2031].map(y => `<button type="button" data-y="${y}" aria-pressed="${y === year}">${y === 2031 ? '2031+' : y}</button>`).join('');
    const row = c.years.find(x => x[0] === year), i = c.years.indexOf(row), prev = i > 0 ? c.years[i - 1][1] : null;
    $('#cii-d', el).innerHTML = row ? `<p class="verdict">${year}: ${F.n(row[1], row[1] % 1 ? 3 : 0)}% below the 2019 reference line</p><p style="margin-top:6px">${year <= now ? 'Adopted and in effect.' : `Adopted, takes effect in ${year}.`}${prev != null ? ` ${F.n(row[1] - prev, (row[1] - prev) % 1 ? 3 : 0)} points tighter than ${year - 1}.` : ''}</p><p style="margin-top:6px">${MI.tag('verified')} <a href="${year >= 2027 ? c.url : c.original_url}" target="_blank" rel="noopener">${year >= 2027 ? c.source : c.original}</a></p>` : `<p class="verdict">After 2030: nothing adopted</p><p style="margin-top:6px">The IMO is still reviewing the CII, in a phase that runs to 2028. Its mid-term greenhouse gas measures are an outline, not agreed text. A 2029 entry into force and 2030 start are only proposals.</p><p style="margin-top:6px">${MI.tag('verified')} <a href="https://www.imo.org/en/mediacentre/meetingsummaries/pages/mepc-85-meeting-summary.aspx" target="_blank" rel="noopener">IMO: MEPC 85 summary</a></p>`;
  };
  const regs = () => {
    const R = MI.store.regulations, on = R.meta.checked.split('-').map(Number);
    $('#regs', el).innerHTML = R.items.map((r, i) => `<details id="reg-${r.id}" ${i ? '' : 'open'}><summary><h3>${esc(r.name)}</h3><small>${esc(r.authority)} · ${esc(r.state)}</small></summary><div class="body">${[['Ships covered', r.ships], ['Where it applies', r.scope], ['What it requires', r.requires], ['Exceptions and qualifications', r.exceptions], ['Operational and financial effect', r.impact]].map(x => `<div><h4>${x[0]}</h4>${esc(x[1])}</div>`).join('')}<div><h4>Timeline</h4><ol>${r.timeline.map(t => `<li><b>${esc(t[0])}</b><span>${esc(t[1])}</span></li>`).join('')}</ol></div><div style="grid-column:1/-1">${MI.tag('verified', 'checked ' + F.date(new Date(on[0], on[1] - 1, on[2])))} ${r.sources.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(' · ')}</div></div></details>`).join('');
  };
  MI.views['emissions-esg'] = {
    title: 'Emissions & ESG',
    render(root) {
      el = root;
      root.innerHTML = `<section class="block" id="voyage-emissions"><div class="head"><h2 id="e-head"></h2>${MI.tag('sample', 'voyage inputs')}${MI.tag('verified', 'CO₂ factors')}<p id="e-voy"></p></div><p class="warn" id="e-bad" hidden>The calculator has an invalid input, so these figures are from the last valid voyage.</p><div class="card diff" id="e-stats"></div><div class="grid" style="margin-top:14px"><div class="card s5"><header><h3>CO₂ by route, tonnes</h3></header><div class="plot" id="e-bars"></div></div><div class="card s7"><header><h3>Where the extra CO₂ comes from, tonnes</h3></header><div class="plot" id="e-fall"></div></div></div></section>
      <section class="block" id="cii-timeline"><div class="head"><h2>Required CII reductions by year</h2>${MI.tag('verified')}<p>The cut in carbon intensity that ships of 5,000 GT and above must meet, against the 2019 reference line.</p></div><div class="grid"><div class="card s8 full">${K.legend([['Adopted and in effect', MI.C.main], ['Adopted, not yet in effect', 'rgba(52,211,153,.4)'], ['? Not adopted', 'transparent']])}<div class="plot" id="cii"></div></div><div class="card s4 full"><div class="seg" id="cii-y" role="group" aria-label="Year" style="margin-bottom:14px"></div><div id="cii-d" aria-live="polite"></div></div></div></section>
      <section class="block" id="regulations"><div class="head"><h2>Regulation library</h2>${MI.tag('verified')}<p>Read on the official pages linked in each entry. The last line of each entry is our reading of its effect, not legal advice.</p></div><div class="card reg" id="regs" style="padding-block:4px"></div></section>`;
      $('#cii-y', el).onclick = e => { const b = e.target.closest('[data-y]'); if (b) { year = +b.dataset.y; cii(); } };
      emissions(); cii(); regs(); MI.on('voyage', emissions);
    },
    update() { }, select() { }
  };
}
