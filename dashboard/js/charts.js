// Small SVG and HTML charts. Each takes an element and plain data, and redraws when the element changes width.
{
  const F = MI.fmt, NS = 'http://www.w3.org/2000/svg', live = new WeakMap();
  const s = (t, a = {}, kids = '') => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}>${kids}</${t}>`;
  const ro = new ResizeObserver(es => es.forEach(e => { const c = live.get(e.target), w = Math.round(e.contentRect.width); if (c && w && w !== c.w) { c.w = w; c.draw(w, false); } }));
  // draw(width, first) runs now if the element is visible, and again whenever its width changes
  const mount = (el, draw) => { const w = Math.round(el.clientWidth), first = !live.has(el); live.set(el, { w, draw }); if (w) draw(w, first); ro.observe(el); };
  const ticks = (lo, hi, n = 4) => { const raw = (hi - lo || 1) / n, m = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find(k => k * m >= raw) * m, out = []; for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + st * 1e-6; v += st) out.push(+v.toFixed(10)); return out; };
  const compact = v => Math.abs(v) >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e4 ? +(v / 1e3).toFixed(1) + 'K' : F.n(v, Math.abs(v) < 10 && v % 1 ? 1 : 0);
  const reveal = (path, first) => { if (!first || MI.calm() || !path.getTotalLength) return; const n = path.getTotalLength(); if (!n) return; path.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' }); };
  const row = (c, name, v) => `<div class="tr"><i style="background:${c}"></i><span>${MI.esc(name)}</span><b>${v}</b></div>`;

  MI.chart = {
    ticks, compact, mount,
    spark(v, color = MI.C.main, w = 96, h = 26) {
      const ok = v.filter(x => x != null), lo = Math.min(...ok), hi = Math.max(...ok), y = x => h - 3 - (x - lo) / (hi - lo || 1) * (h - 6), p = v.map((x, i) => x == null ? '' : `${(i / (v.length - 1) * (w - 6) + 3).toFixed(1)},${y(x).toFixed(1)}`).filter(Boolean);
      return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true" preserveAspectRatio="none"><polyline points="${p.join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
    },
    // o: {series:[{name,color,values}], labels:[Date], fmt, unit, extremes, zero, refs:[{v,name}], label}
    line(el, o) {
      mount(el, (W, first) => {
        const H = o.height || 230, L = 46, R = o.series.length > 1 ? 14 : 14, T = 14, B = 26, n = o.labels.length, all = o.series.flatMap(x => x.values).filter(v => v != null).concat((o.refs || []).map(r => r.v));
        let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo || Math.abs(hi) || 1) * .12; lo = o.zero && lo >= 0 ? 0 : lo - pad; hi += pad;
        const x = i => L + (n > 1 ? i / (n - 1) : .5) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B), fm = o.fmt || (v => F.n(v));
        let g = ticks(lo, hi, 4).map(t => s('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: 'grid' }) + s('text', { x: L - 8, y: y(t) + 4, class: 'ax', 'text-anchor': 'end' }, (o.axis || compact)(t))).join('');
        const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 84)))); for (let i = n - 1; i >= 0; i -= step) if (x(i) > L + 14 || i === 0) g += s('text', { x: i === n - 1 && o.tick ? W - 2 : Math.min(x(i), W - 22), y: H - 7, class: 'ax', 'text-anchor': i === n - 1 && o.tick ? 'end' : 'middle' }, (o.tick || F.short)(o.labels[i]));
        g += (o.refs || []).map(r => s('line', { x1: L, x2: W - R, y1: y(r.v), y2: y(r.v), class: 'ref' }) + s('text', { x: W - R, y: y(r.v) - 5, class: 'ax', 'text-anchor': 'end' }, MI.esc(r.name))).join('');
        g += o.series.map((q, k) => q.dots ? q.values.map((v, i) => v == null ? '' : s('circle', { cx: x(i), cy: y(v), r: 6, fill: q.color, class: 'ring' })).join('') : s('path', { class: 'ln', 'data-k': k, d: ((j, d = '') => { q.values.forEach((v, i) => { if (v == null) return; d += `${j != null && i - j <= (o.join || 1) ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; j = i; }); return d; })(), stroke: q.color, 'stroke-width': 2, fill: 'none', 'stroke-linejoin': 'round' }) + (q.values[n - 1] == null ? '' : s('circle', { cx: x(n - 1), cy: y(q.values[n - 1]), r: 4, fill: q.color, class: 'ring' }))).join('');
        if (o.extremes && o.series.length === 1 && n > 2) { const v = o.series[0].values, ok = v.filter(z => z != null), hiI = v.indexOf(Math.max(...ok)), loI = v.indexOf(Math.min(...ok)); for (const [i, t, dy] of [[hiI, 'High', -9], [loI, 'Low', 17]]) g += s('circle', { cx: x(i), cy: y(v[i]), r: 4, class: 'ext' }) + s('text', { x: Math.max(L + 30, Math.min(W - R - 34, x(i))), y: y(v[i]) + dy, class: 'lb', 'text-anchor': 'middle' }, `${t} ${fm(v[i])}`); }
        g += s('g', { class: 'cross', style: 'display:none' }, s('line', { y1: T, y2: H - B, class: 'hair' }) + o.series.map(q => s('circle', { r: 4.5, fill: q.color, class: 'ring' })).join(''));
        el.innerHTML = s('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'img', tabindex: 0, 'aria-label': MI.esc(o.label || 'Line chart') }, g);
        const svg = el.firstChild, cross = MI.$('.cross', svg); MI.$$('.ln', svg).forEach(p => reveal(p, first));
        let at = n - 1; const show = (i, cx, cy) => { at = i; cross.style.display = ''; cross.firstChild.setAttribute('x1', x(i)); cross.firstChild.setAttribute('x2', x(i)); [...cross.children].slice(1).forEach((c, k) => { c.setAttribute('cx', x(i)); const v = o.series[k].values[i]; c.style.display = v == null ? 'none' : ''; if (v != null) c.setAttribute('cy', y(v)); }); MI.tip(`<strong>${o.when ? o.when(o.labels[i]) : 'Week ending ' + F.date(o.labels[i])}</strong>` + o.series.map(q => row(q.color, q.name, fm(q.values[i]) + (q.values[i] != null && (q.unit || o.unit) ? ' ' + MI.esc(q.unit || o.unit) : ''))).join(''), cx, cy); };
        const hide = () => { cross.style.display = 'none'; MI.tip(); };
        svg.onpointermove = e => { const b = svg.getBoundingClientRect(); show(Math.max(0, Math.min(n - 1, Math.round((e.clientX - b.left - L) / (W - L - R) * (n - 1)))), e.clientX, e.clientY); };
        svg.onpointerleave = hide; svg.onblur = hide;
        svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); at = Math.max(0, Math.min(n - 1, at + d)); const b = svg.getBoundingClientRect(); show(at, b.left + x(at), b.top + 40); };
      });
    },
    legend: a => `<div class="legend">${a.map(x => `<span><i class="${x[2] || ''}" style="--c:${x[1]}"></i>${MI.esc(x[0])}</span>`).join('')}</div>`,
    // Horizontal bars as HTML. rows: [{name, id, bars:[{v,color,name,text}], on}]
    bars(el, rows, o = {}) {
      const max = o.max || Math.max(...rows.flatMap(r => r.bars.map(b => Math.abs(b.v))), 1e-9), tag = o.onpick ? 'button' : 'div';
      el.innerHTML = rows.map(r => `<${tag} class="hb${r.on ? ' on' : ''}" ${o.onpick ? `type="button" data-id="${r.id}" aria-pressed="${!!r.on}"` : ''}><span class="hbn">${MI.esc(r.name)}${r.sub ? `<small>${MI.esc(r.sub)}</small>` : ''}</span><span class="hbs">${r.bars.map(b => `<span class="hbl"><i style="width:${Math.max(.5, Math.abs(b.v) / max * 100)}%;background:${b.color}"></i><b>${b.text}</b></span>`).join('')}</span></${tag}>`).join('');
      if (o.onpick) el.onclick = e => { const b = e.target.closest('[data-id]'); if (b) o.onpick(b.dataset.id); };
      MI.$$('.hb', el).forEach((h, i) => { h.onpointermove = e => MI.tip(`<strong>${MI.esc(rows[i].name)}</strong>` + rows[i].bars.map(b => row(b.color, b.name, b.tip || b.text)).join('') + (rows[i].tip || ''), e.clientX, e.clientY); h.onpointerleave = () => MI.tip(); });
      if (!MI.calm() && !el.dataset.done) { el.dataset.done = 1; MI.$$('i', el).forEach(i => i.animate([{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }], { duration: 500, easing: 'ease-out' })); }
    },
    // Vertical columns. cols: [{name, v, color, text, cls}]
    columns(el, cols, o = {}) {
      mount(el, W => {
        const H = o.height || 190, L = o.noaxis ? 8 : 40, T = 22, B = 30, hi = (o.max || Math.max(...cols.map(c => c.v || 0))) * 1.04, y = v => T + (hi - v) / hi * (H - T - B), bw = (W - L - 6) / cols.length, w = Math.min(o.wide || 24, bw - 4);
        let g = o.noaxis ? '' : ticks(0, hi, 4).map(t => s('line', { x1: L, x2: W, y1: y(t), y2: y(t), class: 'grid' }) + s('text', { x: L - 7, y: y(t) + 4, class: 'ax', 'text-anchor': 'end' }, compact(t) + (o.suffix || ''))).join('');
        g += cols.map((c, i) => { const cx = L + bw * (i + .5), h = Math.max(1, y(0) - y(c.v || 0)), r = Math.min(4, h); return s('g', { class: 'col', 'data-i': i }, s('rect', { x: cx - bw / 2, y: T - 8, width: bw, height: H - T, fill: 'transparent' }) + (c.v == null ? s('text', { x: cx, y: y(0) - 8, class: 'ax', 'text-anchor': 'middle' }, '?') : s('path', { d: `M${cx - w / 2},${y(0)}v${-(h - r)}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${h - r}z`, fill: c.color, class: c.cls || '', stroke: c.stroke || 'none', 'stroke-dasharray': c.stroke ? '4 3' : '' })) + (c.text && bw > 30 ? s('text', { x: cx, y: y(c.v || 0) - 6, class: 'lb', 'text-anchor': 'middle' }, c.text) : '') + s('text', { x: cx, y: H - 10, class: 'ax', 'text-anchor': 'middle' }, bw < 34 && c.name.length > 4 ? c.name.slice(-2) : c.name)); }).join('');
        el.innerHTML = s('svg', { width: W, height: H, role: 'img', 'aria-label': MI.esc(o.label || 'Column chart') }, g);
        MI.$$('.col', el).forEach(q => { const c = cols[+q.dataset.i]; q.onpointermove = e => MI.tip(`<strong>${MI.esc(c.name)}</strong>${c.tip || c.text || ''}`, e.clientX, e.clientY); q.onpointerleave = () => MI.tip(); if (o.onpick) { q.style.cursor = 'pointer'; q.onclick = () => o.onpick(c); } });
      });
    },
    // Waterfall. steps: [{name, v, total}] where total marks a full bar from zero
    waterfall(el, steps, o = {}) {
      mount(el, W => {
        const H = 230, L = 46, T = 24, B = 44; let run = 0; const b = steps.map(x => { const a = x.total ? 0 : run, z = x.total ? x.v : run + x.v; run = z; return { ...x, a, z }; });
        const lo0 = Math.min(...b.filter(x => x.total).map(x => x.v), ...b.map(x => x.z)), lo = 0, hi = Math.max(...b.flatMap(x => [x.a, x.z])) * 1.06, y = v => T + (hi - v) / (hi - lo) * (H - T - B), bw = (W - L - 6) / b.length, w = Math.min(46, bw - 10);
        let g = ticks(0, hi, 4).map(t => s('line', { x1: L, x2: W, y1: y(t), y2: y(t), class: 'grid' }) + s('text', { x: L - 7, y: y(t) + 4, class: 'ax', 'text-anchor': 'end' }, compact(t))).join('');
        g += b.map((c, i) => { const cx = L + bw * (i + .5), top = y(Math.max(c.a, c.z)), h = Math.max(2, Math.abs(y(c.a) - y(c.z))), words = c.name.split(' '), mid = Math.ceil(words.length / 2); return s('g', { class: 'col', 'data-i': i }, s('rect', { x: cx - w / 2, y: top, width: w, height: h, rx: 3, fill: c.color }) + (i < b.length - 1 ? s('line', { x1: cx + w / 2, x2: cx + bw - w / 2, y1: y(c.z), y2: y(c.z), class: 'hair' }) : '') + s('text', { x: cx, y: top - 7, class: 'lb', 'text-anchor': 'middle' }, c.text) + s('text', { x: cx, y: H - 26, class: 'ax', 'text-anchor': 'middle' }, words.slice(0, mid).join(' ')) + s('text', { x: cx, y: H - 11, class: 'ax', 'text-anchor': 'middle' }, words.slice(mid).join(' '))); }).join('');
        el.innerHTML = s('svg', { width: W, height: H, role: 'img', 'aria-label': MI.esc(o.label || 'Waterfall chart') }, g);
        MI.$$('.col', el).forEach(q => { const c = b[+q.dataset.i]; q.onpointermove = e => MI.tip(`<strong>${MI.esc(c.name)}</strong>${c.text} ${MI.esc(o.unit || '')}`, e.clientX, e.clientY); q.onpointerleave = () => MI.tip(); });
      });
    },
    // Growth against risk. rows from MI.trade.all()
    bubbles(el, rows, o) {
      mount(el, W => {
        const H = o.height ? o.height() : 320, L = 34, R = 12, T = 16, B = 34, SX = 5, SY = 30;
        const xs = rows.map(r => r.yoy), lo = Math.min(-2, Math.floor(Math.min(...xs) - (W < 330 ? 4 : 2))), hi = Math.max(10, Math.ceil(Math.max(...xs) + 2)), x = v => L + (v - lo) / (hi - lo) * (W - L - R), y = v => T + (100 - v) / 100 * (H - T - B);
        const rad = v => 5 + Math.sqrt(v / Math.max(...rows.map(r => r.now))) * Math.min(20, W / 18);
        let g = [['High growth, high risk', x(SX), T, x(hi) - x(SX), y(SY) - T, 'end', '#F97316'], ['Low growth, high risk', L, T, x(SX) - L, y(SY) - T, 'start', '#EF4444'], ['High growth, low risk', x(SX), y(SY), x(hi) - x(SX), y(0) - y(SY), 'end', '#34D399'], ['Low growth, low risk', L, y(SY), x(SX) - L, y(0) - y(SY), 'start', '#9AABBF']].map(q => s('rect', { x: q[1], y: q[2], width: q[3], height: q[4], fill: q[6], opacity: .055 }) + s('text', { x: q[5] === 'end' ? q[1] + q[3] - 6 : q[1] + 6, y: q[0].includes('low risk') ? q[2] + q[4] - (W < 330 ? 21 : 7) : q[2] + 14, class: 'qd', 'text-anchor': q[5] }, W < 330 ? q[0].split(', ').map((t, i) => s('tspan', { x: q[5] === 'end' ? q[1] + q[3] - 6 : q[1] + 6, dy: i * 14 }, i ? t : t + ',')).join('') : q[0])).join('');
        g += [0, 25, 50, 75, 100].map(t => s('text', { x: L - 6, y: y(t) + 4, class: 'ax', 'text-anchor': 'end' }, t)).join('') + ticks(lo, hi, 5).map(t => s('text', { x: x(t), y: H - 18, class: 'ax', 'text-anchor': 'middle' }, F.n(t) + '%')).join('') + s('text', { x: W - R, y: H - 4, class: 'ax', 'text-anchor': 'end' }, 'Growth on a year ago') + s('text', { x: L, y: T - 5, class: 'ax' }, 'Risk exposure, 0 to 100') + s('line', { x1: x(SX), x2: x(SX), y1: T, y2: y(0), class: 'ref' }) + s('line', { x1: L, x2: W - R, y1: y(SY), y2: y(SY), class: 'ref' });
        const used = rows.map(r => ({ x: x(r.yoy), y: y(r.exposure), r: rad(r.now) })), qw = W < 330 ? 74 : 140, qh = W < 330 ? 32 : 18, boxes = [[L, T, L + qw, T + qh], [W - R - qw, T, W - R, T + qh], [L, y(0) - qh, L + qw, y(0)], [W - R - qw, y(0) - qh, W - R, y(0)]];
        g += rows.map((r, i) => ({ r, i })).sort((a, b) => b.r.now - a.r.now).map(({ r, i }) => {
          const p = used[i], on = o.selected() === r.l.id, dim = o.selected() && !on, name = r.l.name, tw = name.length * 6.5; let lab = '';
          for (const [dx, dy, an] of [[p.r + 4, 4, 'start'], [-p.r - 4, 4, 'end'], [0, -p.r - 3, 'middle'], [0, p.r + 13, 'middle'], [-p.r * .6, -p.r + 1, 'end'], [p.r * .6, p.r + 9, 'start']]) { const x0 = p.x + dx - (an === 'end' ? tw : an === 'middle' ? tw / 2 : 0), bx = [x0, p.y + dy - 10, x0 + tw, p.y + dy + 3]; if (x0 < L || bx[2] > W || bx[1] < T || bx[3] > y(0) + 4 || boxes.some(b => b[0] < bx[2] && b[2] > bx[0] && b[1] < bx[3] && b[3] > bx[1]) || used.some((u, k) => k !== i && u.x + u.r > bx[0] && u.x - u.r < bx[2] && u.y + u.r > bx[1] && u.y - u.r < bx[3])) continue; boxes.push(bx); lab = s('text', { x: p.x + dx, y: p.y + dy, class: 'lb', 'text-anchor': an }, name); break; }
          return s('g', { class: 'bub' + (on ? ' on' : ''), 'data-id': r.l.id, tabindex: 0, role: 'button', 'aria-pressed': on, 'aria-label': `${name}, growth ${F.pct(r.yoy)}, risk ${F.n(r.exposure)}`, opacity: dim ? .28 : 1 }, s('circle', { cx: p.x, cy: p.y, r: p.r, fill: MI.regionColor(r.l.region), 'fill-opacity': .72, stroke: on ? '#F1F5F9' : '#0A1626', 'stroke-width': on ? 2.5 : 2 }) + lab);
        }).join('');
        el.innerHTML = s('svg', { width: W, height: H }, g);
        MI.$$('.bub', el).forEach(b => { const r = rows.find(z => z.l.id === b.dataset.id); b.onpointermove = e => MI.tip(`<strong>${MI.esc(r.l.name)}</strong>${row(MI.regionColor(r.l.region), 'Growth', F.pct(r.yoy))}${row('transparent', 'Risk exposure', F.n(r.exposure) + '/100')}${row('transparent', 'Volume', F.n(r.now, 2) + 'M TEU')}`, e.clientX, e.clientY); b.onpointerleave = () => MI.tip(); b.onclick = () => o.onpick(r.l.id); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.onpick(r.l.id); } }; });
      });
    },
    // A collapsed table with the same figures as the chart
    table: (head, rows) => `<details class="dt"><summary>View as table</summary><div class="scroll"><table><thead><tr>${head.map(h => `<th>${MI.esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
  };
}
