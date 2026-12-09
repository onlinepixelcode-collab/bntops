/* Glow Night: a 45-second torch-and-target game for B&T OPS. No libraries. */
(function () {
  'use strict';
  const box = document.querySelector('[data-arcade="glow"]');
  if (!box) return;

  const $ = s => box.querySelector(s);
  const stage = $('[data-a-stage]'), cv = stage && stage.querySelector('canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const hudEl = $('[data-a-hud]'), scrStart = $('[data-a-start]'), scrEnd = $('[data-a-end]'), live = $('[data-a-live]');
  const root = document.documentElement;

  /* ---------- constants ---------- */
  const DURATION = 45, FINAL = 5;
  const FIELD = '#080807', PENALTY = '#E5483B', BONE = '#EFECE5', CYAN = '#9FE3E8';
  const FONT = '"Barlow Condensed", sans-serif';
  const RANKS = [[0, 'Night Owl'], [4000, 'Torchbearer'], [10000, 'Shadow Hunter'], [18000, 'Glow Legend']];
  const BEST_KEY = 'bnt-glow-best', MUTE_KEY = 'bnt-qd-mute';

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const getBest = () => parseInt(store.get(BEST_KEY), 10) || 0;
  const reduced = () => root.classList.contains('reduced');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const fmt = n => Math.round(n).toLocaleString('en-ZA').replace(/ |\s/g, ',');
  let accent = '#F28C28';
  function readAccent() {
    const v = getComputedStyle(root).getPropertyValue('--accent').trim();
    accent = v || '#F28C28';
  }
  function hexA(hex, a) {
    let h = String(hex).trim();
    if (h[0] === '#') {
      h = h.slice(1);
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      const n = parseInt(h.slice(0, 6), 16);
      if (!isNaN(n)) return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
    }
    const m = h.match(/rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(',').map(s => parseFloat(s)); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; }
    return `rgba(242,140,40,${a})`;
  }

  /* ---------- HUD ---------- */
  hudEl.innerHTML = '<div><span>Score</span><b data-h-score>0</b></div>' +
    '<div><span>Time</span><b data-h-time data-g-time>45</b></div>' +
    '<div><span>Battery</span><b data-h-bat>100%</b></div>' +
    '<div><span>Best</span><b data-h-best>0</b></div>';
  const hud = { score: $('[data-h-score]'), time: $('[data-h-time]'), bat: $('[data-h-bat]'), best: $('[data-h-best]') };
  hud.best.textContent = fmt(getBest());

  /* ---------- mute toggle ---------- */
  const ICON_ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICON_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'play__ctl';
  muteBtn.setAttribute('aria-label', 'Mute sound');
  muteBtn.style.cssText = 'position:absolute;top:10px;right:10px;z-index:4;width:42px;height:42px;padding:0;display:grid;place-items:center;border-radius:50%;border:1px solid rgba(239,236,229,.28);background:rgba(8,8,7,.66);color:#EFECE5;cursor:pointer';
  stage.appendChild(muteBtn);
  let muted = store.get(MUTE_KEY) === '1';
  function syncMute() { muteBtn.setAttribute('aria-pressed', String(muted)); muteBtn.innerHTML = muted ? ICON_OFF : ICON_ON; }
  syncMute();
  muteBtn.addEventListener('click', e => {
    e.stopPropagation();
    muted = !muted; store.set(MUTE_KEY, muted ? '1' : '0'); syncMute();
    if (!muted) { ensureAudio(); ping(); }
  });

  /* ---------- pause overlay ---------- */
  const scrPause = document.createElement('div');
  scrPause.className = 'play__screen';
  scrPause.hidden = true;
  scrPause.innerHTML = '<p class="label">Torch off</p><p class="play__title">Paused</p>' +
    '<div class="actions"><button type="button" class="btn btn--accent" data-a-resume>Resume</button>' +
    '<button type="button" class="btn btn--line" data-a-quit>End round</button></div>';
  stage.insertBefore(scrPause, muteBtn);

  /* ---------- sound ---------- */
  let ac = null, master = null;
  function ensureAudio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(type, f0, f1, dur, vol, delay) {
    if (muted || !ac) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (muted || !ac) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  const hum = () => { tone('sine', 196, 210, 0.32, 0.05); tone('sine', 392, 420, 0.28, 0.02); };
  const shot = () => noise(0.07, 0.35, 1800);
  const ping = () => { tone('triangle', 880, 1320, 0.16, 0.16); };
  const glowPing = () => { tone('triangle', 988, 1480, 0.14, 0.16); tone('sine', 1976, 1976, 0.18, 0.05, 0.04); };
  const buzz = () => { tone('sawtooth', 130, 90, 0.22, 0.09); tone('square', 65, 60, 0.2, 0.05); };
  const tick = hi => tone('square', hi ? 880 : 520, hi ? 880 : 520, 0.08, 0.06);
  const vibe = ms => { if (!muted && navigator.vibrate && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } };

  /* ---------- canvas size ---------- */
  let W = 0, H = 0, DPR = 1, scenery = [];
  function size() {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildScenery();
    for (const t of g.targets) { t.x = clamp(t.x, t.r + 8, W - t.r - 8); t.y = clamp(t.y, t.r + 8, H - t.r - 8); }
    if (beam.x > W || beam.y > H) { beam.x = W * 0.5; beam.y = H * 0.5; }
    if (state !== 'play' && state !== 'count') draw(performance.now());
  }
  const phone = () => W < 600;
  const baseBeam = () => phone() ? 75 : 90;

  /* Field clutter (crates, barrels, sandbags) only seen in the beam */
  function buildScenery() {
    scenery = [];
    const n = Math.round(W * H / 26000) + 6;
    for (let i = 0; i < n; i++) {
      const k = Math.random();
      scenery.push({ k: k < 0.4 ? 'crate' : k < 0.7 ? 'barrel' : 'bag', x: rand(0, W), y: rand(0, H), s: rand(16, 34), a: rand(-0.3, 0.3) });
    }
    for (let i = 0; i < Math.round(W * H / 2600); i++) scenery.push({ k: 'grass', x: rand(0, W), y: rand(0, H), s: rand(4, 9), a: rand(-0.6, 0.6) });
  }
  function drawScenery(alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.5;
    for (const o of scenery) {
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a);
      if (o.k === 'crate') {
        ctx.fillStyle = '#3a3428'; ctx.strokeStyle = '#5a5140';
        ctx.fillRect(-o.s, -o.s * 0.8, o.s * 2, o.s * 1.6); ctx.strokeRect(-o.s, -o.s * 0.8, o.s * 2, o.s * 1.6);
        ctx.beginPath(); ctx.moveTo(-o.s, -o.s * 0.8); ctx.lineTo(o.s, o.s * 0.8); ctx.stroke();
      } else if (o.k === 'barrel') {
        ctx.fillStyle = '#2c3330'; ctx.strokeStyle = '#4b5650';
        ctx.beginPath(); ctx.arc(0, 0, o.s * 0.75, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, o.s * 0.45, 0, 6.283); ctx.stroke();
      } else if (o.k === 'bag') {
        ctx.fillStyle = '#3b382f'; ctx.strokeStyle = '#575244';
        for (let j = -1; j <= 1; j++) { ctx.beginPath(); ctx.ellipse(j * o.s * 0.9, 0, o.s * 0.5, o.s * 0.3, 0, 0, 6.283); ctx.fill(); ctx.stroke(); }
      } else {
        ctx.strokeStyle = '#3d4434';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-o.s * 0.4, -o.s); ctx.moveTo(0, 0); ctx.lineTo(o.s * 0.3, -o.s * 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- state ---------- */
  let state = 'idle'; // idle | count | play | pause | over
  const g = { targets: [], fx: [], texts: [] };
  const beam = { x: 0, y: 0, touch: false, speed: 0, moved: 0 };
  let countUntil = 0, lastCount = -1, lastFrame = 0, raf = 0, finalAnnounced = false, flatAnnounced = false, quitFlag = false;
  beam.x = 300; beam.y = 200;

  function reset() {
    Object.assign(g, {
      T: 0, targets: [], fx: [], texts: [], score: 0, streak: 0, bestStreak: 0, hits: 0, glowHits: 0,
      shots: 0, sticks: 0, battery: 1, flat: false, nextSpawn: 0.6, shake: 0
    });
    finalAnnounced = false; flatAnnounced = false; quitFlag = false;
  }
  reset();

  /* difficulty over the round, p: 0 → 1 */
  const tuning = p => ({
    max: Math.round(2 + p * 3.2),                 // targets alive at once: 2 → 5
    glow: 0.55 - p * 0.2,                         // glow time: 550 ms → 350 ms
    hide: 2.0 - p * 0.5,                          // visible-by-torch time: 2.0 s → 1.5 s
    gap: 0.95 - p * 0.5                           // spawn gap: 0.95 s → 0.45 s
  });

  function spawn() {
    const p = g.T / DURATION, tu = tuning(p);
    const alive = g.targets.filter(t => !t.done).length;
    if (alive >= tu.max) return;
    const stick = Math.random() < 0.2 + p * 0.08;
    const r = phone() ? 17 : 21;
    const pad = r * 2 + 10, topPad = 60; // keep clear of the mute button / banner
    let x = 0, y = 0, ok = false;
    for (let i = 0; i < 18 && !ok; i++) {
      x = rand(pad, W - pad); y = rand(topPad, H - pad);
      ok = g.targets.every(t => t.done || Math.hypot(t.x - x, t.y - y) > r * 4.2);
    }
    if (!ok) return;
    g.targets.push({ kind: stick ? 'stick' : 'target', x, y, r, born: g.T, glow: tu.glow, life: tu.glow + tu.hide, ang: rand(-1.2, 1.2), done: false });
    hum();
  }

  /* ---------- flow ---------- */
  function start() {
    ensureAudio(); readAccent(); size(); reset();
    scrStart.hidden = true; scrEnd.hidden = true; scrPause.hidden = true;
    muteBtn.hidden = false;
    box.classList.add('is-on'); document.body.classList.add('is-playing');
    beam.x = W / 2; beam.y = H / 2;
    updateHud();
    live.textContent = 'Glow Night. Round starts in 3.';
    beginCount(3, 1);
    cv.focus({ preventScroll: true });
  }
  function beginCount(n, step) {
    state = 'count'; countUntil = performance.now() + n * step * 1000; countStep = step; lastCount = -1;
    loop();
  }
  let countStep = 1;
  function pause() {
    if (state !== 'play' && state !== 'count') return;
    state = 'pause'; scrPause.hidden = false;
    live.textContent = 'Paused.';
    draw(performance.now());
    const b = scrPause.querySelector('[data-a-resume]'); b && b.focus({ preventScroll: true });
  }
  function resume() {
    if (state !== 'pause') return;
    scrPause.hidden = true; live.textContent = 'Resuming.';
    cv.focus({ preventScroll: true });
    beginCount(3, 0.5);
  }
  function end(quit) {
    state = 'over'; cancelAnimationFrame(raf); raf = 0;
    box.classList.remove('is-on'); document.body.classList.remove('is-playing');
    scrPause.hidden = true;
    const score = Math.max(0, Math.round(g.score));
    const best = getBest(), isBest = !quit && score > best;
    if (isBest) store.set(BEST_KEY, String(score));
    hud.best.textContent = fmt(Math.max(best, isBest ? score : 0));
    let ri = 0; RANKS.forEach((r, i) => { if (score >= r[0]) ri = i; });
    const acc = g.shots ? Math.round(g.hits / g.shots * 100) : 0;
    const set = (sel, v) => { const el = $(sel); if (el) el.textContent = v; };
    set('[data-a-rank]', quit ? 'Round ended early' : RANKS[ri][1]);
    set('[data-a-final]', fmt(score));
    set('[data-a-next]', quit ? 'Play a full round to earn a rank' : ri < RANKS.length - 1 ? `${fmt(RANKS[ri + 1][0] - score)} points to ${RANKS[ri + 1][1]}` : 'Top rank');
    const stats = $('[data-a-stats]');
    if (stats) stats.innerHTML = `<li><span>Accuracy</span><b>${acc}%</b></li><li><span>Glow hits</span><b>${g.glowHits}</b></li><li><span>Best streak</span><b>${g.bestStreak}</b></li><li><span>Glow sticks hit</span><b>${g.sticks}</b></li>`;
    const nb = $('[data-a-newbest]'); if (nb) nb.hidden = !isBest;
    const share = $('[data-a-share]');
    if (share) {
      if (quit || score <= 0) share.style.display = 'none';
      else {
        share.style.display = '';
        share.href = 'https://wa.me/?text=' + encodeURIComponent(`I scored ${fmt(score)} on B&T OPS Glow Night. Think you can see in the dark? ` + location.origin + location.pathname);
      }
    }
    scrEnd.hidden = false;
    muteBtn.hidden = true; // keep the end card clear; it returns on the next round
    g.targets = []; g.fx = []; g.texts = [];
    draw(performance.now());
    live.textContent = quit ? `Round ended. Score ${fmt(score)}.` : `Round over. ${RANKS[ri][1]}. Score ${fmt(score)}. Accuracy ${acc} percent.` + (isBest ? ' New personal best.' : '');
    const again = $('[data-a-again]'); again && again.focus({ preventScroll: true });
  }

  /* ---------- loop ---------- */
  function loop() {
    if (!raf) { lastFrame = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function frame(now) {
    raf = 0;
    if (state === 'count') {
      const left = countUntil - now;
      const n = Math.ceil(left / (countStep * 1000));
      if (n !== lastCount && n > 0) { lastCount = n; tick(false); }
      if (left <= 0) { state = 'play'; tick(true); if (g.T === 0) live.textContent = 'Go. 45 seconds.'; lastFrame = now; }
    } else if (state === 'play') {
      const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
      update(dt);
    }
    lastFrame = now;
    if (state === 'play' || state === 'count') { draw(now); raf = requestAnimationFrame(frame); }
  }

  function update(dt) {
    g.T += dt;
    const p = g.T / DURATION, tu = tuning(Math.min(1, p));
    // battery: drains while the torch sweeps, recharges while held still
    beam.speed += ((beam.moved / Math.max(dt, 0.001)) - beam.speed) * Math.min(1, dt * 8);
    beam.moved = 0;
    const moving = beam.speed > 140;
    if (g.flat) {
      g.battery = Math.min(1, g.battery + dt * (moving ? 0.1 : 0.28));
      if (g.battery >= 0.4) { g.flat = false; flatAnnounced = false; }
    } else if (moving) {
      g.battery = Math.max(0, g.battery - dt * (0.07 + Math.min(1, beam.speed / 1500) * 0.06));
      if (g.battery <= 0) {
        g.flat = true;
        if (!flatAnnounced) { flatAnnounced = true; live.textContent = 'Battery flat. Hold the torch still to recharge.'; }
      }
    } else {
      g.battery = Math.min(1, g.battery + dt * 0.2);
    }
    // spawns
    g.nextSpawn -= dt;
    if (g.nextSpawn <= 0) { spawn(); g.nextSpawn = tu.gap * rand(0.75, 1.25); }
    // expire
    for (const t of g.targets) if (!t.done && g.T - t.born > t.life) t.done = true;
    g.targets = g.targets.filter(t => !t.done);
    g.fx = g.fx.filter(f => g.T - f.t < f.d);
    g.texts = g.texts.filter(f => g.T - f.t < 0.9);
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt);
    if (!finalAnnounced && g.T >= DURATION - FINAL) { finalAnnounced = true; live.textContent = 'Final 5 seconds. Double points.'; tone('triangle', 660, 990, 0.25, 0.08); }
    if (g.T >= DURATION) { g.T = DURATION; updateHud(); end(false); return; }
    updateHud();
  }

  let hudCache = '';
  function updateHud() {
    const s = fmt(Math.max(0, g.score)), t = Math.max(0, Math.ceil(DURATION - g.T)), b = Math.round(g.battery * 100);
    const key = s + '|' + t + '|' + b + '|' + g.flat;
    if (key === hudCache) return;
    hudCache = key;
    hud.score.textContent = s; hud.time.textContent = t; hud.bat.textContent = b + '%';
    hud.bat.style.color = g.flat || b < 20 ? PENALTY : '';
  }

  /* ---------- shooting ---------- */
  function fire(x, y, touch) {
    g.shots++; shot();
    g.fx.push({ x, y, t: g.T, d: 0.25, c: 'shot' });
    const tol = touch ? 12 : 4;
    let hit = null, hd = Infinity;
    for (const t of g.targets) {
      if (t.done) continue;
      const reach = (t.kind === 'stick' ? t.r * 1.15 : t.r) + tol;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d <= reach && d < hd) { hit = t; hd = d; }
    }
    if (!hit) { if (g.streak) g.streak = 0; return; }
    hit.done = true;
    const age = g.T - hit.born;
    const dbl = g.T >= DURATION - FINAL ? 2 : 1;
    if (hit.kind === 'stick') {
      g.score = Math.max(0, g.score - 100); g.streak = 0; g.sticks++;
      g.texts.push({ x: hit.x, y: hit.y, txt: '−100', c: PENALTY, t: g.T });
      g.fx.push({ x: hit.x, y: hit.y, t: g.T, d: 0.4, c: 'bad' });
      if (!reduced()) g.shake = 0.22;
      buzz(); vibe([30, 40, 30]);
      live.textContent = 'Glow stick. Minus 100. Streak lost.';
      return;
    }
    const glowing = age < hit.glow;
    g.hits++; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
    if (glowing) g.glowHits++;
    const mult = g.streak >= 10 ? 3 : g.streak >= 5 ? 2 : 1;
    const bonus = Math.round(40 * clamp(1 - age / hit.life, 0, 1));
    const pts = ((glowing ? 150 : 100) + bonus) * mult * dbl;
    g.score += pts;
    g.texts.push({ x: hit.x, y: hit.y, txt: '+' + pts, c: glowing ? accent : BONE, t: g.T });
    g.fx.push({ x: hit.x, y: hit.y, t: g.T, d: 0.45, c: 'hit' });
    (glowing ? glowPing : ping)(); vibe(15);
    if (g.streak === 5 || g.streak === 10) live.textContent = `Streak ${g.streak}. Times ${mult}.`;
  }

  /* ---------- pointer input ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function moveBeam(x, y) {
    beam.moved += Math.hypot(x - beam.x, y - beam.y);
    beam.x = clamp(x, 0, W); beam.y = clamp(y, 0, H);
  }
  let touchDown = false;
  cv.addEventListener('pointerdown', e => {
    const [x, y] = pos(e);
    beam.touch = e.pointerType !== 'mouse';
    if (beam.touch) { touchDown = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
    if (state !== 'play') { if (state === 'count') moveBeam(x, y); return; }
    e.preventDefault();
    moveBeam(x, y);
    fire(x, y, beam.touch);
  });
  cv.addEventListener('pointermove', e => {
    const touch = e.pointerType !== 'mouse';
    if (touch && !touchDown) return;
    beam.touch = touch;
    if (state !== 'play' && state !== 'count') return;
    const [x, y] = pos(e); moveBeam(x, y);
  });
  const up = e => { if (e.pointerType !== 'mouse') touchDown = false; };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault(); });

  /* ---------- drawing ---------- */
  function beamRadius(now) {
    if (g.flat) return 16;
    let r = baseBeam() * (0.72 + 0.28 * g.battery);
    if (g.battery < 0.15 && !reduced() && state === 'play') r *= 0.88 + 0.12 * Math.abs(Math.sin(now / 37) * Math.sin(now / 91));
    return r;
  }

  function drawTarget(t, alpha, glowAmt, now) {
    const rm = reduced();
    ctx.save();
    ctx.translate(t.x, t.y);
    if (glowAmt > 0) {
      const pulse = rm ? 1 : 1 + 0.18 * Math.sin(now / 60);
      const halo = t.r * (2.6 + glowAmt * 0.8) * pulse;
      const col = t.kind === 'stick' ? CYAN : accent;
      const gr = ctx.createRadialGradient(0, 0, t.r * 0.4, 0, 0, halo);
      gr.addColorStop(0, hexA(col, 0.45 * glowAmt)); gr.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, halo, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = alpha;
    if (t.kind === 'stick') {
      ctx.rotate(t.ang);
      const L = t.r * 1.35, w = t.r * 0.34;
      ctx.lineCap = 'round';
      ctx.strokeStyle = glowAmt > 0 ? hexA(CYAN, 0.55) : 'rgba(159,227,232,.25)';
      ctx.lineWidth = w * 2 + 6; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.strokeStyle = BONE; ctx.lineWidth = w * 2;
      ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.strokeStyle = 'rgba(8,8,7,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L * 0.55, -w); ctx.lineTo(L * 0.55, w); ctx.stroke();
    } else {
      const ring = glowAmt > 0 ? accent : hexA(accent, 0.85);
      ctx.fillStyle = 'rgba(20,19,16,.9)';
      ctx.beginPath(); ctx.arc(0, 0, t.r, 0, 6.283); ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = ring;
      ctx.beginPath(); ctx.arc(0, 0, t.r - 2, 0, 6.283); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = glowAmt > 0 ? BONE : 'rgba(239,236,229,.7)';
      ctx.beginPath(); ctx.arc(0, 0, t.r * 0.55, 0, 6.283); ctx.stroke();
      ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(0, 0, t.r * 0.2, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  function draw(now) {
    if (!W) return;
    const playing = state === 'play' || state === 'count' || state === 'pause';
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = FIELD; ctx.fillRect(0, 0, W, H);
    if (g.shake > 0) ctx.translate(rand(-4, 4) * g.shake * 4, rand(-4, 4) * g.shake * 4);

    if (!playing) { drawPreview(now); ctx.restore(); return; }

    const br = beamRadius(now);
    drawScenery(0.035);
    // torch beam
    ctx.save();
    ctx.beginPath(); ctx.arc(beam.x, beam.y, br, 0, 6.283); ctx.clip();
    drawScenery(0.75);
    ctx.restore();
    const lg = ctx.createRadialGradient(beam.x, beam.y, 0, beam.x, beam.y, br * 1.15);
    lg.addColorStop(0, 'rgba(255,246,226,.30)'); lg.addColorStop(0.55, 'rgba(255,240,214,.14)'); lg.addColorStop(1, 'rgba(255,240,214,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(beam.x, beam.y, br * 1.15, 0, 6.283); ctx.fill();

    // targets
    for (const t of g.targets) {
      const age = g.T - t.born;
      let glowAmt = 0;
      if (age < t.glow) glowAmt = 1;
      else if (age < t.glow + 0.25) glowAmt = 1 - (age - t.glow) / 0.25;
      const d = Math.hypot(t.x - beam.x, t.y - beam.y);
      const lit = clamp((br + t.r * 0.6 - d) / (br * 0.45), 0, 1);
      const intro = clamp(age / 0.08, 0, 1);
      const a = Math.max(glowAmt * intro, lit);
      if (a > 0.01 || glowAmt > 0) drawTarget(t, a, glowAmt * intro, now);
    }

    // effects
    for (const f of g.fx) {
      const k = (g.T - f.t) / f.d;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      if (f.c === 'shot') {
        ctx.strokeStyle = 'rgba(239,236,229,.8)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(f.x, f.y, 4 + k * 12, 0, 6.283); ctx.stroke();
      } else {
        const col = f.c === 'bad' ? PENALTY : accent;
        ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x, f.y, 14 + k * 34, 0, 6.283); ctx.stroke();
        if (!reduced()) for (let i = 0; i < 8; i++) {
          const an = i * 0.785 + 0.3, rr = 18 + k * 40;
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr, 2.2, 0, 6.283); ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of g.texts) {
      const k = (g.T - f.t) / 0.9;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = f.c; ctx.font = `800 ${phone() ? 22 : 26}px ${FONT}`;
      ctx.fillText(f.txt, f.x, f.y - 24 - k * 26);
    }
    ctx.globalAlpha = 1;

    // crosshair at beam centre (mouse)
    if (!beam.touch && state === 'play') {
      ctx.strokeStyle = 'rgba(239,236,229,.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(beam.x - 11, beam.y); ctx.lineTo(beam.x - 4, beam.y); ctx.moveTo(beam.x + 4, beam.y); ctx.lineTo(beam.x + 11, beam.y);
      ctx.moveTo(beam.x, beam.y - 11); ctx.lineTo(beam.x, beam.y - 4); ctx.moveTo(beam.x, beam.y + 4); ctx.lineTo(beam.x, beam.y + 11);
      ctx.stroke();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(beam.x, beam.y, 1.6, 0, 6.283); ctx.fill();
    }

    // top-left status: streak multiplier, final double
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const mult = g.streak >= 10 ? 3 : g.streak >= 5 ? 2 : 1;
    ctx.font = `800 ${phone() ? 18 : 20}px ${FONT}`;
    ctx.fillStyle = 'rgba(239,236,229,.55)';
    ctx.fillText(`STREAK ${g.streak}`, 14, 14);
    if (mult > 1) { ctx.fillStyle = accent; ctx.fillText(`×${mult}`, 14 + ctx.measureText(`STREAK ${g.streak}  `).width, 14); }
    if (g.flat) { ctx.fillStyle = PENALTY; ctx.fillText('BATTERY FLAT · HOLD STILL', 14, 38); }
    if (g.T >= DURATION - FINAL && state === 'play') {
      ctx.textAlign = 'center';
      const blink = reduced() ? 1 : 0.65 + 0.35 * Math.abs(Math.sin(now / 160));
      ctx.globalAlpha = blink; ctx.fillStyle = accent;
      ctx.font = `800 ${phone() ? 22 : 28}px ${FONT}`;
      ctx.fillText('FINAL 5 · DOUBLE POINTS', W / 2, 14);
      ctx.globalAlpha = 1;
    }

    // countdown
    if (state === 'count') {
      const left = Math.max(0, countUntil - now), stepMs = countStep * 1000;
      const n = Math.max(1, Math.ceil(left / stepMs));
      const k = 1 - (left % stepMs) / stepMs;
      ctx.fillStyle = 'rgba(8,8,7,.45)'; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sc = reduced() ? 1 : 1.25 - 0.25 * k;
      ctx.font = `800 ${Math.round((phone() ? 110 : 150) * sc)}px ${FONT}`;
      ctx.globalAlpha = reduced() ? 1 : 1 - k * 0.5;
      ctx.fillStyle = accent; ctx.fillText(String(n), W / 2, H / 2);
      ctx.globalAlpha = 1;
      ctx.font = `800 ${phone() ? 18 : 22}px ${FONT}`; ctx.fillStyle = 'rgba(239,236,229,.7)';
      ctx.fillText(g.T > 0 ? 'GET READY' : 'FIND THE GLOW · SKIP THE STICKS', W / 2, H / 2 + (phone() ? 80 : 100));
    }
    ctx.restore();
  }

  /* idle / end preview: a still night scene behind the overlays */
  function drawPreview(now) {
    const bx = W * 0.62, by = H * 0.55, br = baseBeam();
    drawScenery(0.035);
    ctx.save(); ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.clip(); drawScenery(0.75); ctx.restore();
    const lg = ctx.createRadialGradient(bx, by, 0, bx, by, br * 1.15);
    lg.addColorStop(0, 'rgba(255,246,226,.30)'); lg.addColorStop(0.55, 'rgba(255,240,214,.14)'); lg.addColorStop(1, 'rgba(255,240,214,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(bx, by, br * 1.15, 0, 6.283); ctx.fill();
    const r = phone() ? 17 : 21;
    drawTarget({ kind: 'target', x: W * 0.24, y: H * 0.3, r }, 1, 1, now);
    drawTarget({ kind: 'target', x: bx + br * 0.25, y: by - br * 0.2, r }, 1, 0, now);
    drawTarget({ kind: 'stick', x: W * 0.3, y: H * 0.78, r, ang: -0.5 }, 1, 0.7, now);
  }

  /* ---------- wiring ---------- */
  box.addEventListener('click', e => {
    if (e.target.closest('[data-a-go]')) { e.preventDefault(); start(); }
    else if (e.target.closest('[data-a-resume]')) resume();
    else if (e.target.closest('[data-a-quit]')) end(true);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (state === 'play' || state === 'count') { e.preventDefault(); pause(); }
    else if (state === 'pause') { e.preventDefault(); resume(); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', () => { if (state === 'play') pause(); });

  new MutationObserver(() => { readAccent(); if (state !== 'play' && state !== 'count') draw(performance.now()); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'class', 'style'] });
  if ('ResizeObserver' in window) new ResizeObserver(() => size()).observe(stage);
  else window.addEventListener('resize', size);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (state !== 'play' && state !== 'count') draw(performance.now()); });

  readAccent();
  size();
})();
