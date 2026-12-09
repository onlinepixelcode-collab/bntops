/* B&T OPS — "Quick Draw": a 30-second reflex range. Original game, Pixel Code. */
(function () {
  'use strict';
  const box = document.querySelector('[data-game]'); if (!box) return;
  const cv = box.querySelector('canvas'), cx = cv.getContext('2d');
  const $ = s => box.querySelector(s);
  const hud = { score: $('[data-g-score]'), time: $('[data-g-time]'), combo: $('[data-g-combo]'), best: $('[data-g-best]') };
  const scrStart = $('[data-g-start]'), scrEnd = $('[data-g-end]'), scrPause = $('[data-g-pausescr]'), live = $('[data-g-live]');
  const btnReload = $('[data-g-reload]'), btnMute = $('[data-g-mute]'), ammoTxt = $('[data-g-ammo]');
  const html = document.documentElement, reduced = html.classList.contains('reduced');
  const ROUND = 30000, FINAL = 5000, MAG = 10, RELOAD_MS = 650, COUNT_MS = 2400;

  /* ---------- difficulty ---------- */
  const DIFF = {
    easy: { label: 'Easy', size: 1.22, life: 1.35, gap: 1.22, move: .55, key: 'bnt-quickdraw-easy' },
    normal: { label: 'Normal', size: 1, life: 1, gap: 1, move: 1, key: 'bnt-quickdraw' },
    hard: { label: 'Hard', size: .8, life: .74, gap: .8, move: 1.45, key: 'bnt-quickdraw-hard' },
  };
  const RANKS = [[0, 'Recruit'], [1000, 'Rookie'], [2400, 'Operator'], [3800, 'Sharpshooter']];

  /* ---------- storage ---------- */
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  };
  let diff = DIFF[ls.get('bnt-qd-diff', 'normal')] ? ls.get('bnt-qd-diff', 'normal') : 'normal';
  let muted = ls.get('bnt-qd-mute', '0') === '1';
  const D = () => DIFF[diff];
  const getBest = () => +ls.get(D().key, 0) || 0;
  const getHist = () => { try { return JSON.parse(ls.get('bnt-qd-hist-' + diff, '[]')) || []; } catch (e) { return []; } };
  const pushHist = s => { const h = getHist(); h.push(s); ls.set('bnt-qd-hist-' + diff, JSON.stringify(h.slice(-5))); };

  /* ---------- colours ---------- */
  let W = 0, H = 0, dpr = 1, accent = '#F28C28';
  let BONE = '#EFECE5', BG = '#0F100E', FGRGB = '239,236,229';
  const syncCols = () => { const light = html.dataset.theme === 'light'; BONE = light ? '#16150F' : '#EFECE5'; const bg = getComputedStyle(box).backgroundColor; BG = bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg) ? bg : (light ? '#F5F2EC' : '#0F100E'); FGRGB = light ? '22,21,15' : '239,236,229'; };
  const readAccent = () => { accent = getComputedStyle(html).getPropertyValue('--accent').trim() || accent; };
  new MutationObserver(readAccent).observe(html, { attributes: true, attributeFilter: ['data-accent'] });
  readAccent();

  /* ---------- sound + buzz (synthesised, no files) ---------- */
  let ac = null;
  const audio = () => { if (muted) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
  function tone(f, dur, type, vol, f2, delay) {
    const a = audio(); if (!a) return; const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), gn = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(gn).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, freq) {
    const a = audio(); if (!a) return; const t = a.currentTime;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; gn.gain.value = vol;
    s.connect(f).connect(gn).connect(a.destination); s.start(t);
  }
  const buzz = ms => { if (!muted && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) { } };
  const sfx = {
    shot() { noise(.07, .32, 2400); tone(150, .05, 'square', .05); },
    hit() { tone(900, .12, 'triangle', .16, 1250); buzz(12); },
    bull() { tone(1180, .16, 'triangle', .18); tone(1770, .12, 'sine', .08); buzz(18); },
    plate() { tone(1250, .32, 'sine', .14); tone(1870, .26, 'sine', .08); buzz(22); },
    friendly() { tone(170, .32, 'sawtooth', .13, 80); buzz([40, 30, 40]); },
    empty() { tone(2100, .025, 'square', .05); },
    reload() { tone(700, .03, 'square', .06); tone(520, .04, 'square', .07, null, RELOAD_MS / 1000 - .05); },
    beep() { tone(660, .12, 'sine', .16); },
    go() { tone(990, .28, 'sine', .2); },
    final() { tone(880, .1, 'square', .07); tone(880, .1, 'square', .07, null, .14); },
  };

  /* ---------- state ---------- */
  const g = {
    phase: 'idle', gt: 0, last: 0, cd: 0, nextSpawn: 0, targets: [], splats: [], pops: [],
    score: 0, combo: 0, maxCombo: 0, hits: 0, shots: 0, friendlyHits: 0, plates: 0, reacts: [],
    shake: 0, ptr: null, id: 0, ammo: MAG, reloadEnd: 0, finalShown: false,
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const ease = t => 1 - Math.pow(1 - t, 3);
  const prog = () => Math.min(1, g.gt / ROUND);
  const isFinal = () => g.phase !== 'idle' && ROUND - g.gt <= FINAL;
  const comboMult = () => Math.min(3, 1 + Math.floor(g.combo / 5) * .5);
  const mult = () => comboMult() * (isFinal() ? 2 : 1);
  const baseR = () => Math.max(22, Math.min(W, H) * (.085 - prog() * .025)) * D().size;

  function size() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (g.phase === 'idle') drawIdle(); else if (g.phase === 'paused') drawScene(performance.now());
  }

  /* ---------- spawning ---------- */
  function free(x, y, r) { return !g.targets.some(t => { const p = tPos(t); return Math.hypot(p.x - x, p.y - y) < (t.r + r) * 1.25 + 14; }); }
  function pick(p) {
    const w = { t: 1, pop: H > 260 ? .32 + p * .3 : 0, mov: (.14 + p * .26) * D().move, plate: .12 + p * .1 };
    let n = Math.random() * (w.t + w.pop + w.mov + w.plate);
    for (const k in w) { if ((n -= w[k]) < 0) return k; } return 't';
  }
  function spawn() {
    const p = prog(), r0 = baseR(), lifeMul = D().life;
    const friendly = g.targets.length > 0 && Math.random() < .16;
    const kind = friendly ? 'f' : pick(p);
    let t = null;
    for (let tries = 0; tries < 24 && !t; tries++) {
      if (kind === 'mov') {
        const r = r0 * .92, dir = Math.random() < .5 ? 1 : -1, y = rand(r + 16, H - r - 40);
        if (!g.targets.some(o => o.kind === 'mov' && Math.abs(o.y - y) < r * 2.6) || tries > 20) {
          const life = 2700 * lifeMul * (1 - p * .3);
          t = { kind, r, y, x0: dir > 0 ? -r : W + r, vx: dir * (W + r * 2) / life, life };
        }
      } else if (kind === 'pop') {
        const r = r0, x = rand(r * 1.5 + 12, W - r * 1.5 - 12), wall = rand(r * 2.2 + 16, H - r * .95 - 40);
        if (free(x, wall - r, r * 1.4)) t = { kind, r, x, wall, life: (1500 - p * 450) * lifeMul + 440 };
      } else {
        const r = kind === 'plate' ? Math.max(13, r0 * .46) : r0;
        const x = rand(r + 14, W - r - 14), y = rand(r + 14, H - r * (kind === 'plate' ? 3 : 1) - 40);
        const life = kind === 'plate' ? (1150 - p * 300) * lifeMul : (1700 - p * 750) * lifeMul;
        if (free(x, y, r)) t = { kind, r, x, y, life };
      }
    }
    if (t) { t.id = ++g.id; t.born = g.gt; g.targets.push(t); }
    g.nextSpawn = g.gt + (rand(720, 980) - p * 420) * D().gap;
  }

  /* position + visibility of a target at the current game time */
  function tPos(t) {
    const age = g.gt - t.born;
    if (t.kind === 'mov') return { x: t.x0 + t.vx * age, y: t.y, s: 1, f: 1 };
    if (t.kind === 'pop') {
      const R = 220, f = age < R ? ease(age / R) : age > t.life - R ? 1 - ease((age - (t.life - R)) / R) : 1;
      return { x: t.x, y: t.wall + t.r - f * (t.r * 2 + 4), s: 1, f };
    }
    const k = age / t.life, s = age < 180 ? ease(age / 180) : k > .82 ? 1 - ease((k - .82) / .18) * .25 : 1;
    return { x: t.x, y: t.y, s, f: 1 };
  }

  /* ---------- drawing ---------- */
  function drawGrid() {
    syncCols(); cx.fillStyle = BG; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = `rgba(${FGRGB},.06)`; cx.lineWidth = 1; cx.beginPath();
    for (let x = (W % 48) / 2; x < W; x += 48) { cx.moveTo(x + .5, 0); cx.lineTo(x + .5, H); }
    for (let y = (H % 48) / 2; y < H; y += 48) { cx.moveTo(0, y + .5); cx.lineTo(W, y + .5); }
    cx.stroke();
  }
  function rings(r) {
    cx.fillStyle = BG; cx.strokeStyle = BONE; cx.lineWidth = 1.6;
    cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.stroke();
    cx.beginPath(); cx.arc(0, 0, r * .66, 0, 7); cx.stroke();
    cx.setLineDash([3, 4]); cx.beginPath(); cx.arc(0, 0, r * .83, 0, 7); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = accent; cx.beginPath(); cx.arc(0, 0, r * .33, 0, 7); cx.fill();
    cx.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => { cx.moveTo(a * r * 1.08, b * r * 1.08); cx.lineTo(a * r * 1.3, b * r * 1.3); }); cx.stroke();
  }
  function lifeBar(r, k, col) {
    cx.strokeStyle = col; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(0, 0, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - k)); cx.stroke();
  }
  function drawTarget(t) {
    const P = tPos(t), r = t.r * P.s, k = (g.gt - t.born) / t.life;
    cx.save();
    if (t.kind === 'pop') {                                       // pop-up: rises from behind a low wall
      const ww = t.r * 2.9, wh = t.r * .95, wa = Math.min(1, P.f * 3);
      cx.save(); cx.beginPath(); cx.rect(0, 0, W, t.wall); cx.clip();
      cx.translate(P.x, P.y); rings(t.r);
      if (P.f > .99) lifeBar(t.r, (g.gt - t.born - 220) / (t.life - 440), accent);
      cx.restore();
      cx.globalAlpha = wa; cx.fillStyle = BG; cx.strokeStyle = BONE; cx.lineWidth = 1.6;
      cx.beginPath(); cx.rect(t.x - ww / 2, t.wall, ww, wh); cx.fill(); cx.stroke();
      cx.save(); cx.beginPath(); cx.rect(t.x - ww / 2, t.wall, ww, wh); cx.clip(); cx.globalAlpha = wa * .35; cx.beginPath();
      for (let i = -wh; i < ww; i += 7) { cx.moveTo(t.x - ww / 2 + i, t.wall + wh); cx.lineTo(t.x - ww / 2 + i + wh, t.wall); } cx.stroke(); cx.restore();
      cx.restore(); return;
    }
    cx.translate(P.x, P.y); cx.lineWidth = 1.6;
    if (t.kind === 'f') {                                         // friendly: hatched plate, do not shoot
      cx.strokeStyle = BONE; cx.fillStyle = BG;
      cx.beginPath(); cx.rect(-r, -r, r * 2, r * 2); cx.fill(); cx.stroke();
      cx.save(); cx.beginPath(); cx.rect(-r, -r, r * 2, r * 2); cx.clip(); cx.globalAlpha = .45; cx.beginPath();
      for (let i = -r * 2; i < r * 2; i += 8) { cx.moveTo(i, -r); cx.lineTo(i + r * 2, r); } cx.stroke(); cx.restore();
      cx.fillStyle = BG; cx.fillRect(-r * .86, -9, r * 1.72, 18);
      cx.fillStyle = BONE; cx.font = `600 ${Math.max(9, r * .26)}px Barlow, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('FRIENDLY', 0, 1);
      lifeBar(r, k, `rgba(${FGRGB},.5)`);
    } else if (t.kind === 'plate') {                              // steel plate on a stand: small, worth more
      cx.strokeStyle = BONE; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(0, r); cx.lineTo(0, r * 2.6); cx.moveTo(-r * .7, r * 2.6); cx.lineTo(r * .7, r * 2.6); cx.stroke();
      cx.fillStyle = accent; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill();
      cx.lineWidth = 1.6; cx.stroke();
      cx.fillStyle = BG; cx.font = `800 ${Math.max(9, r * .62)}px "Barlow Condensed", sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('200', 0, 1);
      lifeBar(r, k, accent);
    } else {                                                      // target / mover: rings + accent bull
      rings(r);
      if (t.kind === 'mov') {                                     // speed lines behind a mover
        cx.strokeStyle = `rgba(${FGRGB},.35)`; cx.lineWidth = 1.4; const d = -Math.sign(t.vx);
        cx.beginPath(); [-.45, 0, .45].forEach(o => { cx.moveTo(d * r * 1.45, o * r); cx.lineTo(d * r * 2.1, o * r); }); cx.stroke();
      } else lifeBar(r, k, accent);
    }
    cx.restore();
  }
  function drawSplat(sp, now) {
    const a = 1 - (now - sp.t) / 2200; if (a <= 0) return false;
    cx.save(); cx.globalAlpha = a * .9; cx.fillStyle = sp.c;
    sp.dots.forEach(d => { cx.beginPath(); cx.arc(sp.x + d[0], sp.y + d[1], d[2], 0, 7); cx.fill(); });
    cx.restore(); return true;
  }
  function drawPop(p, now) {
    const dur = p.dur || 800, k = (now - p.t) / dur; if (k >= 1) return false;
    cx.save(); cx.globalAlpha = 1 - k * k; cx.fillStyle = p.c; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = `800 ${p.huge ? Math.min(p.txt.length > 6 ? 40 : 64, W * (p.txt.length > 6 ? .07 : .14)) : p.big ? 30 : 22}px "Barlow Condensed", sans-serif`;
    cx.fillText(p.txt, p.x, p.y - (p.huge ? 0 : 26 + k * 30)); cx.restore(); return true;
  }
  function drawCross() {
    if (!g.ptr || g.ptr.touch) return; const { x, y } = g.ptr;
    cx.save(); cx.strokeStyle = accent; cx.lineWidth = 1.4; cx.beginPath();
    cx.arc(x, y, 14, 0, 7); cx.moveTo(x - 24, y); cx.lineTo(x - 8, y); cx.moveTo(x + 8, y); cx.lineTo(x + 24, y);
    cx.moveTo(x, y - 24); cx.lineTo(x, y - 8); cx.moveTo(x, y + 8); cx.lineTo(x, y + 24); cx.stroke();
    cx.fillStyle = accent; cx.beginPath(); cx.arc(x, y, 1.6, 0, 7); cx.fill(); cx.restore();
  }
  function drawAmmo(now) {
    const w = 6, gap = 4, x0 = 16, y0 = H - 16, reloading = now < g.reloadEnd;
    cx.save();
    for (let i = 0; i < MAG; i++) {
      const full = reloading ? i < Math.floor((1 - (g.reloadEnd - now) / RELOAD_MS) * MAG) : i < g.ammo;
      cx.fillStyle = full ? accent : `rgba(${FGRGB},.18)`; cx.fillRect(x0 + i * (w + gap), y0 - 16, w, 16);
    }
    if (!g.ammo && !reloading && g.phase === 'play' && Math.floor(now / 260) % 2) {
      cx.fillStyle = accent; cx.font = '800 15px "Barlow Condensed", sans-serif'; cx.textAlign = 'left';
      cx.fillText('RELOAD', x0 + MAG * (w + gap) + 6, y0 - 2);
    }
    cx.restore();
  }
  function drawScene(now) {
    cx.save();
    if (g.shake > 0 && !reduced) { cx.translate(rand(-g.shake, g.shake), rand(-g.shake, g.shake)); g.shake *= .85; if (g.shake < .3) g.shake = 0; }
    drawGrid();
    g.splats = g.splats.filter(s => drawSplat(s, now));
    g.targets.forEach(drawTarget);
    g.pops = g.pops.filter(p => drawPop(p, now));
    cx.restore();
    if (g.phase !== 'idle') drawAmmo(now);
  }
  new MutationObserver(() => { if (g.phase === 'idle') drawIdle(); else if (g.phase === 'paused') drawScene(performance.now()); }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  function drawIdle() {
    drawGrid(); const r = Math.max(22, Math.min(W, H) * .07), save = g.gt; g.gt = 1e6;
    [{ kind: 't', x: W * .18, y: H * .3, r }, { kind: 'f', x: W * .5, y: H * .18, r }, { kind: 'plate', x: W * .84, y: H * .22, r: r * .5 },
     { kind: 'pop', x: W * .76, wall: H * .78, r, life: 4e6 }].forEach(t => { t.born = t.kind === 'pop' ? g.gt - 1e6 : g.gt - 400; t.life = t.life || 1e9; drawTarget(t); });
    g.gt = save;
  }

  /* ---------- loop ---------- */
  function frame(now) {
    if (g.phase !== 'count' && g.phase !== 'play') return;
    const dt = Math.min(50, now - g.last); g.last = now;
    if (g.phase === 'count') {
      const before = Math.ceil(g.cd / 800); g.cd -= dt; const n = Math.ceil(g.cd / 800);
      drawScene(now);
      if (g.cd > 0) {
        if (n !== before) sfx.beep();
        const k = 1 - (g.cd % 800) / 800;
        cx.save(); cx.globalAlpha = 1 - k * .6; cx.fillStyle = accent; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.font = `900 ${Math.min(150, H * .4) * (1.15 - k * .15)}px "Barlow Condensed", sans-serif`; cx.fillText(n, W / 2, H / 2); cx.restore();
        return requestAnimationFrame(frame);
      }
      g.phase = 'play'; sfx.go();
      g.pops.push({ x: W / 2, y: H / 2, t: now, txt: 'GO', c: accent, huge: true, dur: 600 });
      live.textContent = 'Go.';
    }
    g.gt += dt;
    const left = Math.max(0, ROUND - g.gt);
    if (left <= FINAL && !g.finalShown) {
      g.finalShown = true; box.classList.add('is-final'); sfx.final();
      g.pops.push({ x: W / 2, y: H * .5, t: now, txt: 'FINAL 5 · DOUBLE POINTS', c: accent, huge: true, dur: 1300 });
      live.textContent = 'Final five seconds. Double points.';
    }
    if (g.gt >= g.nextSpawn && g.targets.filter(t => t.kind !== 'f').length < 3) spawn();
    g.targets = g.targets.filter(t => {
      if (g.gt - t.born < t.life) return true;
      if (t.kind !== 'f') { g.combo = 0; const P = tPos(t); g.pops.push({ x: Math.max(30, Math.min(W - 30, P.x)), y: t.kind === 'pop' ? t.wall : P.y, t: now, txt: 'MISSED', c: `rgba(${FGRGB},.6)` }); }
      return false;
    });
    if (g.reloadEnd && now >= g.reloadEnd) { g.reloadEnd = 0; g.ammo = MAG; btnReload.classList.remove('is-busy'); }
    drawScene(now); drawCross();
    hud.score.textContent = g.score;
    hud.time.textContent = (left / 1000).toFixed(1);
    hud.combo.textContent = '×' + mult();
    ammoTxt.textContent = g.reloadEnd ? '…' : g.ammo;
    btnReload.classList.toggle('is-empty', !g.ammo && !g.reloadEnd);
    if (left <= 0) return end();
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, touch: e.pointerType === 'touch' }; }
  function reload() {
    if (g.phase !== 'play' || g.reloadEnd || g.ammo === MAG) return;
    g.reloadEnd = performance.now() + RELOAD_MS; btnReload.classList.add('is-busy'); sfx.reload();
  }
  cv.addEventListener('pointermove', e => { g.ptr = pos(e); });
  cv.addEventListener('pointerleave', () => { g.ptr = null; });
  cv.addEventListener('contextmenu', e => { if (g.phase !== 'idle') e.preventDefault(); });
  cv.addEventListener('pointerdown', e => {
    if (g.phase !== 'play') return; e.preventDefault();
    if (e.button === 2) return reload();
    const p = pos(e), now = performance.now(); g.ptr = p;
    if (g.reloadEnd) return;
    if (!g.ammo) { sfx.empty(); g.pops.push({ x: p.x, y: p.y, t: now, txt: 'EMPTY · RELOAD', c: accent }); return; }
    g.ammo--; g.shots++; sfx.shot();
    const tol = p.touch ? 10 : 0;
    const hit = g.targets.slice().reverse().find(t => {
      const P = tPos(t); if (t.kind === 'pop' && (P.f < .6 || p.y > t.wall)) return false;
      const extra = t.kind === 'f' ? t.r * .2 : t.kind === 'plate' ? 6 + tol : tol;
      return Math.hypot(P.x - p.x, P.y - p.y) <= t.r * P.s + extra;
    });
    if (!hit) { g.combo = 0; g.pops.push({ x: p.x, y: p.y, t: now, txt: 'MISS', c: `rgba(${FGRGB},.5)` }); return; }
    const P = tPos(hit);
    g.targets = g.targets.filter(t => t !== hit);
    if (hit.kind === 'f') {
      g.friendlyHits++; g.combo = 0; g.score = Math.max(0, g.score - 150); g.shake = 9; sfx.friendly();
      g.pops.push({ x: p.x, y: p.y, t: now, txt: '−150 FRIENDLY', c: '#E5483B', big: true });
      splat(p.x, p.y, '#E5483B', now); return;
    }
    const d = Math.hypot(P.x - p.x, P.y - p.y) / hit.r;
    const base = hit.kind === 'plate' ? 200 : d < .33 ? 100 : d < .66 ? 50 : 25;
    const bonus = hit.kind === 'mov' ? 40 : hit.kind === 'pop' ? 20 : 0;
    const react = g.gt - hit.born - (hit.kind === 'pop' ? 220 : 0), speed = Math.max(0, Math.round((900 - react) / 30));
    g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo); g.hits++; g.reacts.push(Math.max(0, react));
    if (hit.kind === 'plate') g.plates++;
    const pts = Math.round((base + bonus + speed) * mult()); g.score += pts;
    const top = hit.kind === 'plate' || base === 100;
    g.shake = top ? 4 : 0;
    (hit.kind === 'plate' ? sfx.plate : base === 100 ? sfx.bull : sfx.hit)();
    g.pops.push({ x: P.x, y: P.y, t: now, txt: (hit.kind === 'plate' ? 'PLATE +' : base === 100 ? 'BULL +' : '+') + pts, c: top ? accent : BONE, big: top });
    splat(p.x, p.y, accent, now);
  });
  function splat(x, y, c, t) {
    const dots = [[0, 0, rand(9, 13)]];
    for (let i = 0; i < 14; i++) { const a = rand(0, 7), dd = rand(6, 30); dots.push([Math.cos(a) * dd, Math.sin(a) * dd, rand(1.2, 5.5) * (1 - dd / 40)]); }
    g.splats.push({ x, y, c, t, dots }); if (g.splats.length > 40) g.splats.shift();
  }

  /* ---------- start / pause / end ---------- */
  function showOnly(scr) { [scrStart, scrEnd, scrPause].forEach(s => { s.hidden = s !== scr; }); }
  function countdown() { g.phase = 'count'; g.cd = COUNT_MS; g.last = performance.now(); requestAnimationFrame(frame); }
  function start() {
    readAccent(); size(); audio();
    Object.assign(g, { gt: 0, targets: [], splats: [], pops: [], score: 0, combo: 0, maxCombo: 0, hits: 0, shots: 0, friendlyHits: 0, plates: 0, reacts: [], shake: 0, ammo: MAG, reloadEnd: 0, finalShown: false, nextSpawn: 300 });
    showOnly(null); box.classList.add('is-on'); box.classList.remove('is-final', 'is-paused'); document.body.classList.add('is-playing');
    hud.score.textContent = 0; hud.time.textContent = (ROUND / 1000).toFixed(1); hud.combo.textContent = '×1'; ammoTxt.textContent = MAG;
    live.textContent = `Round starting on ${D().label}. Thirty seconds.`;
    cv.focus({ preventScroll: true });
    countdown();
  }
  function pause() {
    if (g.phase !== 'play' && g.phase !== 'count') return;
    g.phase = 'paused'; box.classList.add('is-paused');
    if (g.reloadEnd) { g.reloadEnd = 0; g.ammo = MAG; btnReload.classList.remove('is-busy'); }
    drawScene(performance.now()); showOnly(scrPause); live.textContent = 'Paused.';
    const r = $('[data-g-resume]'); r && r.focus({ preventScroll: true });
  }
  function resume() {
    if (g.phase !== 'paused') return;
    box.classList.remove('is-paused'); showOnly(null); cv.focus({ preventScroll: true }); live.textContent = 'Resuming.';
    countdown();
  }
  function end(quit) {
    g.phase = 'idle'; box.classList.remove('is-on', 'is-final', 'is-paused'); document.body.classList.remove('is-playing'); g.targets = []; g.reloadEnd = 0;
    btnReload.classList.remove('is-busy', 'is-empty');
    const best = getBest(), isBest = g.score > best && !quit;
    if (isBest) ls.set(D().key, g.score);
    if (!quit) pushHist(g.score);
    const acc = g.shots ? Math.round(g.hits / g.shots * 100) : 0;
    const avg = g.reacts.length ? Math.round(g.reacts.reduce((a, b) => a + b, 0) / g.reacts.length) : 0;
    let ri = 0; RANKS.forEach(([s], i) => { if (g.score >= s) ri = i; });
    const next = RANKS[ri + 1];
    $('[data-g-rank]').textContent = quit ? 'Round stopped' : `${RANKS[ri][1]} · ${D().label}`;
    $('[data-g-final]').textContent = g.score;
    $('[data-g-next]').textContent = quit ? '' : next ? `${(next[0] - g.score).toLocaleString('en-ZA')} points to ${next[1]}` : 'Top rank. Try a harder level.';
    $('[data-g-stats]').innerHTML = `<li><span>Accuracy</span><b>${acc}%</b></li><li><span>Avg reaction</span><b>${avg ? avg + ' ms' : '–'}</b></li><li><span>Best combo</span><b>${g.maxCombo}</b></li><li><span>Friendlies hit</span><b>${g.friendlyHits}</b></li>`;
    const hist = getHist();
    $('[data-g-hist]').innerHTML = hist.length > 1 ? `<span>Last ${hist.length} on ${D().label}</span>` + hist.map((s, i) => `<b${i === hist.length - 1 && !quit ? ' class="is-now"' : ''}>${s}</b>`).join('') : '';
    $('[data-g-newbest]').hidden = !isBest;
    const share = $('[data-g-share]');
    if (share) {
      share.hidden = !!quit || !g.score;
      share.href = 'https://wa.me/?text=' + encodeURIComponent(`I scored ${g.score.toLocaleString('en-ZA')} on B&T OPS Quick Draw (${D().label}). Think you're faster? ${location.origin + location.pathname}`);
    }
    hud.best.textContent = Math.max(best, g.score);
    showOnly(scrEnd); drawIdle();
    live.textContent = quit ? 'Round stopped.' : `Round over. Score ${g.score}. Accuracy ${acc} percent.`;
    const again = $('[data-g-again]'); again && again.focus({ preventScroll: true });
  }

  /* ---------- controls ---------- */
  function setDiff(v) {
    if (!DIFF[v]) return; diff = v; ls.set('bnt-qd-diff', v); hud.best.textContent = getBest();
    box.querySelectorAll('input[name="qd-diff"]').forEach(i => { i.checked = i.value === v; });
  }
  function setMute(m) {
    muted = m; ls.set('bnt-qd-mute', m ? '1' : '0');
    btnMute.setAttribute('aria-pressed', String(m)); btnMute.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
    btnMute.classList.toggle('is-muted', m);
  }
  box.addEventListener('change', e => { if (e.target.name === 'qd-diff') setDiff(e.target.value); });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-g-go]')) start();
    else if (e.target.closest('[data-g-resume]')) resume();
    else if (e.target.closest('[data-g-quit]')) end(true);
    else if (e.target.closest('[data-g-pause]')) pause();
    else if (e.target.closest('[data-g-mute]')) setMute(!muted);
  });
  btnReload.addEventListener('pointerdown', e => { e.preventDefault(); reload(); });   // instant on touch
  btnReload.addEventListener('keydown', e => { if (e.key === 'Enter') reload(); });
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && (g.phase === 'play' || g.phase === 'count')) { e.preventDefault(); pause(); }
    else if ((e.key === 'r' || e.key === 'R' || e.key === ' ') && g.phase === 'play') { e.preventDefault(); reload(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  setDiff(diff); setMute(muted);
  new ResizeObserver(size).observe(cv);
  size();
})();
