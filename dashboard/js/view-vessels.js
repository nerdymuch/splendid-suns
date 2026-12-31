{
  const { $, $$, esc, fmt: F } = MI; let el, map, cat = 'All', q = { text: '', types: new Set(), nav: '' };
  const CATS = ['All', 'Commercial', 'Operational', 'Geopolitical', 'Fleet strategy', 'Regulatory', 'Environmental'], PRI = { 3: ['High', '#F97316'], 2: ['Medium', '#FBBF24'], 1: ['Low', '#B3C8DE'] };
  const check = () => {
    const c = MI.ais.classify(q.text), on = MI.ais.status().state === 'connected';
    const say = c.kind === 'empty' ? 'Enter a name, a 7-digit IMO number or a 9-digit MMSI.' : c.kind === 'imo' ? c.ok ? `IMO ${c.value} is a valid number.` : `IMO ${c.value} fails the check digit. Check for a typing mistake.` : c.kind === 'mmsi' ? `MMSI ${c.value} has the right length.` : c.kind === 'number' ? 'IMO numbers have 7 digits and MMSI numbers have 9.' : `Searching by name: “${esc(c.value)}”.`;
    $('#ais-say', el).innerHTML = say + (on || c.kind === 'empty' || !c.ok ? '' : ' No result, because no AIS provider is connected.');
    const f = [...q.types].join(', '); $('#ais-filter', el).textContent = `Filters: ${f || 'all vessel types'}, ${q.nav ? q.nav.toLowerCase() : 'any status'}`;
  };
  const brief = () => {
    const all = MI.brief(MI.state.weeks), list = all.filter(x => cat === 'All' || x.cat === cat);
    $('#cats', el).innerHTML = CATS.map(c => `<button type="button" class="chip" data-c="${c}" aria-pressed="${c === cat}">${c} ${c === 'All' ? all.length : all.filter(x => x.cat === c).length}</button>`).join('');
    $('#brief', el).innerHTML = list.map((x, i) => `<article class="ins"><b>${i + 1}</b><div><h3>${esc(x.headline)}</h3><div class="meta"><span class="lvl" style="--c:${PRI[x.pri][1]}"><i></i>${PRI[x.pri][0]} priority</span><span>${x.cat}</span>${MI.tag(x.src)}<span>${x.src === 'verified' ? x.when || `checked ${F.date(new Date(2026, 11, 23))}` : `week ending ${F.date(MI.endDate())}`}</span></div><p class="m">${esc(x.metric)}</p><dl><div><dt>Why it matters</dt><dd>${esc(x.why)}</dd></div><div><dt>Potential impact</dt><dd>${esc(x.impact)}</dd></div><div><dt>Recommended action</dt><dd>${esc(x.action)} <a href="#${x.go}">Open the data</a></dd></div></dl></div></article>`).join('') || '<p class="sub">No insight in this category for the selected period.</p>';
  };
  // The vessel tracker stays out of the page until a provider is registered with MI.ais.connect
  const track = () => { if (MI.ais.status().state !== 'connected' || !el || $('#ais', el)) return;
    $('#ais-slot', el).innerHTML = `<section class="block" id="ais"><div class="head"><h2>Vessel tracking</h2><p>Ship positions from the connected provider.</p></div>
      <div class="grid"><div class="card s8" style="position:relative"><div class="tools"><label class="sr" for="ais-q">Vessel name, IMO number or MMSI</label><input type="search" id="ais-q" placeholder="Vessel name, IMO or MMSI"><label class="sr" for="ais-nav">Navigation status</label><select id="ais-nav"><option value="">Any status</option>${MI.ais.STATUSES.map(s => `<option>${s}</option>`).join('')}</select></div><div class="chips" id="ais-types" style="margin-bottom:8px">${MI.ais.TYPES.map(t => `<button type="button" class="chip" data-t="${t}" aria-pressed="false">${t}</button>`).join('')}</div><p class="sub" id="ais-say" role="status"></p><p class="sub" id="ais-filter" style="margin-bottom:10px"></p><div style="position:relative"><div id="vmap" class="tall"></div><div class="nc"><h3>AIS feed not connected</h3><p>Ship positions, headings and arrival times will appear here once an authorised provider is connected. Ship movements are never simulated.</p>${MI.tag('none')}</div></div></div>
      <div class="card s4"><header><h3>What each ship will show</h3></header><table><tbody>${MI.ais.FIELDS.map(f => `<tr><td>${f[1]}</td><td class="num" style="color:var(--mut)">No data</td></tr>`).join('')}</tbody></table><details class="how"><summary>How to connect a provider</summary><p>Register an object with a <code>search</code> function through <code>MI.ais.connect(provider)</code>. The fields above are the ones it needs to return. Keep provider keys on a server, never in this page.</p></details></div></div></section>`;
      map = new MI.Map($('#vmap', el), { layers: ['routes'], label: 'World map prepared for vessel positions. No vessels are shown.' });
      $('#ais-q', el).oninput = e => { q.text = e.target.value; check(); }; $('#ais-nav', el).onchange = e => { q.nav = e.target.value; check(); };
      $('#ais-types', el).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; q.types[q.types.has(b.dataset.t) ? 'delete' : 'add'](b.dataset.t); b.setAttribute('aria-pressed', q.types.has(b.dataset.t)); check(); };
    check();
  };
  MI.on('ais', track);
  MI.views['weekly-brief'] = {
    title: 'Weekly Brief',
    render(root) {
      el = root;
      root.innerHTML = `<section class="block" id="intelligence-brief"><div class="head"><h2>What changed and what to do</h2><p>No AI service is connected. Fixed rules write these insights from the datasets on this site, so they are not verified market intelligence. Each one is marked as sample or verified. Regulatory items use verified rules, and items marked as verified use published freight rates, recycling prices, IMF PortWatch or UNCTAD figures.</p></div><div class="chips" id="cats"></div><div class="card" id="brief" style="margin-top:12px;padding-block:4px"></div></section><div id="ais-slot"></div>`;
      $('#cats', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cat = b.dataset.c; brief(); } };
      track(); brief();
    },
    update: brief, select() { }
  };
}
