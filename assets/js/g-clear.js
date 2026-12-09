/* B&T OPS — "Clear the Room": a top-down room-clearing reflex game drawn as a floor plan. Original game, Pixel Code. */
(function () {
  'use strict';
  const box = document.querySelector('[data-arcade="clear"]'); if (!box) return;
  const stage = box.querySelector('[data-a-stage]'), cv = stage.querySelector('canvas'), cx = cv.getContext('2d');
  const $ = s => box.querySelector(s);
  const html = document.documentElement;
  const scrStart = $('[data-a-start]'), scrEnd = $('[data-a-end]'), live = $('[data-a-live]');
  const BEST_KEY = 'bnt-clear-best', MUTE_KEY = 'bnt-qd-mute';
  const ROOM_MS = 20000, ROOMS = 3, SWING = 170, DANGER = '#E5483B';
  const CFG = [
    { n: 6, gap: [880, 1120], life: 1450, pair: 0, hostage: .22, held: 0 },
    { n: 7, gap: [720, 940], life: 1220, pair: .3, hostage: .24, held: .16 },
    { n: 8, gap: [610, 820], life: 1020, pair: .45, hostage: .24, held: .26 }
  ];
  const RANKS = [{ n: 'Recruit', min: 0 }, { n: 'Pointman', min: 4000 }, { n: 'Breacher', min: 8000 }, { n: 'Team Leader', min: 15000 }];
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const isReduced = () => html.classList.contains('reduced');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const fmt = n => Math.round(n).toLocaleString('en-US');

  /* ---------- HUD ---------- */
  const hudEl = $('[data-a-hud]');
  hudEl.innerHTML = '<div><span>Score</span><b data-c-score>0</b></div><div><span>Room</span><b data-c-room>1/3</b></div><div><span>Streak</span><b data-c-streak>0</b></div><div><span>Best</span><b data-c-best>0</b></div>';
  const hud = { score: $('[data-c-score]'), room: $('[data-c-room]'), streak: $('[data-c-streak]'), best: $('[data-c-best]') };
  let best = +lsGet(BEST_KEY) || 0;
  hud.best.textContent = fmt(best);

  /* ---------- mute toggle ---------- */
  const ICON_ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  const ICON_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button'; muteBtn.className = 'play__ctl';
  muteBtn.style.cssText = 'position:absolute;top:10px;right:10px;z-index:4;width:44px;height:44px;display:grid;place-items:center;padding:0;border-radius:999px;border:1px solid rgb(var(--pc) / .3);background:rgb(var(--pbg-rgb,10 10 9) / .7);color:rgb(var(--pc));cursor:pointer';
  const muted = () => lsGet(MUTE_KEY) === '1';
  const syncMute = () => { const m = muted(); muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false'); muteBtn.setAttribute('aria-label', m ? 'Sound off. Turn sound on' : 'Sound on. Mute sound'); muteBtn.innerHTML = m ? ICON_OFF : ICON_ON; };
  muteBtn.addEventListener('click', () => { lsSet(MUTE_KEY, muted() ? '0' : '1'); syncMute(); if (!muted()) { audio(); tone(880, .06, 'sine', .05); } });
  syncMute(); stage.appendChild(muteBtn);

  /* ---------- pause overlay ---------- */
  const scrPause = document.createElement('div');
  scrPause.className = 'play__screen'; scrPause.hidden = true;
  scrPause.innerHTML = '<p class="label">Run paused</p><p class="play__title">Paused</p><div class="actions"><button type="button" class="btn btn--accent" data-c-resume>Resume</button><button type="button" class="btn btn--line" data-c-quit>End run</button></div>';
  stage.insertBefore(scrPause, muteBtn);

  /* ---------- sound ---------- */
  let ac = null, noiseBuf = null;
  function audio() {
    if (muted()) return null;
    try {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
      if (ac.state === 'suspended') ac.resume();
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return ac;
    } catch (e) { return null; }
  }
  function tone(f, dur, type, vol, f2) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), gn = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(gn).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, ftype, f, f2, q) {
    const a = audio(); if (!a) return;
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), gn = a.createGain(), t = a.currentTime;
    s.buffer = noiseBuf; fl.type = ftype; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q || 1;
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(gn).connect(a.destination); s.start(t); s.stop(t + dur + .02);
  }
  const sfx = {
    creak: () => noise(.11, .05, 'bandpass', 520, 1300, 6),
    shot: () => { noise(.07, .16, 'highpass', 1800, 900); tone(150, .07, 'triangle', .1, 60); },
    hit: () => tone(1320, .09, 'sine', .08, 1900),
    buzz: () => { tone(140, .26, 'square', .05); tone(147, .26, 'sawtooth', .03); },
    slip: () => tone(330, .14, 'triangle', .04, 190),
    beep: () => tone(660, .08, 'square', .03),
    go: () => tone(990, .16, 'square', .035)
  };
  const buzzPhone = ms => { if (!muted() && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };

  /* ---------- colours (read at draw time) ---------- */
  let C = { fg: 'rgb(239,236,229)', rgb: '239,236,229', bg: '#0A0A09', ac: '#F28C28' };
  function readCols() {
    const cs = getComputedStyle(box), p = cs.getPropertyValue('--pc').trim().split(/\s+/).join(',') || '239,236,229';
    C = { fg: `rgb(${p})`, rgb: p, bg: cs.getPropertyValue('--pbg').trim() || '#0A0A09', ac: getComputedStyle(html).getPropertyValue('--accent').trim() || '#F28C28' };
  }
  const fga = a => `rgba(${C.rgb},${a})`;
  const FONT = px => `800 ${Math.round(px)}px "Barlow Condensed", sans-serif`;

  /* ---------- layout ---------- */
  let W = 0, H = 0, dpr = 1, L = null;
  function layout(n) {
    const pad = clamp(Math.min(W, H) * .06, 22, 40), wt = 6;
    const rx = pad + wt, ry = pad + wt, rw = Math.max(80, W - 2 * (pad + wt)), rh = Math.max(80, H - 2 * (pad + wt));
    const minD = Math.min(rw, rh), P = 2 * (rw + rh);
    const sides = [
      { len: rw, ox: rx, oy: ry, tx: 1, ty: 0, nx: 0, ny: 1 },
      { len: rh, ox: rx + rw, oy: ry, tx: 0, ty: 1, nx: -1, ny: 0 },
      { len: rw, ox: rx + rw, oy: ry + rh, tx: -1, ty: 0, nx: 0, ny: -1 },
      { len: rh, ox: rx, oy: ry + rh, tx: 0, ty: -1, nx: 1, ny: 0 }
    ];
    let dw = Math.max(46, Math.min(clamp((P - 8 * 48) / n * .6, 64, 132), minD * .32));
    const cc = 34 + dw / 2;
    const avail = sides.map(s => Math.max(0, s.len - 2 * cc)), tot = avail.reduce((a, b) => a + b, 0) || 1;
    const sp = tot / n; if (sp < dw + 10) dw = Math.max(40, sp - 10);
    const doors = [];
    for (let i = 0; i < n; i++) {
      let s = (i + .5) * sp, k = 0;
      while (k < 3 && s > avail[k]) { s -= avail[k]; k++; }
      const sd = sides[k], pos = cc + Math.min(s, avail[k]);
      doors.push({ side: k, pos, cx: sd.ox + sd.tx * pos, cy: sd.oy + sd.ty * pos, tx: sd.tx, ty: sd.ty, nx: sd.nx, ny: sd.ny });
    }
    const r = clamp(dw * .36, 21, 52);
    return { pad, wt, rx, ry, rw, rh, sides, dw, r, doors, n };
  }
  function size() {
    const b = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, b.width); H = Math.max(1, b.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    L = layout(g.on ? CFG[g.room - 1].n : CFG[0].n);
    if (!g.on || g.paused) draw();
  }

  /* ---------- state ---------- */
  const g = { on: false, paused: false, raf: 0, last: 0, t: 0, room: 1, roomT: 0, stage: 'play', hold: 0, holdStep: 600, card: 0, nextSpawn: 0, doors: [], fx: [], score: 0, streak: 0, bestStreak: 0, strikes: 0, shots: 0, hits: 0, hostSeen: 0, hostHit: 0, reacts: [], escaped: 0, shake: 0, flash: 0, ptr: null, first: true, aim: null };
  const mult = () => Math.min(3, 1 + Math.floor(g.streak / 5) * .5);
  const say = s => { live.textContent = ''; setTimeout(() => { live.textContent = s; }, 30); };
  function syncHud() {
    hud.score.textContent = fmt(Math.max(0, g.score));
    hud.room.textContent = `${g.room}/${ROOMS}`;
    hud.streak.textContent = `${g.streak}`;
    hud.best.textContent = fmt(best);
  }

  function makeDoors(n) { g.doors = []; for (let i = 0; i < n; i++) g.doors.push({ i, st: 'closed', t0: 0, openAt: 0, life: 0, kind: '', alive: false, hostShot: false, cool: 0, hitAt: 0 }); }

  function startRoom(n) {
    g.room = n; g.roomT = 0; g.stage = 'play'; g.nextSpawn = 500;
    L = layout(CFG[n - 1].n); makeDoors(CFG[n - 1].n); syncHud();
  }

  function openDoor(d, cfg) {
    const ramp = 1 - .14 * (g.roomT / ROOM_MS);
    let kind = 'hostile';
    if (!g.first) { const r = Math.random(); if (r < cfg.held) kind = 'held'; else if (r < cfg.held + cfg.hostage) kind = 'hostage'; }
    g.first = false;
    Object.assign(d, { st: 'opening', t0: g.t, openAt: g.t + SWING, life: cfg.life * ramp * (kind === 'held' ? 1.15 : 1), kind, alive: kind !== 'hostage', hostShot: false, hitAt: 0 });
    if (kind !== 'hostile') g.hostSeen++;
    sfx.creak();
  }
  function spawn() {
    const cfg = CFG[g.room - 1];
    const openN = g.doors.filter(d => d.st !== 'closed').length;
    if (openN >= 2) { g.nextSpawn = g.roomT + 140; return; }
    const free = g.doors.filter(d => d.st === 'closed' && d.cool <= g.t);
    if (!free.length) { g.nextSpawn = g.roomT + 120; return; }
    const pair = openN === 0 && free.length > 1 && Math.random() < cfg.pair;
    const pick = () => free.splice(Math.floor(Math.random() * free.length), 1)[0];
    openDoor(pick(), cfg); if (pair) openDoor(pick(), cfg);
    g.nextSpawn = g.roomT + rand(cfg.gap[0], cfg.gap[1]) * (pair ? 1.3 : 1) * (1 - .1 * (g.roomT / ROOM_MS));
  }

  /* geometry helpers for a door's contents */
  function parts(d) {
    const D = L.doors[d.i], r = L.r;
    const at = (u, v) => ({ x: D.cx + D.tx * u + D.nx * v, y: D.cy + D.ty * u + D.ny * v });
    if (d.kind === 'held') {
      const s = r * .78, hr = Math.max(20, r * .56);
      return { plate: Object.assign(at(-r * .3, r * 1.02), { s }), head: Object.assign(at(r * .78, r * 1.18), { r: hr }) };
    }
    if (d.kind === 'hostage') return { plate: Object.assign(at(0, r * 1.02), { s: r * .86 }) };
    return { ring: Object.assign(at(0, r * 1.02), { r }) };
  }
  const visible = d => d.st === 'open' || (d.st === 'opening' && g.t - d.t0 > SWING * .5) || (d.st === 'closing' && g.t - d.t0 < SWING * .4);

  /* ---------- update ---------- */
  function addFx(o) { o.t0 = g.t; g.fx.push(o); }
  function update(dt) {
    if (g.hold > 0) {
      const before = Math.ceil(g.hold / g.holdStep); g.hold -= dt; const after = Math.ceil(g.hold / g.holdStep);
      if (g.hold <= 0) sfx.go(); else if (after !== before) sfx.beep();
      return;
    }
    g.t += dt;
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt);
    if (g.flash > 0) g.flash = Math.max(0, g.flash - dt);
    g.fx = g.fx.filter(f => g.t - f.t0 < f.dur);
    if (g.stage === 'card') { g.card -= dt; if (g.card <= 0) startRoom(g.room + 1); return; }
    g.roomT += dt;
    for (const d of g.doors) {
      if (d.st === 'opening' && g.t >= d.openAt) d.st = 'open';
      else if (d.st === 'open' && g.t - d.openAt >= d.life) {
        if (d.alive) { d.alive = false; g.escaped++; if (g.streak) { g.streak = 0; } sfx.slip(); const p = parts(d); const q = p.ring || p.head; addFx({ type: 'txt', x: q.x, y: q.y, s: 'CLEAR MISSED', col: fga(.6), dur: 700 }); syncHud(); }
        d.st = 'closing'; d.t0 = g.t;
      } else if (d.st === 'closing' && g.t - d.t0 >= SWING) { d.st = 'closed'; d.cool = g.t + 450; }
    }
    if (g.stage === 'play') { if (g.roomT >= ROOM_MS) g.stage = 'wrap'; else if (g.roomT >= g.nextSpawn) spawn(); }
    if (g.stage === 'wrap' && g.doors.every(d => d.st === 'closed')) {
      if (g.room >= ROOMS) { end(false); return; }
      g.stage = 'card'; g.card = 1700; sfx.go();
      say(`Room ${g.room} clear. Room ${g.room + 1}, ${CFG[g.room].n} doors.`);
    }
  }

  /* ---------- shooting ---------- */
  function shoot(x, y, touch) {
    if (!g.on || g.paused || g.hold > 0 || g.stage === 'card') return;
    const tol = touch ? 10 : 4;
    g.shots++; sfx.shot(); g.aim = { x, y };
    addFx({ type: 'tracer', x, y, dur: 140 });
    let hit = null, hd = 1e9;
    for (const d of g.doors) {                                   // hostiles first: rings and held heads
      if (!visible(d) || !d.alive) continue;
      const p = parts(d), q = p.ring || p.head; if (!q) continue;
      const dist = Math.hypot(x - q.x, y - q.y);
      if (dist <= q.r + tol && dist < hd) { hit = { d, q }; hd = dist; }
    }
    if (hit) {
      const d = hit.d, react = Math.max(0, g.t - d.openAt);
      d.alive = false; d.hitAt = g.t; d.life = Math.min(d.life, react + 240);
      g.hits++; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); g.reacts.push(react);
      const bonus = Math.round(100 * clamp(1 - react / d.life, 0, 1));
      const pts = Math.round((100 + bonus) * mult());
      g.score += pts; sfx.hit(); buzzPhone(12);
      addFx({ type: 'ring', x: hit.q.x, y: hit.q.y, r: hit.q.r, dur: 380 });
      addFx({ type: 'txt', x: hit.q.x, y: hit.q.y - hit.q.r - 6, s: `+${pts}`, col: C.ac, dur: 650 });
      if (g.streak % 5 === 0 && g.streak <= 20) say(`Streak ${g.streak}. Multiplier ${mult()}.`);
      syncHud(); return;
    }
    for (const d of g.doors) {                                   // then hostage plates
      if (!visible(d) || d.hostShot || !d.kind || d.kind === 'hostile') continue;
      const p = parts(d).plate, s = p.s + tol;
      if (Math.abs(x - p.x) <= s && Math.abs(y - p.y) <= s) {
        d.hostShot = true; g.hostHit++; g.strikes++; g.streak = 0; g.score -= 200;
        if (d.st === 'open') d.life = Math.min(d.life, g.t - d.openAt + 320);
        sfx.buzz(); buzzPhone([40, 40, 40]);
        if (!isReduced()) g.shake = 260;
        g.flash = 420;
        addFx({ type: 'x', x: p.x, y: p.y, s: p.s, dur: 600 });
        addFx({ type: 'txt', x: p.x, y: p.y - p.s - 6, s: '\u2212200', col: DANGER, dur: 750 });
        syncHud();
        if (g.strikes >= 3) { say('Third hostage hit. Mission failed.'); end(false, true); }
        else say(`Hostage hit. Strike ${g.strikes} of 3.`);
        return;
      }
    }
    addFx({ type: 'miss', x, y, dur: 260 });
  }

  /* ---------- drawing ---------- */
  function drawGrid() {
    cx.fillStyle = C.bg; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = fga(.06); cx.lineWidth = 1; cx.beginPath();
    const ox = L.rx % 48, oy = L.ry % 48;
    for (let x = ox; x < W; x += 48) { cx.moveTo(Math.round(x) + .5, 0); cx.lineTo(Math.round(x) + .5, H); }
    for (let y = oy; y < H; y += 48) { cx.moveTo(0, Math.round(y) + .5); cx.lineTo(W, Math.round(y) + .5); }
    cx.stroke();
  }
  function drawWalls(wallCol) {
    const { sides, wt, dw } = L;
    cx.strokeStyle = wallCol; cx.lineWidth = 1.5; cx.lineCap = 'butt'; cx.beginPath();
    sides.forEach((sd, k) => {
      const gaps = L.doors.filter(D => D.side === k).map(D => [D.pos - dw / 2, D.pos + dw / 2]).sort((a, b) => a[0] - b[0]);
      // inner line runs the side length; outer line is offset by wall thickness and extends at corners
      const segs = []; let s0 = 0; gaps.forEach(gp => { segs.push([s0, gp[0]]); s0 = gp[1]; }); segs.push([s0, sd.len]);
      segs.forEach(([a, b]) => {
        cx.moveTo(sd.ox + sd.tx * a, sd.oy + sd.ty * a); cx.lineTo(sd.ox + sd.tx * b, sd.oy + sd.ty * b);
        const ea = a === 0 ? -wt : a, eb = b === sd.len ? b + wt : b;
        cx.moveTo(sd.ox + sd.tx * ea - sd.nx * wt, sd.oy + sd.ty * ea - sd.ny * wt); cx.lineTo(sd.ox + sd.tx * eb - sd.nx * wt, sd.oy + sd.ty * eb - sd.ny * wt);
      });
      gaps.forEach(gp => gp.forEach(u => {                       // jamb caps
        cx.moveTo(sd.ox + sd.tx * u, sd.oy + sd.ty * u); cx.lineTo(sd.ox + sd.tx * u - sd.nx * wt, sd.oy + sd.ty * u - sd.ny * wt);
      }));
    });
    cx.stroke();
  }
  function drawDoor(d, D, idx) {
    const dw = L.dw, hx = D.cx - D.tx * dw / 2, hy = D.cy - D.ty * dw / 2;
    let k = 0;                                                   // 0 closed .. 1 open
    if (d) {
      if (d.st === 'opening') k = isReduced() ? 1 : ease((g.t - d.t0) / SWING);
      else if (d.st === 'open') k = 1;
      else if (d.st === 'closing') k = isReduced() ? 0 : 1 - ease((g.t - d.t0) / SWING);
    }
    const base = Math.atan2(D.ty, D.tx), sweep = Math.PI * .56;   // swings into the room, past square
    const dir = (D.tx * D.ny - D.ty * D.nx) > 0 ? 1 : -1;
    const ang = base + dir * sweep * k;
    if (k > 0.02) {                                              // swing arc, blueprint style
      cx.save(); cx.strokeStyle = fga(.28); cx.lineWidth = 1; cx.setLineDash([3, 4]);
      cx.beginPath(); cx.arc(hx, hy, dw, base, ang, dir < 0); cx.stroke(); cx.restore();
    }
    cx.strokeStyle = k > 0.02 ? C.ac : C.fg; cx.lineWidth = 1.6;
    cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(hx + Math.cos(ang) * dw, hy + Math.sin(ang) * dw); cx.stroke();
    cx.fillStyle = C.fg; cx.beginPath(); cx.arc(hx, hy, 2, 0, 7); cx.fill();
    // door tag outside the wall
    const off = L.wt + Math.min(13, L.pad * .55);
    cx.fillStyle = fga(.38); cx.font = FONT(10); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(`D${idx + 1}`, D.cx - D.nx * off, D.cy - D.ny * off);
  }
  function rings(x, y, r, lifeK) {
    cx.fillStyle = C.bg; cx.strokeStyle = C.fg; cx.lineWidth = 1.6;
    cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.stroke();
    cx.lineWidth = 1.4; cx.beginPath(); cx.arc(x, y, r * .66, 0, 7); cx.stroke();
    cx.fillStyle = C.ac; cx.beginPath(); cx.arc(x, y, r * .32, 0, 7); cx.fill();
    cx.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => { cx.moveTo(x + a * r * .4, y + b * r * .4); cx.lineTo(x + a * r * .58, y + b * r * .58); }); cx.strokeStyle = C.bg; cx.stroke();
    if (lifeK != null) { cx.strokeStyle = C.ac; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - lifeK)); cx.stroke(); }
  }
  function plate(x, y, s, shot) {
    cx.fillStyle = C.bg; cx.strokeStyle = shot ? DANGER : C.fg; cx.lineWidth = 1.6;
    cx.beginPath(); cx.rect(x - s, y - s, s * 2, s * 2); cx.fill(); cx.stroke();
    cx.save(); cx.beginPath(); cx.rect(x - s, y - s, s * 2, s * 2); cx.clip();
    cx.strokeStyle = fga(.42); cx.lineWidth = 1; cx.beginPath();
    for (let i = -s * 2; i < s * 2; i += 7) { cx.moveTo(x + i, y + s); cx.lineTo(x + i + s * 2, y - s); } cx.stroke(); cx.restore();
    const fs = Math.max(9, s * .36); cx.font = FONT(fs);
    const tw = Math.min(s * 1.84, cx.measureText('HOSTAGE').width + 8);
    cx.fillStyle = C.bg; cx.fillRect(x - tw / 2, y - fs * .62, tw, fs * 1.24);
    cx.fillStyle = shot ? DANGER : C.fg; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('HOSTAGE', x, y + 1, s * 1.8);
  }
  function drawContents(d) {
    if (!d.kind || !visible(d)) return;
    const age = g.t - d.openAt;
    const sc = isReduced() ? 1 : (d.st === 'opening' ? .6 + .4 * ease((g.t - d.t0 - SWING * .5) / (SWING * .5)) : d.st === 'closing' ? 1 - .3 * ease((g.t - d.t0) / (SWING * .4)) : 1);
    const p = parts(d), lifeK = d.st === 'open' ? age / d.life : null;
    if (p.plate) plate(p.plate.x, p.plate.y, p.plate.s * sc, d.hostShot);
    const q = p.ring || p.head;
    if (q && d.alive) rings(q.x, q.y, q.r * sc, lifeK);
    else if (q && d.hitAt) {                                     // shot hostile: struck-through ring
      cx.strokeStyle = fga(.45); cx.lineWidth = 1.4; cx.beginPath(); cx.arc(q.x, q.y, q.r * .9, 0, 7); cx.stroke();
      cx.beginPath(); cx.moveTo(q.x - q.r * .6, q.y + q.r * .6); cx.lineTo(q.x + q.r * .6, q.y - q.r * .6); cx.stroke();
    }
  }
  function drawPlayer() {
    const x = L.rx + L.rw / 2, y = L.ry + L.rh / 2;
    cx.strokeStyle = C.fg; cx.lineWidth = 1.5; cx.fillStyle = C.bg;
    cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fill(); cx.stroke();
    if (g.aim) { const a = Math.atan2(g.aim.y - y, g.aim.x - x); cx.strokeStyle = C.ac; cx.beginPath(); cx.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); cx.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19); cx.stroke(); }
    cx.fillStyle = C.ac; cx.beginPath(); cx.arc(x, y, 3, 0, 7); cx.fill();
  }
  function drawFx() {
    const px = L.rx + L.rw / 2, py = L.ry + L.rh / 2;
    for (const f of g.fx) {
      const k = (g.t - f.t0) / f.dur;
      cx.save(); cx.globalAlpha = Math.max(0, 1 - k);
      if (f.type === 'tracer') { cx.strokeStyle = C.ac; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(f.x, f.y); cx.stroke(); }
      else if (f.type === 'ring') { cx.strokeStyle = C.ac; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(f.x, f.y, f.r * (1 + (isReduced() ? .2 : .7 * ease(k))), 0, 7); cx.stroke(); }
      else if (f.type === 'x') { cx.strokeStyle = DANGER; cx.lineWidth = 2.2; const s = f.s * 1.1; cx.beginPath(); cx.moveTo(f.x - s, f.y - s); cx.lineTo(f.x + s, f.y + s); cx.moveTo(f.x + s, f.y - s); cx.lineTo(f.x - s, f.y + s); cx.stroke(); }
      else if (f.type === 'miss') { cx.strokeStyle = fga(.6); cx.lineWidth = 1.2; cx.beginPath(); cx.arc(f.x, f.y, 4 + 6 * k, 0, 7); cx.stroke(); }
      else if (f.type === 'txt') { cx.fillStyle = f.col; cx.font = FONT(18); cx.textAlign = 'center'; cx.textBaseline = 'bottom'; cx.fillText(f.s, f.x, f.y - (isReduced() ? 0 : 16 * ease(k))); }
      cx.restore();
    }
  }
  function drawChrome() {
    // room label, strikes, room timer \u2014 all inside the room
    const { rx, ry, rw, rh } = L;
    cx.font = FONT(11); cx.textAlign = 'left'; cx.textBaseline = 'top'; cx.fillStyle = fga(.42);
    cx.fillText(`RM-0${g.room}  \u00B7  CQB`, rx + 10, ry + rh - 24);
    cx.fillText('STRIKES', rx + 10, ry + 10);
    for (let i = 0; i < 3; i++) {
      const x = rx + 10 + i * 16, y = ry + 26;
      cx.strokeStyle = i < g.strikes ? DANGER : fga(.5); cx.lineWidth = 1.4; cx.strokeRect(x + .5, y + .5, 10, 10);
      if (i < g.strikes) { cx.fillStyle = DANGER; cx.fillRect(x + 2.5, y + 2.5, 6, 6); }
    }
    if (g.on && mult() > 1) { cx.fillStyle = C.ac; cx.font = FONT(16); cx.fillText(`\u00D7${mult()}`, rx + 62, ry + 23); }
    if (g.on) {
      const k = g.stage === 'play' ? 1 - clamp(g.roomT / ROOM_MS, 0, 1) : 0;
      const bx = rx + 10, bw = rw - 20, by = ry + rh - 8;
      cx.strokeStyle = fga(.14); cx.lineWidth = 2; cx.beginPath(); cx.moveTo(bx, by); cx.lineTo(bx + bw, by); cx.stroke();
      cx.strokeStyle = C.ac; cx.beginPath(); cx.moveTo(bx, by); cx.lineTo(bx + bw * k, by); cx.stroke();
    }
  }
  function centerText(big, small, col) {
    const x = L.rx + L.rw / 2, y = L.ry + L.rh / 2, fs = clamp(Math.min(L.rw, L.rh) * .26, 48, 150);
    cx.fillStyle = C.bg; cx.globalAlpha = .82; cx.fillRect(L.rx + 1, y - fs * .75, L.rw - 2, fs * 1.4); cx.globalAlpha = 1;
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (small) { cx.fillStyle = fga(.62); cx.font = FONT(Math.max(13, fs * .17)); cx.fillText(small, x, y - fs * .5); }
    cx.fillStyle = col || C.ac; cx.font = FONT(fs); cx.fillText(big, x, y + fs * .1);
  }
  function drawCross() {
    const p = g.ptr; if (!p || p.type !== 'mouse' || !g.on || g.paused) return;
    cx.strokeStyle = C.ac; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(p.x, p.y, 12, 0, 7);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => { cx.moveTo(p.x + a * 7, p.y + b * 7); cx.lineTo(p.x + a * 17, p.y + b * 17); }); cx.stroke();
    cx.fillStyle = C.ac; cx.beginPath(); cx.arc(p.x, p.y, 1.6, 0, 7); cx.fill();
  }
  function draw() {
    if (!L) return;
    readCols();
    cx.save();
    if (g.shake > 0 && !isReduced()) { const m = g.shake / 260 * 5; cx.translate(rand(-m, m), rand(-m, m)); }
    drawGrid();
    drawWalls(g.flash > 0 ? `rgba(229,72,59,${.4 + .6 * (g.flash / 420)})` : C.fg);
    L.doors.forEach((D, i) => drawDoor(g.on ? g.doors[i] : null, D, i));
    drawChrome();
    if (g.on) g.doors.forEach(drawContents);
    drawPlayer(); if (g.on) drawFx();
    cx.restore();
    if (g.on) {
      if (g.hold > 0) centerText(String(Math.ceil(g.hold / g.holdStep)), g.paused ? '' : (g.holdLabel || 'Breach in'));
      else if (g.stage === 'card') centerText(`ROOM ${g.room + 1}`, `${CFG[g.room].n} doors \u00B7 faster`);
    }
    drawCross();
  }

  /* ---------- loop ---------- */
  function frame(now) {
    if (!g.on || g.paused) return;
    const dt = Math.min(50, now - g.last); g.last = now;
    update(dt);
    if (!g.on) return;
    draw();
    g.raf = requestAnimationFrame(frame);
  }
  function run() { cancelAnimationFrame(g.raf); g.last = performance.now(); g.raf = requestAnimationFrame(frame); }

  /* ---------- flow ---------- */
  function start() {
    audio();
    Object.assign(g, { on: true, paused: false, t: 0, score: 0, streak: 0, bestStreak: 0, strikes: 0, shots: 0, hits: 0, hostSeen: 0, hostHit: 0, reacts: [], escaped: 0, fx: [], shake: 0, flash: 0, first: true, aim: null, hold: 1800, holdStep: 600, holdLabel: 'Breach in' });
    startRoom(1);
    scrStart.hidden = true; scrEnd.hidden = true; scrPause.hidden = true;
    box.classList.add('is-on'); document.body.classList.add('is-playing');
    say('Run started. Three rooms. Shoot hostiles, never hostages.');
    sfx.beep();
    try { cv.focus({ preventScroll: true }); } catch (e) { }
    run();
  }
  function pause() {
    if (!g.on || g.paused) return;
    g.paused = true; cancelAnimationFrame(g.raf);
    scrPause.hidden = false; draw();
    say('Paused.');
    const b = scrPause.querySelector('[data-c-resume]'); if (b && !document.hidden) b.focus({ preventScroll: true });
  }
  function resume() {
    if (!g.on || !g.paused) return;
    g.paused = false; scrPause.hidden = true;
    g.hold = Math.max(g.hold, 1200); g.holdStep = 400; g.holdLabel = 'Back in';
    say('Resuming.');
    try { cv.focus({ preventScroll: true }); } catch (e) { }
    run();
  }
  function rankOf(s) { let r = 0; RANKS.forEach((x, i) => { if (s >= x.min) r = i; }); return r; }
  function end(quit, failed) {
    g.on = false; g.paused = false; cancelAnimationFrame(g.raf);
    box.classList.remove('is-on'); document.body.classList.remove('is-playing');
    scrPause.hidden = true;
    const final = Math.max(0, Math.round(g.score)), ri = rankOf(final), rank = RANKS[ri].n;
    let newBest = false;
    if (!quit && final > best) { best = final; lsSet(BEST_KEY, best); newBest = true; }
    $('[data-a-final]').textContent = fmt(final);
    $('[data-a-rank]').textContent = failed ? `Mission failed \u00B7 ${rank}` : quit ? `Run ended \u00B7 ${rank}` : `Rank \u00B7 ${rank}`;
    $('[data-a-newbest]').hidden = !newBest;
    $('[data-a-next]').textContent = ri >= RANKS.length - 1 ? 'Top rank' : `${fmt(RANKS[ri + 1].min - final)} points to ${RANKS[ri + 1].n}`;
    const acc = g.shots ? Math.round(g.hits / g.shots * 100) : 0;
    const avg = g.reacts.length ? Math.round(g.reacts.reduce((a, b) => a + b, 0) / g.reacts.length) : 0;
    const stats = [['Accuracy', `${acc}%`], ['Avg reaction', avg ? `${avg} ms` : '\u2013'], ['Hostages safe', `${g.hostSeen - g.hostHit}/${g.hostSeen}`], ['Best streak', `${g.bestStreak}`]];
    const ul = $('[data-a-stats]'); ul.innerHTML = '';
    stats.forEach(([k, v]) => { const li = document.createElement('li'), sp = document.createElement('span'), b = document.createElement('b'); sp.textContent = k; b.textContent = v; li.append(sp, b); ul.appendChild(li); });
    const share = $('[data-a-share]');
    if (share) {
      if (quit || final <= 0) share.hidden = true;
      else { share.hidden = false; share.href = 'https://wa.me/?text=' + encodeURIComponent(`I scored ${fmt(final)} on B&T OPS Clear the Room. Think you can beat it? ` + location.origin + location.pathname); }
    }
    syncHud();
    L = layout(CFG[g.room - 1].n); g.doors = []; draw();
    scrEnd.hidden = false;
    say(`${failed ? 'Mission failed. ' : quit ? 'Run ended. ' : 'All rooms clear. '}Score ${fmt(final)}. Rank ${rank}.${newBest ? ' New personal best.' : ''}`);
    const again = $('[data-a-again]'); if (again) again.focus({ preventScroll: true });
  }

  /* ---------- input ---------- */
  const ptrPos = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.addEventListener('pointerdown', e => {
    if (!g.on) return;
    e.preventDefault();
    const p = ptrPos(e); g.ptr = { x: p.x, y: p.y, type: e.pointerType };
    shoot(p.x, p.y, e.pointerType !== 'mouse');
  });
  cv.addEventListener('pointermove', e => { const p = ptrPos(e); g.ptr = { x: p.x, y: p.y, type: e.pointerType }; });
  cv.addEventListener('pointerleave', () => { g.ptr = null; });
  cv.addEventListener('contextmenu', e => { if (g.on) e.preventDefault(); });
  box.querySelectorAll('[data-a-go]').forEach(b => b.addEventListener('click', start));
  scrPause.querySelector('[data-c-resume]').addEventListener('click', resume);
  scrPause.querySelector('[data-c-quit]').addEventListener('click', () => end(true));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !g.on) return;
    e.preventDefault(); g.paused ? resume() : pause();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && g.on) pause(); });

  /* ---------- theme + size ---------- */
  new MutationObserver(() => { if (!g.on || g.paused) draw(); }).observe(html, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'class', 'style'] });
  if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!g.on) draw(); });
  size();
})();
