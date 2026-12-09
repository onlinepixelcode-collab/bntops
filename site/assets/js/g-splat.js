/* B&T OPS — "Paint Splat Tactics": a turn-based paintball squad game for the arcade page. Original game, Pixel Code. */
(function () {
  'use strict';
  const box = document.querySelector('[data-arcade="splat"]'); if (!box) return;
  const $ = s => box.querySelector(s);
  const stage = $('[data-a-stage]'), cv = stage && stage.querySelector('canvas'); if (!cv) return;
  const cx = cv.getContext('2d');
  const hudEl = $('[data-a-hud]'), scrStart = $('[data-a-start]'), scrEnd = $('[data-a-end]'), live = $('[data-a-live]');
  const html = document.documentElement;
  const BEST_KEY = 'bnt-splat-best', MUTE_KEY = 'bnt-qd-mute';
  const ROUNDS = 10, MOVE = 3, RANGE = 5, TOP = 44, BOT = 58, RED = '#E5483B', INK = '#0A0A09';
  const FONT = px => `800 ${Math.round(px)}px "Barlow Condensed", sans-serif`;
  const RANKS = [{ n: 'Rookie', s: 0 }, { n: 'Squad Leader', s: 400 }, { n: 'Field Marshal', s: 1500 }, { n: 'Paint Legend', s: 2000 }];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const best = () => +store.get(BEST_KEY) || 0;
  const reduced = () => html.classList.contains('reduced');
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- HUD + controls ---------- */
  if (hudEl) hudEl.innerHTML = '<div><span>Round</span><b data-h="round">1/10</b></div><div><span>Your team</span><b data-h="you">3</b></div><div><span>Their team</span><b data-h="them">3</b></div><div><span>Best</span><b data-h="best">0</b></div>';
  const hud = k => hudEl && hudEl.querySelector(`[data-h="${k}"]`);

  const bar = document.createElement('div');
  bar.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:${BOT}px;display:none;align-items:center;justify-content:center;gap:10px;padding:0 10px;z-index:1`;
  const mkBtn = t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--line btn--sm'; b.textContent = t; b.style.cssText = 'min-height:44px;flex:0 1 170px;padding-inline:14px'; return b; };
  const bHold = mkBtn('Hold'), bEnd = mkBtn('End turn');
  bar.append(bHold, bEnd);
  stage.insertBefore(bar, scrStart || null);

  let muted = store.get(MUTE_KEY) === '1';
  const bMute = document.createElement('button');
  bMute.type = 'button'; bMute.className = 'play__ctl'; bMute.setAttribute('aria-label', 'Mute sound');
  bMute.style.cssText = 'position:absolute;top:0;right:4px;width:44px;height:44px;display:grid;place-items:center;color:rgb(var(--pc));z-index:3;background:none;border:0;cursor:pointer';
  stage.appendChild(bMute);
  function paintMute() {
    bMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
    bMute.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>' +
      (muted ? '<path d="M17 9.5l5 5M22 9.5l-5 5"/>' : '<path d="M16.5 8.8a4.5 4.5 0 0 1 0 6.4M19.2 6.2a8.2 8.2 0 0 1 0 11.6"/>') + '</svg>';
  }
  paintMute();
  bMute.addEventListener('click', () => { muted = !muted; store.set(MUTE_KEY, muted ? '1' : '0'); paintMute(); if (!muted) sfx.tick(); });

  /* ---------- sound ---------- */
  let actx = null, noiseBuf = null;
  function ac() {
    if (muted) return null;
    if (!actx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { actx = new A(); } catch (e) { return null; } }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(f0, f1, dur, type, vol) {
    const a = ac(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), gn = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, freq, q, vol, ft) {
    const a = ac(); if (!a) return;
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * .4 | 0, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain();
    s.buffer = noiseBuf; f.type = ft || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(a.destination); s.start(t); s.stop(t + dur + .02);
  }
  const sfx = {
    tick() { tone(900, 0, .028, 'square', .025); },
    thup() { tone(230, 70, .09, 'sine', .28); noise(.05, 1600, .7, .08, 'lowpass'); },
    splat() { noise(.18, 650, .8, .26); tone(150, 55, .14, 'triangle', .14); },
    miss() { noise(.1, 1300, 1.2, .12); }
  };
  const buzz = () => { const ua = navigator.userActivation; if (!muted && navigator.vibrate && (!ua || ua.hasBeenActive)) try { navigator.vibrate(45); } catch (e) { /* ignore */ } };

  /* ---------- colours (read at draw time, follow the theme) ---------- */
  let FGT = '239,236,229', FG = 'rgb(239,236,229)', BG = '#0A0A09', AC = '#F28C28';
  function syncCols() {
    const cs = getComputedStyle(box), pc = cs.getPropertyValue('--pc').trim();
    if (pc) FGT = pc.split(/\s+/).join(',');
    FG = `rgb(${FGT})`;
    BG = cs.getPropertyValue('--pbg').trim() || BG;
    AC = getComputedStyle(html).getPropertyValue('--accent').trim() || AC;
  }
  const fga = a => `rgba(${FGT},${a})`;

  /* ---------- state ---------- */
  const g = { live: false, phase: 'idle', C: 7, R: 9, horiz: false, cells: [], units: [], splats: [], fx: [], round: 1, sel: null, reach: null, targets: null, busy: false, shots: 0, hits: 0, rng: Math.random, msg: '' };
  const K = (c, r) => r * g.C + c;
  const inB = (c, r) => c >= 0 && r >= 0 && c < g.C && r < g.R;
  const cover = (c, r) => inB(c, r) ? g.cells[K(c, r)] : 0;
  const alive = t => g.units.filter(u => u.team === t && u.alive);
  const unitAt = (c, r) => g.units.find(u => u.alive && u.c === c && u.r === r);

  /* mirrored map: built in (depth, lateral) space, then rotated 180° for the other side */
  function genMap(seed) {
    const rng = mulberry(seed), { C, R, horiz } = g, D = horiz ? C : R, L = horiz ? R : C;
    const toCell = (d, l) => horiz ? [d, l] : [l, R - 1 - d];
    const cl = (L - 1) / 2;
    let m = null;
    for (let attempt = 0; attempt < 120; attempt++) {
      m = new Array(D * L).fill(0);
      const halfOK = (d, l) => d >= 1 && l >= 0 && l < L && (d < (D - 1) / 2 || (D % 2 === 1 && d === (D - 1) / 2 && l < cl));
      const free = (d, l) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const dd = d + a, ll = l + b; if (dd >= 0 && dd < D && ll >= 0 && ll < L && m[dd * L + ll]) return false; } return true; };
      const want = horiz ? 5 : 4; let placed = 0;
      for (let tries = 0; tries < 200 && placed < want; tries++) {
        const d = 1 + (rng() * (D / 2) | 0), l = rng() * L | 0;
        const wall = placed < 2 || rng() < .45, along = rng() < .7;
        const cells = [[d, l]]; if (wall) cells.push(along ? [d, l + 1] : [d + 1, l]);
        if (!cells.every(([a, b]) => halfOK(a, b) && free(a, b) && free(D - 1 - a, L - 1 - b))) continue;
        cells.forEach(([a, b]) => { m[a * L + b] = wall ? 2 : 1; m[(D - 1 - a) * L + (L - 1 - b)] = wall ? 2 : 1; });
        placed++;
      }
      if (placed < want - 1) continue;
      // every open tile must connect
      const open = m.reduce((n, v) => n + (v ? 0 : 1), 0), seen = new Uint8Array(D * L), q = [0]; seen[0] = 1; let n = 0;
      while (q.length) { const i = q.pop(); n++; const d = i / L | 0, l = i % L; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const dd = d + a, ll = l + b; if (dd >= 0 && dd < D && ll >= 0 && ll < L && !m[dd * L + ll] && !seen[dd * L + ll]) { seen[dd * L + ll] = 1; q.push(dd * L + ll); } }); }
      if (n === open) break;
    }
    g.cells = new Array(C * R).fill(0);
    for (let d = 0; d < D; d++) for (let l = 0; l < L; l++) { const [c, r] = toCell(d, l); g.cells[r * C + c] = m[d * L + l]; }
    const lanes = [1, Math.floor(cl), L - 2];
    g.units = [];
    lanes.forEach((l, i) => { const [c, r] = toCell(0, l); g.units.push({ team: 'p', n: i + 1, c, r, x: c, y: r, alive: true, acted: false }); });
    lanes.forEach((l, i) => { const [c, r] = toCell(D - 1, L - 1 - l); g.units.push({ team: 'e', n: i + 1, c, r, x: c, y: r, alive: true, acted: false }); });
  }

  function newGame(seed) {
    Object.assign(g, pickDims());
    g.rng = mulberry(seed ^ 0x5bd1e995);
    genMap(seed);
    Object.assign(g, { splats: [], fx: [], round: 1, sel: null, reach: null, targets: null, busy: false, shots: 0, hits: 0, msg: '' });
    layout();
  }

  /* ---------- rules ---------- */
  function los(a, b) {
    const x0 = a.c + .5, y0 = a.r + .5, x1 = b.c + .5, y1 = b.r + .5, len = Math.hypot(x1 - x0, y1 - y0), steps = Math.ceil(len / .08);
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, c = Math.floor(x), r = Math.floor(y);
      if ((c === a.c && r === a.r) || (c === b.c && r === b.r)) continue;
      const v = cover(c, r); if (!v) continue;
      const fx = x - c, fy = y - r;
      if (v === 2 && fx > .06 && fx < .94 && fy > .06 && fy < .94) return false;
      if (v === 1 && Math.hypot(fx - .5, fy - .5) < .36) return false;
    }
    return true;
  }
  const dist = (a, b) => Math.hypot(a.c - b.c, a.r - b.r);
  const inRange = (a, b) => dist(a, b) <= RANGE + .01;
  function coverFor(a, b) { // cover tile next to the target, between shooter (a) and target (b)
    const dx = a.c - b.c, dy = a.r - b.r, len = Math.hypot(dx, dy) || 1; let found = null, bestCos = .5;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      if ((!i && !j) || !cover(b.c + i, b.r + j)) continue;
      const cs = (i * dx + j * dy) / (Math.hypot(i, j) * len);
      if (cs > bestCos) { bestCos = cs; found = { c: b.c + i, r: b.r + j }; }
    }
    return found;
  }
  function chance(a, b) {
    let p = 75 - 10 * Math.max(0, Math.round(dist(a, b)) - 2);
    if (coverFor(a, b)) p -= 35;
    return Math.max(10, p);
  }
  function targetsFor(u) {
    return alive(u.team === 'p' ? 'e' : 'p').filter(t => inRange(u, t) && los(u, t)).map(t => ({ u: t, p: chance(u, t) }));
  }
  function reach(u) { // BFS up to MOVE steps, blocked by cover and live units
    const map = new Map(), q = [[u.c, u.r]]; map.set(K(u.c, u.r), { d: 0, prev: -1 });
    while (q.length) {
      const [c, r] = q.shift(), cur = map.get(K(c, r)); if (cur.d >= MOVE) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
        const nc = c + a, nr = r + b, k = K(nc, nr);
        if (!inB(nc, nr) || cover(nc, nr) || map.has(k) || unitAt(nc, nr)) return;
        map.set(k, { d: cur.d + 1, prev: K(c, r) }); q.push([nc, nr]);
      });
    }
    return map;
  }
  function pathTo(map, c, r) { const p = []; let k = K(c, r); while (k !== -1) { p.unshift([k % g.C, k / g.C | 0]); k = map.get(k).prev; } return p; }
  function distMap(from) {
    const d = new Array(g.C * g.R).fill(99), q = [];
    from.forEach(u => { d[K(u.c, u.r)] = 0; q.push([u.c, u.r]); });
    while (q.length) {
      const [c, r] = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const nc = c + a, nr = r + b; if (inB(nc, nr) && !cover(nc, nr) && d[K(nc, nr)] > d[K(c, r)] + 1) { d[K(nc, nr)] = d[K(c, r)] + 1; q.push([nc, nr]); } });
    }
    return d;
  }
  const nearCover = (c, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && cover(c + i, r + j)) return true; return false; };

  /* ---------- layout ---------- */
  let W = 0, H = 0, dpr = 1, T = 40, ox = 0, oy = 0;
  function pickDims() {
    const aw = W - 16, ah = H - TOP - BOT;
    // pick whichever layout gives the bigger tiles (portrait rows 9 → 7 on short phone stages)
    const R = Math.min(aw / 7, ah / 9) >= 40 ? 9 : Math.min(aw / 7, ah / 8) >= 38 ? 8 : 7;
    const tp = Math.min(aw / 7, ah / R), tl = Math.min(aw / 11, ah / 7);
    if (tp >= tl) return { C: 7, R, horiz: false };
    return { C: 11, R: 7, horiz: true };
  }
  function layout() {
    T = Math.max(16, Math.floor(Math.min((W - 16) / g.C, (H - TOP - BOT) / g.R)));
    ox = Math.round((W - g.C * T) / 2);
    oy = TOP + Math.max(0, Math.round((H - TOP - BOT - g.R * T) / 2));
  }
  function size() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (g.phase === 'idle') { const d = pickDims(); if (!g.cells.length || d.C !== g.C || d.R !== g.R) newGame(7); }
    layout(); draw();
  }

  /* ---------- animation ---------- */
  let raf = 0; const anims = new Set();
  function tween(ms, fn) {
    return new Promise(res => {
      if (reduced() || ms <= 0) { fn(1); draw(); res(); return; }
      anims.add({ t0: performance.now(), ms, fn, res }); kick();
    });
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    anims.forEach(a => { const k = Math.min(1, Math.max(0, (now - a.t0) / a.ms)); a.fn(k); if (k >= 1) { anims.delete(a); a.res(); } });
    draw(); if (anims.size) kick();
  }
  const wait = ms => new Promise(r => setTimeout(r, reduced() ? ms * .6 : ms));

  /* ---------- drawing ---------- */
  const px = c => ox + (c + .5) * T, py = r => oy + (r + .5) * T;
  function mkSplat(x, y, team, size) {
    const rnd = Math.random, n = 13, pts = [], drops = [];
    for (let i = 0; i < n; i++) pts.push(.72 + rnd() * .5);
    for (let i = 0; i < 5; i++) drops.push({ a: rnd() * Math.PI * 2, d: 1.15 + rnd() * .55, s: .06 + rnd() * .07 });
    return { x, y, team, size, pts, drops, rot: rnd() * 6.28, k: 0 };
  }
  function drawSplat(s) {
    const k = easeOut(s.k), R = s.size * T * k, X = ox + (s.x + .5) * T, Y = oy + (s.y + .5) * T, n = s.pts.length;
    if (R <= .5) return;
    cx.save(); cx.globalAlpha = .88; cx.fillStyle = s.team === 'p' ? AC : RED; cx.beginPath();
    const P = i => { const a = s.rot + i / n * Math.PI * 2, rr = R * s.pts[i % n]; return [X + Math.cos(a) * rr, Y + Math.sin(a) * rr]; };
    let [ax, ay] = P(0), [bx, by] = P(1); cx.moveTo((ax + bx) / 2, (ay + by) / 2);
    for (let i = 1; i <= n; i++) { [ax, ay] = P(i); [bx, by] = P(i + 1); cx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }
    cx.fill();
    s.drops.forEach(d => { cx.beginPath(); cx.arc(X + Math.cos(d.a + s.rot) * R * d.d, Y + Math.sin(d.a + s.rot) * R * d.d, Math.max(1, d.s * T * k), 0, 7); cx.fill(); });
    cx.restore();
  }
  function drawCover() {
    for (let r = 0; r < g.R; r++) for (let c = 0; c < g.C; c++) {
      const v = cover(c, r); if (!v) continue;
      const X = ox + c * T, Y = oy + r * T;
      if (v === 1) { // barrel
        cx.fillStyle = BG; cx.strokeStyle = FG; cx.lineWidth = 1.5;
        cx.beginPath(); cx.arc(X + T / 2, Y + T / 2, T * .34, 0, 7); cx.fill(); cx.stroke();
        cx.strokeStyle = fga(.45); cx.lineWidth = 1.2; cx.beginPath(); cx.arc(X + T / 2, Y + T / 2, T * .2, 0, 7); cx.stroke();
      } else { // low wall / bunker: hatched, merged with wall neighbours
        const ins = Math.max(3, T * .1), L = cover(c - 1, r) === 2, Rt = cover(c + 1, r) === 2, U = cover(c, r - 1) === 2, Dn = cover(c, r + 1) === 2;
        const x0 = X + (L ? 0 : ins), x1 = X + T - (Rt ? 0 : ins), y0 = Y + (U ? 0 : ins), y1 = Y + T - (Dn ? 0 : ins);
        cx.fillStyle = BG; cx.fillRect(x0, y0, x1 - x0, y1 - y0);
        cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip();
        cx.strokeStyle = fga(.42); cx.lineWidth = 1; cx.beginPath();
        const step = Math.max(5, T / 7), off = ((X + Y) % step);
        for (let i = -T - off; i < T * 2; i += step) { cx.moveTo(X + i, Y + T); cx.lineTo(X + i + T, Y); }
        cx.stroke(); cx.restore();
        cx.strokeStyle = FG; cx.lineWidth = 1.5; cx.beginPath();
        if (!L) { cx.moveTo(x0, y0); cx.lineTo(x0, y1); }
        if (!Rt) { cx.moveTo(x1, y0); cx.lineTo(x1, y1); }
        if (!U) { cx.moveTo(x0, y0); cx.lineTo(x1, y0); }
        if (!Dn) { cx.moveTo(x0, y1); cx.lineTo(x1, y1); }
        cx.stroke();
      }
    }
  }
  function drawUnit(u) {
    const X = px(u.x), Y = py(u.y), rad = T * .3;
    cx.save();
    if (!u.alive) {
      cx.globalAlpha = .55; cx.strokeStyle = FG; cx.lineWidth = 1.4; cx.setLineDash([3, 3]);
      cx.beginPath(); cx.arc(X, Y, rad, 0, 7); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = FG; cx.font = FONT(T * .3); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(u.team === 'p' ? String(u.n) : 'OUT', X, Y + 1); cx.restore(); return;
    }
    if (u.team === 'p') {
      if (g.live && g.phase !== 'enemy' && u.acted) cx.globalAlpha = .42;
      cx.fillStyle = AC; cx.beginPath(); cx.arc(X, Y, rad, 0, 7); cx.fill();
      cx.fillStyle = INK; cx.font = FONT(T * .38); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(u.n), X, Y + T * .02);
    } else {
      cx.fillStyle = BG; cx.strokeStyle = FG; cx.lineWidth = 1.6;
      cx.beginPath(); cx.arc(X, Y, rad, 0, 7); cx.fill(); cx.stroke();
      const s = rad * .42; cx.beginPath(); cx.moveTo(X - s, Y - s); cx.lineTo(X + s, Y + s); cx.moveTo(X + s, Y - s); cx.lineTo(X - s, Y + s); cx.stroke();
    }
    cx.restore();
    if (g.sel === u) { cx.strokeStyle = FG; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(X, Y, T * .43, 0, 7); cx.stroke(); }
  }
  function pill(text, X, Y) {
    cx.font = FONT(Math.max(12, T * .3)); const w = cx.measureText(text).width + 10, h = Math.max(16, T * .34);
    cx.fillStyle = AC; cx.beginPath();
    if (cx.roundRect) cx.roundRect(X - w / 2, Y - h / 2, w, h, h / 2); else cx.rect(X - w / 2, Y - h / 2, w, h);
    cx.fill(); cx.fillStyle = INK; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, X, Y + 1);
  }
  function statusText() {
    if (g.msg) return g.msg;
    if (!g.live) return g.phase === 'over' ? 'Game over' : '';
    if (g.phase === 'enemy') return 'Their turn';
    if (g.phase === 'fire') return 'Paint away';
    if (g.phase === 'move' && g.sel) return `Move #${g.sel.n}: tap a lit tile, or #${g.sel.n} to stay`;
    if (g.phase === 'aim' && g.sel) return `Fire #${g.sel.n}: tap a target, or Hold`;
    return 'Your turn: tap one of your players';
  }
  function draw() {
    if (!W) return;
    syncCols();
    cx.fillStyle = BG; cx.fillRect(0, 0, W, H);
    const BW = g.C * T, BH = g.R * T;
    // home lines
    cx.save(); cx.globalAlpha = .08; cx.fillStyle = AC;
    if (g.horiz) cx.fillRect(ox, oy, T, BH); else cx.fillRect(ox, oy + BH - T, BW, T);
    cx.globalAlpha = 1; cx.fillStyle = fga(.04);
    if (g.horiz) cx.fillRect(ox + BW - T, oy, T, BH); else cx.fillRect(ox, oy, BW, T);
    cx.restore();
    // grid
    cx.strokeStyle = fga(.08); cx.lineWidth = 1; cx.beginPath();
    for (let c = 1; c < g.C; c++) { const x = ox + c * T + .5; cx.moveTo(x, oy); cx.lineTo(x, oy + BH); }
    for (let r = 1; r < g.R; r++) { const y = oy + r * T + .5; cx.moveTo(ox, y); cx.lineTo(ox + BW, y); }
    cx.stroke();
    cx.strokeStyle = fga(.2); cx.setLineDash([4, 6]); cx.beginPath();
    if (g.horiz) { cx.moveTo(ox + BW / 2, oy); cx.lineTo(ox + BW / 2, oy + BH); } else { cx.moveTo(ox, oy + BH / 2); cx.lineTo(ox + BW, oy + BH / 2); }
    cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = fga(.32); cx.lineWidth = 1.4; cx.strokeRect(ox + .5, oy + .5, BW - 1, BH - 1);
    // paint on the ground
    g.splats.forEach(s => { if (!s.onCover) drawSplat(s); });
    drawCover();
    g.splats.forEach(s => { if (s.onCover) drawSplat(s); });
    // reachable tiles
    if (g.live && g.phase === 'move' && g.reach) {
      g.reach.forEach((v, k) => {
        if (!v.d) return;
        const c = k % g.C, r = k / g.C | 0, i = 3;
        cx.save(); cx.globalAlpha = .16; cx.fillStyle = AC; cx.fillRect(ox + c * T + i, oy + r * T + i, T - i * 2, T - i * 2);
        cx.globalAlpha = .6; cx.strokeStyle = AC; cx.lineWidth = 1.2; cx.strokeRect(ox + c * T + i + .5, oy + r * T + i + .5, T - i * 2 - 1, T - i * 2 - 1); cx.restore();
      });
    }
    // lines of fire
    if (g.live && g.phase === 'aim' && g.sel && g.targets) {
      cx.save(); cx.strokeStyle = fga(.35); cx.lineWidth = 1.2; cx.setLineDash([3, 5]); cx.beginPath();
      g.targets.forEach(t => { cx.moveTo(px(g.sel.x), py(g.sel.y)); cx.lineTo(px(t.u.x), py(t.u.y)); }); cx.stroke(); cx.restore();
    }
    g.units.filter(u => !u.alive).forEach(drawUnit);
    g.units.filter(u => u.alive).forEach(drawUnit);
    if (g.live && g.phase === 'aim' && g.targets) {
      g.targets.forEach(t => {
        const X = px(t.u.x), Y = py(t.u.y);
        cx.strokeStyle = AC; cx.lineWidth = 1.6; cx.setLineDash([4, 3]); cx.beginPath(); cx.arc(X, Y, T * .44, 0, 7); cx.stroke(); cx.setLineDash([]);
        pill(t.p + '%', Math.min(ox + g.C * T - T * .3, X + T * .34), t.u.r > 0 ? Y - T * .42 : Y + T * .42);
      });
    }
    // paintballs in flight
    g.fx.forEach(f => {
      const k = f.k, x = px(f.x0 + (f.x1 - f.x0) * k), y = py(f.y0 + (f.y1 - f.y0) * k) - Math.sin(k * Math.PI) * T * .25;
      cx.fillStyle = f.team === 'p' ? AC : RED; cx.beginPath(); cx.arc(x, y, Math.max(3, T * .08), 0, 7); cx.fill();
    });
    // status line
    const st = statusText();
    if (st) {
      let fs = 16; cx.font = FONT(fs); const maxW = W - 72;
      while (fs > 11 && cx.measureText(st.toUpperCase()).width > maxW) { fs--; cx.font = FONT(fs); }
      cx.fillStyle = g.msg ? AC : fga(.82); cx.textAlign = 'left'; cx.textBaseline = 'middle';
      cx.fillText(st.toUpperCase(), Math.max(12, ox), TOP / 2 + 1);
    }
  }

  /* ---------- UI helpers ---------- */
  function say(t) { if (live) { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); } }
  function setBtn(b, on) { b.disabled = !on; b.style.opacity = on ? '' : '.38'; }
  function syncButtons() {
    const mine = g.live && !g.busy && g.phase !== 'enemy';
    setBtn(bHold, mine && !!g.sel && (g.phase === 'aim' || g.phase === 'move'));
    setBtn(bEnd, mine);
  }
  function syncHud() {
    const set = (k, v) => { const el = hud(k); if (el) el.textContent = v; };
    set('round', `${g.round}/${ROUNDS}`); set('you', alive('p').length); set('them', alive('e').length); set('best', best());
  }
  function refresh() { syncButtons(); syncHud(); draw(); }
  async function flash(t, ms) { g.msg = t; draw(); await wait(ms); g.msg = ''; draw(); }

  /* ---------- turn flow ---------- */
  function select(u) {
    g.sel = u; g.reach = reach(u); g.targets = null; g.phase = 'move'; sfx.tick();
    say(`Player ${u.n} selected. ${g.reach.size - 1} tiles in reach. Tap a tile to move or tap the player again to stay.`);
    refresh();
  }
  function toAim(u) {
    g.reach = null; g.targets = targetsFor(u);
    if (!g.targets.length) { say(`Player ${u.n}: no target in sight.`); finish(u); flash('No target in sight', 700); return; }
    g.phase = 'aim';
    say(`Player ${u.n} can fire at ${g.targets.length} target${g.targets.length > 1 ? 's' : ''}: ${g.targets.map(t => t.p + ' percent').join(', ')}. Tap one or Hold.`);
    refresh();
  }
  function finish(u) {
    if (u) u.acted = true;
    g.sel = null; g.reach = null; g.targets = null;
    if (!g.live) return;
    if (alive('p').every(p => p.acted)) { enemyTurn(); return; }
    g.phase = 'select'; refresh();
  }
  async function moveAlong(u, path) {
    const [ec, er] = path[path.length - 1]; u.c = ec; u.r = er;
    for (let i = 1; i < path.length; i++) {
      const [c0, r0] = path[i - 1], [c1, r1] = path[i]; sfx.tick();
      await tween(115, k => { const e = ease(k); u.x = c0 + (c1 - c0) * e; u.y = r0 + (r1 - r0) * e; });
    }
    u.x = ec; u.y = er; draw();
  }
  async function fire(sh, tg) {
    const p = chance(sh, tg), hit = g.rng() * 100 < p;
    if (sh.team === 'p') { g.shots++; if (hit) g.hits++; }
    let ex = tg.c, ey = tg.r, onCover = false;
    if (!hit) {
      const cv2 = coverFor(sh, tg);
      if (cv2) { const dx = sh.c - cv2.c, dy = sh.r - cv2.r, l = Math.hypot(dx, dy) || 1; ex = cv2.c + dx / l * .22; ey = cv2.r + dy / l * .22; onCover = true; }
      else {
        const dx = tg.c - sh.c, dy = tg.r - sh.r, l = Math.hypot(dx, dy) || 1, side = g.rng() < .5 ? -1 : 1;
        ex = Math.min(g.C - .7, Math.max(-.3, tg.c + dx / l * .35 - dy / l * .5 * side));
        ey = Math.min(g.R - .7, Math.max(-.3, tg.r + dy / l * .35 + dx / l * .5 * side));
      }
    }
    sfx.thup();
    const f = { x0: sh.c, y0: sh.r, x1: ex, y1: ey, k: 0, team: sh.team }; g.fx.push(f);
    await tween(Math.max(170, Math.hypot(ex - sh.c, ey - sh.r) * 60), k => { f.k = k; });
    g.fx.splice(g.fx.indexOf(f), 1);
    const s = mkSplat(ex, ey, sh.team, hit ? .46 : .28); s.onCover = onCover; g.splats.push(s);
    if (hit) { tg.alive = false; sfx.splat(); buzz(); } else sfx.miss();
    await tween(220, k => { s.k = k; });
    const who = sh.team === 'p' ? `Your player ${sh.n}` : 'Enemy';
    const vic = tg.team === 'p' ? `your player ${tg.n}` : 'an enemy';
    say(hit ? `${who} hit ${vic}. ${tg.team === 'p' ? 'Player out.' : 'Enemy out.'} You ${alive('p').length}, them ${alive('e').length}.` : `${who} missed.`);
    syncHud();
    await flash(hit ? (sh.team === 'p' ? 'Splat! Enemy out' : `#${tg.n} is out`) : (onCover ? 'Missed: hit cover' : 'Missed'), 520);
    return hit;
  }
  function over() {
    if (!alive('e').length || !alive('p').length) { endGame(); return true; }
    return false;
  }
  async function doMove(u, c, r) {
    g.busy = true; syncButtons();
    const path = pathTo(g.reach, c, r); g.reach = null;
    await moveAlong(u, path);
    g.busy = false; if (g.live) toAim(u);
  }
  async function doFire(u, t) {
    g.busy = true; g.targets = null; g.phase = 'fire'; syncButtons();
    await fire(u, t);
    g.busy = false;
    if (over()) return;
    finish(u);
  }

  function aiPlan(e) {
    const R = reach(e), pl = alive('p'), dm = distMap(pl), opts = [];
    R.forEach((v, k) => {
      const cell = { c: k % g.C, r: k / g.C | 0 }; let shot = 0, threat = 0;
      pl.forEach(p => { if (inRange(cell, p) && los(cell, p)) { shot = Math.max(shot, chance(cell, p)); threat = Math.max(threat, chance(p, cell)); } });
      opts.push({ k, c: cell.c, r: cell.r, shot, threat, cov: nearCover(cell.c, cell.r) });
    });
    const canShoot = opts.some(o => o.shot >= 40);
    let bestO = null, bestS = -1e9;
    opts.forEach(o => {
      let s = canShoot
        ? (o.shot >= 40 ? o.shot - .55 * o.threat + (o.cov ? 6 : 0) : -200)
        : -dm[o.k] * 10 - .35 * o.threat + (o.cov ? 8 : 0);
      s += g.rng() * 4;
      if (s > bestS) { bestS = s; bestO = o; }
    });
    return pathTo(R, bestO.c, bestO.r);
  }
  async function enemyTurn() {
    g.phase = 'enemy'; g.busy = true; g.sel = null; g.reach = null; g.targets = null;
    say(`Round ${g.round}. Their turn.`); refresh();
    await wait(420);
    for (const e of alive('e')) {
      if (!g.live) return;
      const path = aiPlan(e);
      if (path.length > 1) await moveAlong(e, path);
      await wait(150);
      const ts = targetsFor(e).sort((a, b) => b.p - a.p);
      if (ts.length && ts[0].p >= 40) { await fire(e, ts[0].u); if (over()) return; }
      await wait(200);
    }
    if (!g.live) return;
    if (g.round >= ROUNDS) { endGame(); return; }
    g.round++;
    g.units.forEach(u => { u.acted = false; });
    g.phase = 'select'; g.busy = false;
    say(`Round ${g.round} of ${ROUNDS}. Your turn. You have ${alive('p').length}, they have ${alive('e').length}.`);
    refresh();
    flash(g.round === ROUNDS ? 'Final round' : `Round ${g.round}`, 650);
  }

  /* ---------- start / end ---------- */
  function start() {
    ac();
    size();
    newGame((Date.now() ^ (Math.random() * 1e9)) >>> 0);
    g.live = true; g.phase = 'select';
    if (scrStart) scrStart.hidden = true; if (scrEnd) scrEnd.hidden = true;
    box.classList.add('is-on'); document.body.classList.add('is-playing');
    cv.style.cursor = 'pointer'; bar.style.display = 'flex';
    refresh();
    say(`Round 1 of ${ROUNDS}. Your turn. Tap one of your three players, numbered 1 to 3.`);
    try { cv.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function rankOf(s) { let i = 0; RANKS.forEach((r, j) => { if (s >= r.s) i = j; }); return i; }
  function endGame() {
    const me = alive('p').length, them = alive('e').length, out = 3 - them;
    const res = me > them ? 'win' : me === them ? 'draw' : 'loss';
    const score = res === 'win' ? 1000 + 250 * me + 50 * (ROUNDS - g.round) : res === 'draw' ? 400 : 100 * out;
    g.live = false; g.phase = 'over'; g.busy = false; g.sel = null; g.reach = null; g.targets = null; g.msg = '';
    const prev = best(), isBest = score > prev; if (isBest) store.set(BEST_KEY, String(score));
    const ri = rankOf(score), label = res === 'win' ? 'Victory' : res === 'draw' ? 'Draw' : 'Defeat';
    const q = s => $(s);
    if (q('[data-a-rank]')) q('[data-a-rank]').textContent = `${label} · ${RANKS[ri].n}`;
    if (q('[data-a-final]')) q('[data-a-final]').textContent = score;
    if (q('[data-a-newbest]')) q('[data-a-newbest]').hidden = !isBest;
    if (q('[data-a-next]')) q('[data-a-next]').textContent = ri < RANKS.length - 1 ? `${RANKS[ri + 1].s - score} points to ${RANKS[ri + 1].n}` : 'Top rank';
    const acc = g.shots ? Math.round(g.hits / g.shots * 100) + '%' : '0%';
    if (q('[data-a-stats]')) q('[data-a-stats]').innerHTML = [['Shots', g.shots], ['Hits', g.hits], ['Accuracy', acc], ['Survivors', `${me}/3`]].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
    const sh = q('[data-a-share]');
    if (sh) {
      const url = location.origin + location.pathname;
      const line = res === 'win' ? `I won ${me}–${them} in B&T OPS Paint Splat Tactics. Your move: ` : res === 'draw' ? `I drew ${me}–${them} in B&T OPS Paint Splat Tactics. Can you break the tie? ` : `I lost ${me}–${them} in B&T OPS Paint Splat Tactics. Think you can do better? `;
      sh.href = 'https://wa.me/?text=' + encodeURIComponent(line + url);
    }
    box.classList.remove('is-on'); document.body.classList.remove('is-playing');
    cv.style.cursor = ''; bar.style.display = 'none';
    refresh();
    if (scrEnd) scrEnd.hidden = false;
    say(`${label}. ${me} of yours left, ${them} of theirs. Score ${score}. Rank ${RANKS[ri].n}.${isBest ? ' New personal best.' : ''}`);
    const again = q('[data-a-again]'); if (again) try { again.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }

  /* ---------- input ---------- */
  function onTap(c, r) {
    if (!g.live || g.busy || g.phase === 'enemy' || g.phase === 'fire') return;
    ac();
    const u = unitAt(c, r);
    if (g.phase === 'select' || g.phase === 'move') {
      if (u && u.team === 'p' && !u.acted) { if (g.sel === u && g.phase === 'move') { sfx.tick(); toAim(u); } else select(u); return; }
      if (g.phase === 'move' && g.reach && g.reach.has(K(c, r)) && g.reach.get(K(c, r)).d > 0) { doMove(g.sel, c, r); return; }
      if (g.phase === 'move') { g.sel = null; g.reach = null; g.phase = 'select'; refresh(); }
      return;
    }
    if (g.phase === 'aim' && u) { const t = g.targets && g.targets.find(t => t.u === u); if (t) doFire(g.sel, u); }
  }
  cv.addEventListener('pointerdown', e => {
    if (!g.live) return;
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const c = Math.floor((x - ox) / T), r = Math.floor((y - oy) / T);
    if (inB(c, r)) { e.preventDefault(); onTap(c, r); }
  });
  bHold.addEventListener('click', () => {
    if (!g.live || g.busy || !g.sel) return;
    const u = g.sel; say(`Player ${u.n} holds.`); finish(u);
  });
  bEnd.addEventListener('click', () => {
    if (!g.live || g.busy || g.phase === 'enemy') return;
    g.units.forEach(u => { if (u.team === 'p') u.acted = true; });
    finish(null);
  });
  document.addEventListener('keydown', e => {
    if (!g.live || g.busy || e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    if (/^[1-3]$/.test(e.key) && (g.phase === 'select' || g.phase === 'move')) { const u = alive('p').find(p => p.n === +e.key && !p.acted); if (u) { if (g.sel === u) toAim(u); else select(u); } }
    else if (e.key === 'h' || e.key === 'H') bHold.click();
    else if (e.key === 'e' || e.key === 'E') bEnd.click();
    else if (e.key === 'Escape' && g.phase === 'move') { g.sel = null; g.reach = null; g.phase = 'select'; refresh(); }
  });
  box.querySelectorAll('[data-a-go]').forEach(b => b.addEventListener('click', start));

  /* ---------- theme + resize ---------- */
  new MutationObserver(() => { draw(); setTimeout(draw, 60); }).observe(html, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'class', 'style'] });
  if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  syncHud(); setBtn(bHold, false); setBtn(bEnd, false);
  size();
})();
