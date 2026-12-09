/* B&T OPS — "Quick Draw": a 30-second reflex warm-up on the home page. Original game, Pixel Code. */
(function () {
  'use strict';
  const box = document.querySelector('[data-game]'); if (!box) return;
  const cv = box.querySelector('canvas'), cx = cv.getContext('2d');
  const $ = s => box.querySelector(s);
  const hud = { score: $('[data-g-score]'), time: $('[data-g-time]'), combo: $('[data-g-combo]'), best: $('[data-g-best]') };
  const scrStart = $('[data-g-start]'), scrEnd = $('[data-g-end]'), live = $('[data-g-live]');
  const html = document.documentElement, reduced = html.classList.contains('reduced');
  const ROUND = 30000, BEST_KEY = 'bnt-quickdraw';
  const store = { get() { try { return +localStorage.getItem(BEST_KEY) || 0; } catch (e) { return 0; } }, set(v) { try { localStorage.setItem(BEST_KEY, v); } catch (e) { } } };

  let W = 0, H = 0, dpr = 1, accent = '#F28C28';
  let BONE = '#EFECE5', BG = '#0F100E', FGRGB = '239,236,229';
  const syncCols = () => { const light = document.documentElement.dataset.theme === 'light'; BONE = light ? '#16150F' : '#EFECE5'; const bg = getComputedStyle(box).backgroundColor; BG = bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg) ? bg : (light ? '#F5F2EC' : '#0F100E'); FGRGB = light ? '22,21,15' : '239,236,229'; };
  const readAccent = () => { accent = getComputedStyle(html).getPropertyValue('--accent').trim() || accent; };
  new MutationObserver(readAccent).observe(html, { attributes: true, attributeFilter: ['data-accent'] });
  readAccent();

  function size() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!g.running) drawIdle();
  }

  /* ---------- state ---------- */
  const g = { running: false, start: 0, last: 0, nextSpawn: 0, targets: [], splats: [], pops: [], score: 0, combo: 0, maxCombo: 0, hits: 0, shots: 0, friendlyHits: 0, reacts: [], shake: 0, ptr: null, id: 0 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const ease = t => 1 - Math.pow(1 - t, 3);
  const mult = () => Math.min(3, 1 + Math.floor(g.combo / 5) * .5);

  function spawn(now) {
    const p = Math.min(1, (now - g.start) / ROUND);              // difficulty ramps over the round
    const r = Math.max(24, Math.min(W, H) * (.085 - p * .025));
    let x, y, tries = 0;
    do { x = rand(r + 12, W - r - 12); y = rand(r + 12, H - r - 12); tries++; }
    while (tries < 20 && g.targets.some(t => Math.hypot(t.x - x, t.y - y) < t.r + r + 16));
    const friendly = g.targets.length > 0 && Math.random() < .16;
    g.targets.push({ id: ++g.id, x, y, r, born: now, life: 1700 - p * 750, friendly });
    g.nextSpawn = now + rand(720, 980) - p * 420;
  }

  /* ---------- drawing ---------- */
  function drawGrid() {
    syncCols(); cx.fillStyle = BG; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = `rgba(${FGRGB},.06)`; cx.lineWidth = 1; cx.beginPath();
    for (let x = (W % 48) / 2; x < W; x += 48) { cx.moveTo(x + .5, 0); cx.lineTo(x + .5, H); }
    for (let y = (H % 48) / 2; y < H; y += 48) { cx.moveTo(0, y + .5); cx.lineTo(W, y + .5); }
    cx.stroke();
  }
  function drawTarget(t, now) {
    const age = now - t.born, k = age / t.life;
    const s = age < 180 ? ease(age / 180) : k > .82 ? 1 - ease((k - .82) / .18) * .25 : 1;
    const r = t.r * s; cx.save(); cx.translate(t.x, t.y); cx.lineWidth = 1.6;
    if (t.friendly) {                                             // friendly: hatched plate, do not shoot
      cx.strokeStyle = BONE; cx.fillStyle = BG;
      cx.beginPath(); cx.rect(-r, -r, r * 2, r * 2); cx.fill(); cx.stroke();
      cx.save(); cx.beginPath(); cx.rect(-r, -r, r * 2, r * 2); cx.clip(); cx.globalAlpha = .45; cx.beginPath();
      for (let i = -r * 2; i < r * 2; i += 8) { cx.moveTo(i, -r); cx.lineTo(i + r * 2, r); } cx.stroke(); cx.restore();
      cx.fillStyle = BG; cx.fillRect(-r * .86, -9, r * 1.72, 18);
      cx.fillStyle = BONE; cx.font = `600 ${Math.max(9, r * .26)}px Barlow, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('FRIENDLY', 0, 1);
    } else {                                                      // target: rings + accent bull
      cx.fillStyle = BG; cx.strokeStyle = BONE;
      cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill(); cx.stroke();
      cx.beginPath(); cx.arc(0, 0, r * .66, 0, 7); cx.stroke();
      cx.setLineDash([3, 4]); cx.beginPath(); cx.arc(0, 0, r * .83, 0, 7); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = accent; cx.beginPath(); cx.arc(0, 0, r * .33, 0, 7); cx.fill();
      cx.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => { cx.moveTo(a * r * 1.08, b * r * 1.08); cx.lineTo(a * r * 1.3, b * r * 1.3); }); cx.stroke();
    }
    // life bar
    cx.strokeStyle = t.friendly ? `rgba(${FGRGB},.5)` : accent; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(0, 0, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); cx.stroke();
    cx.restore();
  }
  function drawSplat(sp, now) {
    const a = 1 - (now - sp.t) / 2200; if (a <= 0) return false;
    cx.save(); cx.globalAlpha = a * .9; cx.fillStyle = sp.c;
    sp.dots.forEach(d => { cx.beginPath(); cx.arc(sp.x + d[0], sp.y + d[1], d[2], 0, 7); cx.fill(); });
    cx.restore(); return true;
  }
  function drawPop(p, now) {
    const k = (now - p.t) / 800; if (k >= 1) return false;
    cx.save(); cx.globalAlpha = 1 - k; cx.fillStyle = p.c; cx.font = `800 ${p.big ? 30 : 22}px "Barlow Condensed", sans-serif`;
    cx.textAlign = 'center'; cx.fillText(p.txt, p.x, p.y - 26 - k * 30); cx.restore(); return true;
  }
  function drawCross() {
    if (!g.ptr || g.ptr.touch) return; const { x, y } = g.ptr;
    cx.save(); cx.strokeStyle = accent; cx.lineWidth = 1.4; cx.beginPath();
    cx.arc(x, y, 14, 0, 7); cx.moveTo(x - 24, y); cx.lineTo(x - 8, y); cx.moveTo(x + 8, y); cx.lineTo(x + 24, y);
    cx.moveTo(x, y - 24); cx.lineTo(x, y - 8); cx.moveTo(x, y + 8); cx.lineTo(x, y + 24); cx.stroke();
    cx.fillStyle = accent; cx.beginPath(); cx.arc(x, y, 1.6, 0, 7); cx.fill(); cx.restore();
  }
  new MutationObserver(() => { if (!g.running) drawIdle(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  function drawIdle() {
    drawGrid();
    const now = performance.now();
    [[.2, .3, 'a'], [.78, .62, 'a'], [.52, .22, 'f']].forEach(([px, py, kind], i) =>
      drawTarget({ x: W * px, y: H * py, r: Math.max(24, Math.min(W, H) * .07), born: now - 400, life: 1e9, friendly: kind === 'f' }, now));
  }

  /* ---------- loop ---------- */
  function frame(now) {
    if (!g.running) return;
    const left = Math.max(0, ROUND - (now - g.start));
    if (now >= g.nextSpawn && g.targets.filter(t => !t.friendly).length < 3) spawn(now);
    g.targets = g.targets.filter(t => {
      if (now - t.born < t.life) return true;
      if (!t.friendly) { g.combo = 0; g.pops.push({ x: t.x, y: t.y, t: now, txt: 'MISSED', c: `rgba(${FGRGB},.6)` }); }
      return false;
    });
    cx.save();
    if (g.shake > 0 && !reduced) { cx.translate(rand(-g.shake, g.shake), rand(-g.shake, g.shake)); g.shake *= .85; if (g.shake < .3) g.shake = 0; }
    drawGrid();
    g.splats = g.splats.filter(s => drawSplat(s, now));
    g.targets.forEach(t => drawTarget(t, now));
    g.pops = g.pops.filter(p => drawPop(p, now));
    cx.restore();
    drawCross();
    hud.score.textContent = g.score;
    hud.time.textContent = (left / 1000).toFixed(1);
    hud.combo.textContent = '×' + mult();
    if (left <= 0) return end();
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, touch: e.pointerType === 'touch' }; }
  cv.addEventListener('pointermove', e => { g.ptr = pos(e); });
  cv.addEventListener('pointerleave', () => { g.ptr = null; });
  cv.addEventListener('pointerdown', e => {
    if (!g.running) return; e.preventDefault();
    const p = pos(e), now = performance.now(); g.ptr = p; g.shots++;
    const hit = g.targets.slice().reverse().find(t => Math.hypot(t.x - p.x, t.y - p.y) <= t.r * (t.friendly ? 1.2 : 1) + (p.touch ? 10 : 0));
    if (!hit) { g.combo = 0; g.pops.push({ x: p.x, y: p.y, t: now, txt: 'MISS', c: `rgba(${FGRGB},.5)` }); return; }
    g.targets = g.targets.filter(t => t !== hit);
    if (hit.friendly) {
      g.friendlyHits++; g.combo = 0; g.score = Math.max(0, g.score - 150); g.shake = 9;
      g.pops.push({ x: p.x, y: p.y, t: now, txt: '−150 FRIENDLY', c: '#E5483B', big: true });
      splat(p.x, p.y, '#E5483B', now); return;
    }
    const d = Math.hypot(hit.x - p.x, hit.y - p.y) / hit.r;
    const base = d < .33 ? 100 : d < .66 ? 50 : 25;
    const react = now - hit.born, speed = Math.max(0, Math.round((900 - react) / 30));
    g.combo++; g.maxCombo = Math.max(g.maxCombo, g.combo); g.hits++; g.reacts.push(react);
    const pts = Math.round((base + speed) * mult()); g.score += pts; g.shake = base === 100 ? 4 : 0;
    g.pops.push({ x: hit.x, y: hit.y, t: now, txt: (base === 100 ? 'BULL +' : '+') + pts, c: base === 100 ? accent : BONE, big: base === 100 });
    splat(p.x, p.y, accent, now);
  });
  function splat(x, y, c, t) {
    const dots = [[0, 0, rand(9, 13)]];
    for (let i = 0; i < 14; i++) { const a = rand(0, 7), dd = rand(6, 30); dots.push([Math.cos(a) * dd, Math.sin(a) * dd, rand(1.2, 5.5) * (1 - dd / 40)]); }
    g.splats.push({ x, y, c, t, dots }); if (g.splats.length > 40) g.splats.shift();
  }

  /* ---------- start / end ---------- */
  function start() {
    readAccent(); size();
    Object.assign(g, { running: true, targets: [], splats: [], pops: [], score: 0, combo: 0, maxCombo: 0, hits: 0, shots: 0, friendlyHits: 0, reacts: [], shake: 0 });
    g.start = performance.now(); g.nextSpawn = g.start + 500;
    scrStart.hidden = true; scrEnd.hidden = true; box.classList.add('is-on'); document.body.classList.add('is-playing'); live.textContent = 'Round started. Thirty seconds.';
    cv.focus({ preventScroll: true });
    requestAnimationFrame(frame);
  }
  function end(quit) {
    g.running = false; box.classList.remove('is-on'); document.body.classList.remove('is-playing'); g.targets = [];
    const best = store.get(), isBest = g.score > best && !quit; if (isBest) store.set(g.score);
    const acc = g.shots ? Math.round(g.hits / g.shots * 100) : 0;
    const avg = g.reacts.length ? Math.round(g.reacts.reduce((a, b) => a + b, 0) / g.reacts.length) : 0;
    const rank = g.score >= 3200 ? 'Sharpshooter' : g.score >= 2000 ? 'Operator' : g.score >= 900 ? 'Rookie' : 'Recruit';
    $('[data-g-rank]').textContent = quit ? 'Round stopped' : rank;
    $('[data-g-final]').textContent = g.score;
    $('[data-g-stats]').innerHTML = `<li><span>Accuracy</span><b>${acc}%</b></li><li><span>Avg reaction</span><b>${avg ? avg + ' ms' : '–'}</b></li><li><span>Best combo</span><b>${g.maxCombo}</b></li><li><span>Friendlies hit</span><b>${g.friendlyHits}</b></li>`;
    $('[data-g-newbest]').hidden = !isBest;
    hud.best.textContent = Math.max(best, g.score);
    scrEnd.hidden = false; drawIdle();
    live.textContent = `Round over. Score ${g.score}. Accuracy ${acc} percent.`;
    const again = $('[data-g-again]'); again && again.focus({ preventScroll: true });
  }

  box.addEventListener('click', e => { if (e.target.closest('[data-g-go]')) start(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && g.running) end(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && g.running) end(true); });
  hud.best.textContent = store.get();
  new ResizeObserver(size).observe(cv);
  size();
})();
