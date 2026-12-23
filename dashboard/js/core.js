// Core: data registry, shared state, events and formatting. Load first.
const MI = window.MI = { store: {}, views: {}, _on: {} };
{
  // Data files call MI.data(name, object). A real source can call the same function with the same shape.
  MI.data = (name, value) => { if (value === undefined) return MI.store[name]; MI.store[name] = value; MI.emit('data', name); return value; };
  MI.on = (ev, fn) => { (MI._on[ev] = MI._on[ev] || []).push(fn); };
  MI.emit = (ev, x) => (MI._on[ev] || []).forEach(fn => fn(x));

  const saved = (() => { try { return JSON.parse(localStorage.getItem('mi-state')) || {}; } catch { return {}; } })();
  MI.state = { weeks: 4, lane: null, choke: null, port: null, seen: [], voyage: null, ...saved, lane: null, choke: null, port: null };
  MI.save = () => { try { const { weeks, seen, voyage } = MI.state; localStorage.setItem('mi-state', JSON.stringify({ weeks, seen, voyage })); } catch { } };
  MI.set = patch => { Object.assign(MI.state, patch); MI.save(); Object.keys(patch).forEach(k => MI.emit('state:' + k, patch[k])); };
  MI.calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  MI.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MI.$ = (q, el = document) => el.querySelector(q);
  MI.$$ = (q, el = document) => [...el.querySelectorAll(q)];
  const nf = {}; const num = (v, d) => (nf[d] = nf[d] || new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })).format(v);
  const F = MI.fmt = {
    n: (v, d = 0) => v == null || !isFinite(v) ? 'n/a' : num(v, d).replace('-', '−'),
    sign: (v, d = 1) => !isFinite(v) ? 'n/a' : (+v.toFixed(d) > 0 ? '+' : '') + F.n(+v.toFixed(d) === 0 ? 0 : v, d),
    pct: (v, d = 1) => F.sign(v, d) + '%',
    usd: v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; return s + '$' + (a >= 999500 ? num(a / 1e6, 2) + 'M' : a >= 10000 ? num(a / 1e3, 0) + 'K' : num(a, 0)); },
    usdSign: v => (v > 0 ? '+' : '') + F.usd(v),
    date: d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    short: d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  };
  // Weekly periods. Index 0 is the oldest value in a series and the last value is the reporting week.
  MI.endDate = () => { const [y, m, d] = MI.store.market.meta.as_of.split('-').map(Number); return new Date(y, m - 1, d); };
  MI.weekDate = back => { const d = MI.endDate(); d.setDate(d.getDate() - back * 7); return d; };
  MI.slice = (a, n, back = 0) => a.slice(Math.max(0, a.length - back - n), a.length - back);
  MI.sum = a => a.reduce((x, y) => x + y, 0);
  MI.avg = a => a.length ? MI.sum(a) / a.length : NaN;
  MI.change = (a, b) => b ? (a - b) / Math.abs(b) * 100 : NaN;
  MI.periodName = n => n === 1 ? 'last week' : `last ${n} weeks`;
  MI.max = (a, f) => a.reduce((m, x) => f(x) > f(m) ? x : m);

  const STATUS = { sample: ['Sample data', 'Illustrative figures used for demonstration.'], verified: ['Verified source', 'Checked against an authoritative source.'], none: ['Not connected', 'Waiting for integration or licensing.'] };
  MI.tag = (k, extra = '') => `<span class="tag ${k}" title="${STATUS[k][1]}"><i aria-hidden="true"></i>${STATUS[k][0]}${extra ? ' · ' + extra : ''}</span>`;
  MI.level = s => s >= 70 ? 'Critical' : s >= 50 ? 'High' : s >= 30 ? 'Moderate' : 'Low';
  MI.levelColor = l => ({ Critical: '#EF4444', High: '#F97316', Moderate: '#F2C14E', Low: '#B3C8DE' }[l]);
  MI.badge = l => `<span class="lvl" style="--c:${MI.levelColor(l)}"><i aria-hidden="true"></i>${l}</span>`;
  MI.C = { main: '#12A87A', amber: '#C98A1B', violet: '#8579EE', sky: '#3B9BD1', pink: '#D9578A', slate: '#9AABBF' };
  MI.regionColor = r => ({ Asia: MI.C.main, Europe: MI.C.amber, Americas: MI.C.violet, 'Middle East': MI.C.sky, Africa: MI.C.pink }[r]);
  const tip = () => MI.$('#tip');
  MI.tip = (html, x, y) => { const t = tip(); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px'; t.style.top = (y + h + 22 > innerHeight ? Math.max(8, y - h - 12) : y + 14) + 'px'; };
  MI.countUp = el => {
    const end = el.textContent, m = end.match(/[\d,]+(\.\d+)?/); if (!m || MI.calm() || document.hidden) return;
    const v = +m[0].replace(/,/g, ''), d = (m[1] || '').length - 1, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 3; el.textContent = k < 1 ? end.replace(m[0], F.n(v * e, Math.max(0, d))) : end; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); setTimeout(() => { el.textContent = end; }, 900);
  };
}
