// Canvas map in Mercator projection that wraps around the globe. Drag, wheel, pinch, buttons and arrow keys all work.
{
  const F = MI.fmt, TAU = Math.PI * 2, mx = lon => (lon + 180) / 360, my = lat => .5 - Math.log(Math.tan(Math.PI / 4 + Math.max(-84, Math.min(84, lat)) * Math.PI / 360)) / TAU;
  let land; const landPath = () => { if (land) return land; land = new Path2D(); for (const poly of MI.store.land.polygons) for (const ring of poly) { const south = ring.some(p => p[1] < -80); (south ? ring.map(p => [mx(p[0]), my(p[1])]) : flat(ring)).forEach((p, i) => land[i ? 'lineTo' : 'moveTo'](p[0], p[1])); land.closePath(); } return land; };
  // Route points with continuous longitudes, so a line can cross the date line
  const flat = pts => { let off = 0; return pts.map((p, i) => { if (i) { const d = p[0] - pts[i - 1][0]; if (d > 180) off -= 1; if (d < -180) off += 1; } return [mx(p[0]) + off, my(p[1])]; }); };
  const lanes = {}; const lanePath = l => lanes[l.id] = lanes[l.id] || flat(MI.route(l.from, l.to, l.avoid_suez).path);
  const mix = (a, b, t) => 'rgb(' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)).join() + ')';
  MI.growthColor = g => g < 0 ? '#F97316' : mix([74, 104, 134], [52, 238, 168], Math.min(1, g / 8));
  const LAYERS = { volume: 'Trade volume', growth: 'Trade growth', choke: 'Chokepoint risk', straits: 'Other straits', ports: 'Port congestion', routes: 'Major shipping routes', areas: 'Listed high-risk waters', added: 'Added volume' };

  MI.Map = class {
    // o: {layers:[...], off:[...], onpick(type,id), label, overlay(ctx,map)}
    constructor(el, o) {
      this.el = el; this.o = o; this.off = new Set(o.off || []); this.k = 1; this.cx = o.center ? mx(o.center[0]) : mx(68); this.cy = my(o.center ? o.center[1] : 20); this.hits = [];
      el.classList.add('map');
      el.innerHTML = `<canvas tabindex="0" role="img" aria-label="${MI.esc(o.label)}"></canvas><div class="mbar" role="group" aria-label="Map layers">${o.layers.map(k => `<button type="button" class="chip" data-l="${k}" aria-pressed="${!this.off.has(k)}">${LAYERS[k]}</button>`).join('')}</div><div class="mzoom"><button type="button" data-z="1.5" aria-label="Zoom in">+</button><button type="button" data-z="0.667" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Reset the map">⟲</button></div><div class="mkey"></div>`;
      this.cv = MI.$('canvas', el); this.g = this.cv.getContext('2d'); this.home = [this.cx, this.cy];
      el.addEventListener('click', e => { const l = e.target.closest('[data-l]'), z = e.target.closest('[data-z]'); if (l) { const k = l.dataset.l; this.off[this.off.has(k) ? 'delete' : 'add'](k); l.setAttribute('aria-pressed', !this.off.has(k)); this.key(); this.draw(); } if (z) +z.dataset.z ? this.zoom(+z.dataset.z) : this.reset(); });
      this.bind(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el); this.key(); this.size();
    }
    on(k) { return this.o.layers.includes(k) && !this.off.has(k); }
    size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const d = Math.min(2, devicePixelRatio || 1); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.d = d; this.cv.width = w * d; this.cv.height = h * d; this.base = this.o.pad && w > 1180 ? h / .8 : Math.max(w * (w < 600 ? 1.5 : 1), h / .72); this.draw(); }
    get S() { return this.base * this.k; }
    clamp() { this.k = Math.max(1, Math.min(24, this.k)); const half = this.h / 2 / this.S; this.cy = Math.max(.08 + half, Math.min(.8 - half, this.cy)); if (2 * half > .72) this.cy = this.o.pad && this.w > 1180 ? Math.max(.44, my(-34.4) - (this.h / 2 - this.pad[3] - 26) / this.S) : .44; this.cx -= Math.floor(this.cx); }
    reset() { this.go(this.home[0], this.home[1], 1); }
    zoom(f, px = this.w / 2, py = this.h / 2) { const x = this.cx + (px - this.w / 2) / this.S, y = this.cy + (py - this.h / 2) / this.S; this.k = Math.max(1, Math.min(24, this.k * f)); this.cx = x - (px - this.w / 2) / this.S; this.cy = y - (py - this.h / 2) / this.S; this.draw(); }
    go(x, y, k) { if (MI.calm()) { this.cx = x; this.cy = y; this.k = k; return this.draw(); } const a = [this.cx, this.cy, this.k], t0 = performance.now(), dx = ((x - a[0] + 1.5) % 1 + 1) % 1 - .5, id = this.anim = {}; const f = t => { if (this.anim !== id) return; const q = Math.min(1, (t - t0) / 450), e = 1 - (1 - q) ** 3; this.cx = a[0] + dx * e; this.cy = a[1] + (y - a[1]) * e; this.k = a[2] * (k / a[2]) ** e; this.draw(); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    focus(lon, lat, k = 3) { this.go(mx(lon), my(lat), k); }
    // Bring a lane into the space left of the details panel
    // Space covered by panels. Top and bottom are measured, because the layer buttons and legend wrap in narrow windows
    get pad() { if (!(this.w > 1180 && this.o.pad)) return [0, 0, 0, 0]; const b = MI.$('.mbar', this.el), k = MI.$('.mkey', this.el); return [this.o.pad[0], b.offsetTop + b.offsetHeight, this.o.pad[2], this.h - k.offsetTop]; }
    fit(l, panel = 0) { const [pl, pt, pr, pb] = this.o.pad ? this.pad : [0, 0, panel, 0]; const p = lanePath(l), xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), k = Math.max(1, Math.min(2.4, Math.min((this.w - pl - pr) * .8 / (b - a), (this.h - pt - pb) * .7 / (d - c)) / this.base)); this.go((a + b) / 2 + (pr - pl) / 2 / (this.base * k), (c + d) / 2 + (pb - pt) / 2 / (this.base * k), k); }
    follow() { const id = MI.state.lane; if (id && id !== this.seenLane && this.w > 600) this.fit(MI.trade.get(id), 345); else this.draw(); this.seenLane = id; }
    px(lon, lat) { let x = mx(lon) - this.cx; x -= Math.round(x); return [this.w / 2 + x * this.S, this.h / 2 + (my(lat) - this.cy) * this.S]; }
    bind() {
      const c = this.cv, pts = new Map(); let moved = 0, span = 0;
      c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = 0; span = 0; this.anim = null; };
      c.onpointermove = e => {
        const p = pts.get(e.pointerId), q = [e.offsetX, e.offsetY];
        if (!p) { const h = this.hit(...q); c.style.cursor = h ? 'pointer' : 'grab'; MI.tip(h ? h.tip : '', e.clientX, e.clientY); return; }
        if (pts.size === 1) { const dx = q[0] - p[0], dy = q[1] - p[1]; moved += Math.abs(dx) + Math.abs(dy); this.cx -= dx / this.S; this.cy -= dy / this.S; pts.set(e.pointerId, q); MI.tip(); if (moved > 3) this.draw(); }
        else { pts.set(e.pointerId, q); const [a, b] = [...pts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) this.zoom(n / span, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); span = n; moved = 99; }
      };
      c.onpointerup = e => { pts.delete(e.pointerId); span = 0; if (moved < 6) { const h = this.hit(e.offsetX, e.offsetY, e.pointerType === 'touch' ? 16 : 7); this.o.onpick && this.o.onpick(h ? h.type : null, h ? h.id : null); } };
      c.onpointercancel = e => { pts.delete(e.pointerId); span = 0; }; c.onpointerleave = () => MI.tip();
      c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey && !this.el.closest('.fit')) return; e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
      c.ondblclick = e => this.zoom(1.8, e.offsetX, e.offsetY);
      c.onkeydown = e => { const m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (m) { e.preventDefault(); this.cx += m[0] / this.S; this.cy += m[1] / this.S; this.draw(); } else if (e.key === '+' || e.key === '=') this.zoom(1.4); else if (e.key === '-') this.zoom(1 / 1.4); else if (e.key === 'Escape') this.o.onpick && this.o.onpick(null); };
    }
    hit(x, y, pad = 6) {
      let best = null, bd = 1e9;
      for (const h of this.hits) if (h.r) { const d = Math.hypot(h.x - x, h.y - y) - h.r; if (d < pad && d < bd) { bd = d; best = h; } }
      if (best) return best;
      for (const h of this.hits) if (h.line) for (let i = 1; i < h.line.length; i++) { const [ax, ay] = h.line[i - 1], [bx, by] = h.line[i], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)), d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) - h.w / 2; if (d < pad && d < bd) { bd = d; best = h; } }
      return best;
    }
    key() {
      const k = [], G = MI.growthColor; if (this.on('volume')) k.push('<span><i class="kw"></i>Line width: trade volume</span>'); if (this.on('growth')) k.push(`<span><i class="kg" style="background:linear-gradient(90deg,${G(0)},${G(8)})"></i>Growth 0 to 8%+</span><span><i style="--c:${G(-1)}"></i>Shrinking</span>`);
      if (this.on('choke')) k.push(['Low', 'Moderate', 'High', 'Critical'].map(l => `<span><i style="--c:${MI.levelColor(l)}"></i>${l}</span>`).join('')); if (this.on('straits')) k.push('<span><i class="ks"></i>Traffic only, no risk score</span>'); if (this.on('areas')) k.push('<span><i class="kd"></i>Listed area, location only</span>'); if (this.on('added')) k.push('<span><i class="ko"></i>Circle: TEU added in a year</span>');
      MI.$('.mkey', this.el).innerHTML = k.join('');
    }
    draw() {
      if (!this.w) return; this.clamp(); const g = this.g, { w, h, d, S } = this, n = MI.state.weeks, sel = MI.state.lane; this.hits = []; const boxes = [];
      g.setTransform(d, 0, 0, d, 0, 0); const sea = g.createLinearGradient(0, 0, 0, h); const photo = this.el.closest('.stagemap'); if (photo) g.clearRect(0, 0, w, h); sea.addColorStop(0, photo ? 'rgba(5,14,27,.78)' : '#050E1B'); sea.addColorStop(1, photo ? 'rgba(7,21,36,.82)' : '#071524'); g.fillStyle = sea; g.fillRect(0, 0, w, h); const glow = g.createRadialGradient(w * .74, -h * .25, 0, w * .74, -h * .25, h * 1.25); glow.addColorStop(0, 'rgba(64,140,200,.24)'); glow.addColorStop(1, 'rgba(64,140,200,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
      const copies = []; for (let c = Math.floor(this.cx - w / 2 / S) - 1; c <= Math.ceil(this.cx + w / 2 / S) + 1; c++) copies.push(c);
      g.strokeStyle = 'rgba(190,225,250,.07)'; g.lineWidth = 1; g.beginPath(); for (let a = -80; a <= 80; a += 20) { const y = h / 2 + (my(a) - this.cy) * S; g.moveTo(0, y); g.lineTo(w, y); } for (const c of copies) for (let a = -180; a < 180; a += 30) { const x = w / 2 + (mx(a) + c - this.cx) * S; if (x > 0 && x < w) { g.moveTo(x, 0); g.lineTo(x, h); } } g.stroke();
      for (const c of copies) { g.setTransform(d * S, 0, 0, d * S, d * (w / 2 + (c - this.cx) * S), d * (h / 2 - this.cy * S)); g.fillStyle = '#13293D'; g.fill(landPath(), 'evenodd'); g.lineWidth = .8 / S; g.strokeStyle = '#3D6580'; g.stroke(landPath()); }
      g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round';
      const text = (t, x, y, o = {}) => { g.font = `${o.b ? 600 : 500} ${o.s || 11.5}px Inter, system-ui, sans-serif`; const tw = g.measureText(t).width, tries = o.c ? [[-tw / 2, 0]] : [[(o.r || 0) + 6, 4], [-(o.r || 0) - 6 - tw, 4], [-tw / 2, -(o.r || 0) - 7], [-tw / 2, (o.r || 0) + 15]]; for (const [dx, dy] of tries) { const b = [x + dx - 2, y + dy - 11, x + dx + tw + 2, y + dy + 4]; if (b[0] < 2 || b[2] > w - 2 || b[1] < 2 || b[3] > h - 2 || (!o.force && boxes.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]))) continue; boxes.push(b); g.lineWidth = 3; g.strokeStyle = 'rgba(4,10,20,.9)'; g.strokeText(t, x + dx, y + dy); g.fillStyle = o.f || '#F1F5F9'; g.fillText(t, x + dx, y + dy); return true; } return false; };
      const all = MI.trade.all(n), vmax = Math.max(...all.map(r => r.now)), amax = Math.max(...all.map(r => Math.abs(r.added)));
      const toPx = (p, c) => p.map(q => [w / 2 + (q[0] + c - this.cx) * S, h / 2 + (q[1] - this.cy) * S]);
      const stroke = (L, col, lw, dash = [], a = 1) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash); g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
      // Main sea routes under everything else
      if (this.on('routes')) { if (!this.net) this.net = MI.store.network.chains.map(flat); for (const c of copies) for (const p of this.net) { const L = toPx(p, c); if (L.some(q => q[0] > -200 && q[0] < w + 200)) stroke(L, '#8CBFD0', 1, [2, 4], .34); } }
      const laneLayer = this.o.layers.some(k => ['volume', 'growth', 'added'].includes(k)) && (this.on('volume') || this.on('growth') || this.on('added')), labels = [];
      if (laneLayer) {
        const rows = all.slice().sort((a, b) => (a.l.id === sel) - (b.l.id === sel) || b.now - a.now), zf = Math.min(1.6, this.k ** .25);
        rows.forEach(r => {
          const id = r.l.id, on = id === sel, i = all.indexOf(r) - 4, lw = (this.on('volume') ? 1.6 + r.now / vmax * 6.5 : this.o.layers.includes('added') ? 1.4 + Math.abs(r.added) / amax * 5 : 2.4) * zf, col = this.on('growth') ? MI.growthColor(r.yoy) : '#34D399', gap = Math.min(3.2, 2.2 * zf);
          for (const c of copies) {
            const P = toPx(lanePath(r.l), c); if (!P.some(q => q[0] > -60 && q[0] < w + 60) && !(Math.min(...P.map(q => q[0])) < 0 && Math.max(...P.map(q => q[0])) > w)) continue;
            // Lanes that share water run side by side
            const L = P.map((q, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = k === 0 || k === P.length - 1 ? 0 : 1; let nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m; if (r.l.from === 'santos' || r.l.from === 'jebelali') { nx = -nx; ny = -ny; } return [q[0] + nx * i * gap * e, q[1] + ny * i * gap * e]; });
            stroke(L, col, lw + 5, [], (sel && !on ? .03 : .13)); stroke(L, on ? '#F1F5F9' : col, lw + (on ? 2.5 : 0), [], sel && !on ? .2 : .92); if (on) stroke(L, col, lw, []);
            const m = L[Math.floor(L.length * .55)]; labels.push({ r, L, on, m });
            this.hits.push({ type: 'lane', id, line: L, w: lw, tip: `<strong>${MI.esc(r.l.name)}</strong><div class="tr"><i style="background:${col}"></i><span>Growth</span><b>${F.pct(r.yoy)}</b></div><div class="tr"><i></i><span>Volume</span><b>${F.n(r.now, 2)}M TEU</b></div><div class="tr"><i></i><span>Risk exposure</span><b>${F.n(r.exposure)}/100</b></div>` });
          }
        });
      }
      if (this.o.overlay) this.o.overlay(g, this, stroke, toPx, flat, copies);
      if (this.on('areas')) for (const a of MI.store['listed-areas'].areas) { const [x, y] = this.px(a.lon, a.lat), q = 6; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.closePath(); g.fillStyle = 'rgba(239,68,68,.25)'; g.fill(); g.strokeStyle = '#FCA5A5'; g.lineWidth = 1.5; g.setLineDash([3, 2]); g.stroke(); g.setLineDash([]); boxes.push([x - 7, y - 7, x + 7, y + 7]); this.hits.push({ type: 'area', id: a.id, x, y, r: 7, tip: `<strong>${MI.esc(a.name)}</strong><div>On the insurers’ list of 16 September 2026. The marker shows the general location, not the boundary.</div>` }); }
      if (this.on('ports')) for (const p of MI.port.all()) { const [x, y] = this.px(p.lon, p.lat), wt = MI.port.wait(p, n), lv = MI.port.level(wt), r = 2.5 + wt / 14; if (x < -20 || x > w + 20) continue; const on = MI.state.port === p.id; g.beginPath(); g.rect(x - r * .8, y - r * .8, r * 1.6, r * 1.6); g.fillStyle = MI.levelColor(lv) + 'CC'; g.fill(); g.lineWidth = on ? 2.5 : 1.2; g.strokeStyle = on ? '#fff' : '#040A14'; g.stroke(); boxes.push([x - r, y - r, x + r, y + r]); this.hits.push({ type: 'port', id: p.id, x, y, r, tip: `<strong>${MI.esc(p.name)}, ${MI.esc(p.country)}</strong><div class="tr"><i style="background:${MI.levelColor(lv)}"></i><span>Average wait</span><b>${F.n(wt)} h</b></div>` }); if (on || this.k > 2.6 || lv === 'Critical') labels.push({ p, x, y, r, on }); }
      if (this.on('straits')) for (const p of MI.flow.all()) { if (MI.flow.scored(p.id)) continue; const [x, y] = this.px(p.lon, p.lat), t = MI.flow.now(p.id, n), r = 3 + Math.sqrt(t.now) / 2.6, on = MI.state.choke === p.id; if (x < -20 || x > w + 20) continue; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = 'rgba(4,10,20,.55)'; g.fill(); g.lineWidth = on ? 3 : 1.8; g.strokeStyle = on ? '#fff' : '#8FC7EE'; g.stroke(); boxes.push([x - r, y - r, x + r, y + r]); this.hits.push({ type: 'choke', id: p.id, x, y, r, tip: `<strong>${MI.esc(p.name)}</strong><div class="tr"><i></i><span>Recorded transits a day</span><b>${F.n(t.now, 1)}</b></div><div class="tr"><i></i><span>Against 2023</span><b>${F.pct(t.change, 0)}</b></div><div>Not risk scored</div>` }); if (on || this.w >= 700) labels.push({ s: p, x, y, r, on, v: t.now }); }
      if (this.on('choke')) for (const c of MI.risk.points()) { const sc = MI.risk.score(c, n), lv = MI.level(sc), col = MI.levelColor(lv), r = 4 + sc / 100 * (this.w < 500 ? 9 : 13), [x, y] = this.px(c.lon, c.lat), on = MI.state.choke === c.id; g.beginPath(); g.arc(x, y, r + 5, 0, TAU); g.fillStyle = col + '2E'; g.fill(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col + 'E6'; g.fill(); g.lineWidth = on ? 3 : 1.5; g.strokeStyle = on ? '#fff' : '#040A14'; g.stroke(); boxes.push([x - r, y - r, x + r, y + r]); this.hits.push({ type: 'choke', id: c.id, x, y, r, tip: `<strong>${MI.esc(c.name)}</strong><div class="tr"><i style="background:${col}"></i><span>${lv} risk</span><b>${F.n(sc)}/100</b></div><div class="tr"><i></i><span>Recorded transits a day</span><b>${F.n(MI.risk.traffic(c, n).now, 1)}</b></div><div class="tr"><i></i><span>Against 2023</span><b>${F.pct(MI.risk.traffic(c, n).change, 0)}</b></div>` }); labels.push({ c, x, y, r, sc, on }); }
      if (this.on('added')) for (const r of all) { const e = lanePath(r.l), q = r.l.id === 'intra-asia' ? e[Math.floor(e.length * .6)] : e[r.l.id === 'south-america-asia' ? 0 : e.length - 1]; let x = q[0] - this.cx; x -= Math.round(x); x = w / 2 + x * S; const y = h / 2 + (q[1] - this.cy) * S, R = 4 + Math.sqrt(Math.abs(r.added) / amax) * (w < 500 ? 16 : 24), col = MI.growthColor(r.yoy); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = col.startsWith('#') ? col + '55' : col.replace('rgb', 'rgba').replace(')', ',.35)'); g.fill(); g.strokeStyle = r.l.id === sel ? '#fff' : col; g.lineWidth = 1.8; g.stroke(); this.hits.push({ type: 'lane', id: r.l.id, x, y, r: R, tip: `<strong>${MI.esc(r.l.name)}</strong><div class="tr"><i style="background:${col}"></i><span>Change in a year</span><b>${F.sign(r.added * 1000, 0)}K TEU</b></div>` }); text(`${r.l.name} ${F.sign(r.added * 1000, 0)}K`, x, y, { r: R, b: 1 }); }
      const [pl, pt, pr, pb] = this.pad, in_ = p => p[0] > 60 + pl && p[0] < w - 60 - pr && p[1] > 50 + pt && p[1] < h - 40 - pb, free = p => in_(p) && !boxes.some(b => p[0] > b[0] - 14 && p[0] < b[2] + 14 && p[1] > b[1] - 14 && p[1] < b[3] + 14);
      // Risk warnings go first, so names make room for them
      labels.filter(q => q.L).forEach(q => { const long = q.L.flatMap((p, i) => i ? [[(p[0] + q.L[i - 1][0]) / 2, (p[1] + q.L[i - 1][1]) / 2], p] : [p]); q.warn = q.r.exposure >= 50 && !this.on('added'); q.m = q.warn && long.find(free) || (in_(q.m) ? q.m : q.L.find(in_)); if (!q.m || !q.warn) return; const m = q.m; g.beginPath(); g.moveTo(m[0], m[1] - 9); g.lineTo(m[0] + 9, m[1] + 7); g.lineTo(m[0] - 9, m[1] + 7); g.closePath(); g.fillStyle = MI.levelColor(q.r.level); g.fill(); g.strokeStyle = '#040A14'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#040A14'; g.font = '700 11px Inter, sans-serif'; g.fillText('!', m[0] - 1.6, m[1] + 5); boxes.push([m[0] - 9, m[1] - 9, m[0] + 9, m[1] + 7]); this.hits.unshift({ type: 'lane', id: q.r.l.id, x: m[0], y: m[1], r: 9, tip: `<strong>${MI.esc(q.r.l.name)}</strong><div>${q.r.level} risk exposure, ${F.n(q.r.exposure)}/100</div>` }); });
      labels.filter(q => q.c).sort((a, b) => b.on - a.on || b.sc - a.sc).forEach(q => text(this.w < 500 ? q.c.name : `${q.c.name} ${F.n(q.sc)}`, q.x, q.y, { r: q.r, b: 1 }));
      labels.filter(q => q.s).sort((a, b) => b.on - a.on || b.v - a.v).forEach(q => text(q.s.name.replace(/ (Strait|Passage|Channel)$/, ''), q.x, q.y, { r: q.r, b: q.on, s: 11, f: '#BFE0F6' }));
      labels.filter(q => q.p).forEach(q => text(q.p.name, q.x, q.y, { r: q.r, f: '#D3DDE8' }));
      if (!this.on('added')) labels.filter(q => q.L && q.m).sort((a, b) => b.on - a.on).forEach(q => text(q.r.l.name, q.m[0], q.m[1], { r: q.warn ? 9 : 5, b: q.on, f: q.on ? '#fff' : '#C3ECE6' }));
    }
  };
}
