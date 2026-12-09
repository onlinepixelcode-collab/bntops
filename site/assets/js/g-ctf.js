/* B&T OPS: Capture the Flag (mini). A planning game: place five players, watch the round play out. */
(function () {
  'use strict';
  const box = document.querySelector('[data-arcade="ctf"]');
  if (!box) return;

  const $ = s => box.querySelector(s);
  const html = document.documentElement;
  const stage = $('[data-a-stage]');
  const cv = stage && stage.querySelector('canvas');
  if (!cv) return;
  const cx = cv.getContext('2d');
  const scrStart = $('[data-a-start]'), scrEnd = $('[data-a-end]'), live = $('[data-a-live]');
  const isReduced = () => html.classList.contains('reduced');

  /* ---------- field definition (cells; team-local: row 0 = own base) ---------- */
  const W = 11, D = 15, MID = 7, ROUND_T = 45, RESPAWN = 5;
  const grid = new Uint8Array(W * D); // 0 free, 1 cover (blocks movement), 2 wall (blocks movement + sight)
  const halfWalls = [[3, 4], [3, 5], [7, 4], [7, 5]];
  const halfCover = [[4, 2], [6, 2], [2, 3], [8, 3], [1, 6], [5, 6], [9, 6]];
  const midWalls = [[5, 7]], midCover = [[2, 7], [8, 7]];
  const setCell = (i, j, v) => { grid[j * W + i] = v; };
  halfWalls.forEach(([i, j]) => { setCell(i, j, 2); setCell(W - 1 - i, D - 1 - j, 2); });
  halfCover.forEach(([i, j]) => { setCell(i, j, 1); setCell(W - 1 - i, D - 1 - j, 1); });
  midWalls.forEach(([i, j]) => setCell(i, j, 2));
  midCover.forEach(([i, j]) => setCell(i, j, 1));
  const obstacles = [];
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) if (grid[j * W + i]) obstacles.push({ i, j, t: grid[j * W + i], x: i + .5, y: j + .5 });
  const cellAt = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return (i < 0 || j < 0 || i >= W || j >= D) ? 2 : grid[j * W + i]; };

  // placement slots (team-local cells)
  const SLOTS = [[1, 1], [3, 1], [5, 1], [7, 1], [9, 1], [1, 3], [3, 3], [5, 3], [7, 3], [9, 3], [1, 5], [5, 5], [9, 5]];
  const SNIPER_POSTS = [[1, 5], [5, 5], [9, 5]];
  const ROLES = ['R', 'F', 'G', 'S'];
  const ROLE = {
    R: { name: 'Runner', speed: 2.5, range: 3, cd: 1.25 },
    F: { name: 'Flanker', speed: 2.15, range: 3.6, cd: 1.1 },
    G: { name: 'Guard', speed: 1.9, range: 3.8, cd: 1.05 },
    S: { name: 'Sniper', speed: 1.3, range: 7.5, cd: 2.1 }
  };
  const FORMATIONS = [
    { name: 'Balanced', plan: [[5, 3, 'R'], [1, 5, 'F'], [9, 5, 'F'], [5, 1, 'G'], [5, 5, 'S']] },
    { name: 'Rush', plan: [[5, 5, 'R'], [3, 3, 'R'], [7, 3, 'R'], [1, 5, 'F'], [9, 5, 'F']] },
    { name: 'Turtle', plan: [[3, 1, 'G'], [7, 1, 'G'], [5, 1, 'G'], [5, 5, 'S'], [5, 3, 'R']] },
    { name: 'Flank-heavy', plan: [[1, 5, 'F'], [1, 3, 'F'], [9, 5, 'F'], [9, 3, 'R'], [5, 1, 'G']] }
  ];
  const AUTO = [[5, 3, 'R'], [1, 5, 'F'], [9, 5, 'F'], [5, 1, 'G'], [5, 5, 'S']];
  const RANKS = [[0, 'Private'], [900, 'Tactician'], [2200, 'Strategist'], [3200, 'Commander']];

  // team-local -> world (team 1 is the point mirror, so the map is fair)
  const toW = (t, x, y) => t ? { x: W - x, y: D - y } : { x, y };
  const flagPos = t => toW(t, 5.5, .5);

  /* ---------- pathfinding (A*, 8-way, no corner cutting) ---------- */
  function freeCellNear(i, j) {
    i = Math.max(0, Math.min(W - 1, i)); j = Math.max(0, Math.min(D - 1, j));
    if (!grid[j * W + i]) return [i, j];
    for (let r = 1; r < 4; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < W && b < D && !grid[b * W + a]) return [a, b];
    }
    return [i, j];
  }
  function astar(si, sj, gi, gj) {
    const N = W * D, gS = new Float32Array(N).fill(1e9), from = new Int16Array(N).fill(-1), closed = new Uint8Array(N);
    const s = sj * W + si, goal = gj * W + gi, open = [s];
    const h = k => { const dx = Math.abs(k % W - gi), dy = Math.abs(((k / W) | 0) - gj); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
    gS[s] = 0;
    while (open.length) {
      let bi = 0, bf = 1e9;
      for (let n = 0; n < open.length; n++) { const f = gS[open[n]] + h(open[n]); if (f < bf) { bf = f; bi = n; } }
      const c = open.splice(bi, 1)[0];
      if (c === goal) break;
      closed[c] = 1;
      const ci = c % W, cj = (c / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= W || nj >= D) continue;
        const k = nj * W + ni;
        if (grid[k] || closed[k]) continue;
        if (di && dj && (grid[cj * W + ni] || grid[nj * W + ci])) continue;
        const g = gS[c] + (di && dj ? 1.414 : 1);
        if (g < gS[k]) { gS[k] = g; from[k] = c; if (open.indexOf(k) < 0) open.push(k); }
      }
    }
    if (from[goal] < 0 && goal !== s) return [];
    const path = [];
    for (let k = goal; k !== s && k >= 0; k = from[k]) path.push({ x: k % W + .5, y: ((k / W) | 0) + .5 });
    return path.reverse();
  }
  function los(a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d * 4);
    for (let k = 1; k < n; k++) { const f = k / n; if (cellAt(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f) === 2) return false; }
    return true;
  }
  function inCover(tg, sh) {
    const vx = sh.x - tg.x, vy = sh.y - tg.y, vl = Math.hypot(vx, vy) || 1;
    for (const o of obstacles) {
      const ox = o.x - tg.x, oy = o.y - tg.y, ol = Math.hypot(ox, oy);
      if (ol < 1.25 && ol > 0 && (ox * vx + oy * vy) / (ol * vl) > .35) return true;
    }
    return false;
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- sound ---------- */
  let ac = null, lastShot = 0;
  const muted = () => { try { return localStorage.getItem('bnt-qd-mute') === '1'; } catch (e) { return false; } };
  function audio() {
    if (ac || muted()) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
    return ac;
  }
  function tone(f, dur, type, vol, when, f2) {
    if (muted()) return;
    const a = audio(); if (!a) return;
    if (a.state === 'suspended') a.resume();
    const t0 = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(vol || .05, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
  }
  const sfx = {
    shot() { const n = performance.now(); if (n - lastShot < 70) return; lastShot = n; tone(rand(1500, 2100), .03, 'square', .018); },
    tag() { tone(260, .16, 'triangle', .07, 0, 110); },
    pickup() { tone(880, .09, 'sine', .07); tone(1320, .14, 'sine', .06, .08); },
    capture() { tone(523, .12, 'triangle', .08); tone(659, .12, 'triangle', .08, .12); tone(784, .26, 'triangle', .09, .24); },
    lost() { tone(330, .18, 'sawtooth', .04, 0, 165); }
  };

  /* ---------- DOM: HUD, mute, buttons ---------- */
  const hudEl = $('[data-a-hud]');
  if (hudEl) hudEl.innerHTML = '<div><span>Round</span><b data-c-round>1/3</b></div><div><span>Score</span><b data-c-score>0–0</b></div><div><span>Time</span><b data-c-time data-g-time>45</b></div><div><span>Best</span><b data-c-best>0</b></div>';
  const hud = { round: $('[data-c-round]'), score: $('[data-c-score]'), time: $('[data-c-time]'), best: $('[data-c-best]') };
  const getBest = () => { try { return +localStorage.getItem('bnt-ctf-best') || 0; } catch (e) { return 0; } };
  if (hud.best) hud.best.textContent = getBest();

  const SPK_ON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  const SPK_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const muteBtn = document.createElement('button');
  muteBtn.type = 'button'; muteBtn.className = 'play__ctl';
  muteBtn.setAttribute('aria-label', 'Mute sound');
  muteBtn.style.cssText = 'position:absolute;top:4px;right:4px;z-index:3;width:44px;height:44px;display:grid;place-items:center;padding:0;border-radius:999px;background:transparent;color:rgb(var(--pc));border:1px solid rgb(var(--pc) / .22);cursor:pointer';
  const syncMute = () => { const m = muted(); muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false'); muteBtn.innerHTML = m ? SPK_OFF : SPK_ON; };
  muteBtn.addEventListener('click', () => {
    try { localStorage.setItem('bnt-qd-mute', muted() ? '0' : '1'); } catch (e) { /* storage off */ }
    syncMute();
    if (!muted()) tone(880, .06, 'sine', .05);
  });
  syncMute();
  stage.appendChild(muteBtn);

  const bar = document.createElement('div');
  bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;flex-wrap:nowrap;justify-content:center;align-items:center;gap:8px;padding:8px;border-top:1px solid rgb(var(--pc) / .12)';
  bar.hidden = true;
  const mkBtn = (label, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--sm ' + cls; b.textContent = label; b.style.minHeight = '44px'; bar.appendChild(b); return b; };
  const bClear = mkBtn('Clear', 'btn--line');
  const bAuto = mkBtn('Auto place', 'btn--line');
  const bReady = mkBtn('Ready', 'btn--accent');
  const bSpeed = mkBtn('2× speed', 'btn--line');
  bSpeed.setAttribute('aria-pressed', 'false');
  stage.appendChild(bar);
  cv.style.cursor = 'pointer';

  let liveT = 0;
  const say = (msg, force) => { const n = performance.now(); if (!live || (!force && n - liveT < 1400)) return; liveT = n; live.textContent = msg; };

  /* ---------- state ---------- */
  const S = {
    phase: 'idle', // idle | plan | play | over
    plan: [], round: 1, wins: [0, 0], results: [],
    caps: [0, 0], time: ROUND_T, speed: 1, paused: false,
    units: [], flags: [{ carrier: null }, { carrier: null }],
    fx: [], flash: null, shake: 0, enemyF: null, lastF: -1,
    tot: { caps: 0, tags: 0, tagged: 0, capsThem: 0 }, rTags: [0, 0], banner: ''
  };

  function defaultRole(u, v) { return v <= 1 ? 'G' : (u <= 2 || u >= 8) ? 'F' : 'R'; }

  function makeUnits(t, plan) {
    return plan.map((p, k) => {
      const [u, v, role] = p;
      const pos = toW(t, u + .5, v + .5);
      let post = null;
      if (role === 'G') post = toW(t, u + .5, Math.min(v, 3) + .5);
      if (role === 'S') {
        let best = SNIPER_POSTS[0], bd = 1e9;
        SNIPER_POSTS.forEach(sp => { const d = Math.hypot(sp[0] - u, sp[1] - v); if (d < bd) { bd = d; best = sp; } });
        post = toW(t, best[0] + .5, best[1] + .5);
      }
      const left = u <= 5;
      const wps = role === 'F' ? (left ? [[.5, 7.5], [1.5, 11.5], [2.5, 13.5]] : [[10.5, 7.5], [9.5, 11.5], [8.5, 13.5]]).map(w => toW(t, w[0], w[1])) : null;
      const off = [-2, -1, 1, 2, 0][k % 5];
      return {
        team: t, role, x: pos.x, y: pos.y, spawn: toW(t, 5.5 + off, .5), post, wps, wp: 0,
        alive: true, respawn: 0, inv: 0, cd: rand(.2, .8), path: null, pathKey: '', repath: 0,
        hasFlag: false, target: null, ghost: 0, gx: 0, gy: 0, moved: false
      };
    });
  }

  /* ---------- simulation ---------- */
  function goalFor(u) {
    const t = u.team, myFlag = flagPos(t), theirFlag = flagPos(1 - t);
    const enemyCarrier = S.flags[t].carrier, mateCarrier = S.flags[1 - t].carrier;
    const near = (p, r) => dist(u, p) < r;
    switch (u.role) {
      case 'R':
        if (u.hasFlag) return { p: myFlag, stop: .1 };
        if (enemyCarrier && near(enemyCarrier, 3.5)) return { p: enemyCarrier, stop: 1.5 };
        if (mateCarrier) return { p: mateCarrier, stop: 1.3 };
        return { p: theirFlag, stop: .1 };
      case 'G': {
        if (enemyCarrier && dist(enemyCarrier, myFlag) < 9) return { p: enemyCarrier, stop: 2 };
        let intr = null, bd = 6;
        for (const e of S.units) if (e.team !== t && e.alive) { const d = dist(e, myFlag); if (d < bd) { bd = d; intr = e; } }
        if (intr) return { p: intr, stop: 2.6 };
        return { p: u.post, stop: .15 };
      }
      case 'F':
        if (enemyCarrier && near(enemyCarrier, 6)) return { p: enemyCarrier, stop: 2 };
        if (mateCarrier) return { p: mateCarrier, stop: 1.4 };
        if (u.target && dist(u, u.target) < 2.6) return null;
        while (u.wp < u.wps.length - 1 && dist(u, u.wps[u.wp]) < .7) u.wp++;
        return { p: u.wps[u.wp], stop: .15 };
      case 'S':
        return { p: u.post, stop: .15 };
    }
    return null;
  }

  function tryMove(u, nx, ny) {
    if (!cellAt(nx, ny)) { u.x = nx; u.y = ny; return true; }
    if (!cellAt(nx, u.y)) { u.x = nx; return true; }
    if (!cellAt(u.x, ny)) { u.y = ny; return true; }
    return false;
  }

  function moveUnit(u, dt) {
    u.moved = false;
    const holds = (u.role === 'G' || u.role === 'S') && u.target;
    const g = holds ? null : goalFor(u);
    if (!g || !g.p) return;
    const dGoal = dist(u, g.p);
    if (dGoal <= g.stop) { u.path = null; return; }
    const gc = freeCellNear(Math.floor(g.p.x), Math.floor(g.p.y)), key = gc[0] + ',' + gc[1];
    u.repath -= dt;
    if (!u.path || u.pathKey !== key || u.repath <= 0) {
      u.path = astar(Math.floor(u.x), Math.floor(u.y), gc[0], gc[1]);
      u.pathKey = key; u.repath = .6;
    }
    let tx, ty;
    if (u.path && u.path.length) {
      const n = u.path[0];
      if (Math.hypot(n.x - u.x, n.y - u.y) < .14) { u.path.shift(); }
      const m = u.path[0] || g.p; tx = m.x; ty = m.y;
    } else { tx = g.p.x; ty = g.p.y; }
    let sp = ROLE[u.role].speed;
    if (u.hasFlag) sp *= .85;
    if (u.role === 'F' && u.target) sp *= .6;
    const dx = tx - u.x, dy = ty - u.y, dl = Math.hypot(dx, dy);
    if (dl < 1e-4) return;
    const step = Math.min(dl, sp * dt);
    u.moved = tryMove(u, u.x + dx / dl * step, u.y + dy / dl * step);
  }

  function tag(victim, shooter) {
    victim.alive = false; victim.respawn = RESPAWN; victim.ghost = .9; victim.gx = victim.x; victim.gy = victim.y; victim.path = null; victim.target = null;
    if (victim.hasFlag) { victim.hasFlag = false; S.flags[1 - victim.team].carrier = null; }
    S.rTags[shooter.team]++;
    if (shooter.team === 0) S.tot.tags++; else S.tot.tagged++;
    if (!isReduced()) S.fx.push({ k: 'splat', x: victim.x, y: victim.y, t: .45, team: victim.team });
    sfx.tag();
    say(shooter.team === 0 ? 'Tagged their ' + ROLE[victim.role].name : 'Your ' + ROLE[victim.role].name + ' was tagged');
  }

  function shoot(u, dt) {
    u.cd -= dt;
    const R = ROLE[u.role];
    let best = null, bd = R.range;
    for (const e of S.units) {
      if (e.team === u.team || !e.alive) continue;
      const d = dist(u, e);
      if (d < bd && los(u, e)) { bd = d; best = e; }
    }
    u.target = best;
    if (!best || u.cd > 0) return;
    u.cd = R.cd * rand(.85, 1.15);
    let p = u.role === 'S' ? .46 - .015 * bd : .62 - .08 * bd;
    if (best.role === 'R' && best.moved) p *= .7; // runners are hard to pin down on the move
    if (u.moved && u.role !== 'S') p *= .8;
    if (inCover(best, u)) p *= .45;
    if (best.inv > 0) p = 0;
    const hit = Math.random() < p;
    const ex = hit ? best.x : best.x + rand(-.5, .5), ey = hit ? best.y : best.y + rand(-.5, .5);
    S.fx.push({ k: 'tr', x1: u.x, y1: u.y, x2: ex, y2: ey, t: .16, team: u.team });
    sfx.shot();
    if (hit) tag(best, u);
  }

  function flagsStep() {
    for (const u of S.units) {
      if (!u.alive) continue;
      const t = u.team;
      if (u.role === 'R' && !u.hasFlag && !S.flags[1 - t].carrier && dist(u, flagPos(1 - t)) < .7) {
        S.flags[1 - t].carrier = u; u.hasFlag = true;
        if (t === 0) { sfx.pickup(); say('Your runner has their flag', true); } else { sfx.lost(); say('They have your flag', true); }
      }
      if (u.hasFlag && dist(u, flagPos(t)) < .8) {
        u.hasFlag = false; S.flags[1 - t].carrier = null; S.caps[t]++;
        if (t === 0) {
          S.tot.caps++; sfx.capture();
          if (!muted() && navigator.vibrate && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) try { navigator.vibrate([40, 40, 80]); } catch (e) { /* no vibrate */ }
          say('Capture! ' + S.caps[0] + '–' + S.caps[1], true);
          S.flash = { text: 'Capture', t: 1.2, team: 0 }; S.shake = 6;
        } else {
          S.tot.capsThem++; sfx.lost();
          say('They captured your flag. ' + S.caps[0] + '–' + S.caps[1], true);
          S.flash = { text: 'They scored', t: 1.2, team: 1 };
        }
      }
    }
  }

  function step(dt) {
    S.time -= dt;
    for (const u of S.units) {
      if (u.ghost > 0) u.ghost -= dt;
      if (!u.alive) {
        u.respawn -= dt;
        if (u.respawn <= 0) { u.alive = true; u.x = u.spawn.x; u.y = u.spawn.y; u.inv = 1.2; u.wp = 0; u.path = null; u.cd = .5; }
        continue;
      }
      if (u.inv > 0) u.inv -= dt;
    }
    const order = S.units.slice().sort(() => Math.random() - .5);
    for (const u of order) if (u.alive) shoot(u, dt);
    for (const u of S.units) if (u.alive) moveUnit(u, dt);
    // soft separation between team-mates
    for (let a = 0; a < S.units.length; a++) for (let b = a + 1; b < S.units.length; b++) {
      const p = S.units[a], q = S.units[b];
      if (!p.alive || !q.alive || p.team !== q.team) continue;
      const d = dist(p, q);
      if (d < .5 && d > 1e-3) {
        const k = (.5 - d) / 2 / d, ox = (p.x - q.x) * k, oy = (p.y - q.y) * k;
        tryMove(p, p.x + ox, p.y + oy); tryMove(q, q.x - ox, q.y - oy);
      }
    }
    flagsStep();
    for (const f of S.fx) f.t -= dt;
    S.fx = S.fx.filter(f => f.t > 0);
    if (S.time <= 0 || S.caps[0] >= 3 || S.caps[1] >= 3) endRound();
  }

  /* ---------- phases ---------- */
  function setBar() {
    const plan = S.phase === 'plan', play = S.phase === 'play';
    bar.hidden = !(plan || play);
    bClear.hidden = bAuto.hidden = bReady.hidden = !plan;
    bSpeed.hidden = !play;
    bReady.disabled = S.plan.length < 5;
    bReady.style.opacity = bReady.disabled ? '.45' : '';
    layout();
  }
  function updHud() {
    if (hud.round) hud.round.textContent = S.round + '/' + Math.max(3, S.round);
    if (hud.score) hud.score.textContent = S.caps[0] + '–' + S.caps[1];
    if (hud.time) hud.time.textContent = Math.max(0, Math.ceil(S.time));
  }

  function startMatch() {
    audio();
    S.round = 1; S.wins = [0, 0]; S.results = []; S.lastF = -1;
    S.tot = { caps: 0, tags: 0, tagged: 0, capsThem: 0 };
    if (S.plan.length !== 5) S.plan = [];
    scrStart.hidden = true; scrEnd.hidden = true;
    box.classList.add('is-on'); document.body.classList.add('is-playing');
    cv.style.cursor = 'pointer';
    S.banner = '';
    toPlan();
    say('Round 1. Place five players on your half, then press Ready.', true);
    loop.last = 0; if (!loop.on) { loop.on = true; requestAnimationFrame(loop); }
  }

  function toPlan() {
    S.phase = 'plan'; S.caps = [0, 0]; S.time = ROUND_T; S.units = []; S.fx = []; S.rTags = [0, 0];
    S.flags = [{ carrier: null }, { carrier: null }];
    updHud(); setBar();
  }

  function startRound() {
    if (S.plan.length < 5) return;
    let f; do { f = Math.floor(Math.random() * FORMATIONS.length); } while (f === S.lastF);
    S.lastF = f; S.enemyF = FORMATIONS[f];
    S.units = makeUnits(0, S.plan).concat(makeUnits(1, S.enemyF.plan));
    S.phase = 'play'; S.time = ROUND_T; S.paused = false;
    setBar(); updHud();
    say('Round ' + S.round + ' live.', true);
  }

  function endRound() {
    const c = S.caps, tg = S.rTags;
    let w = c[0] > c[1] ? 0 : c[1] > c[0] ? 1 : tg[0] > tg[1] ? 0 : tg[1] > tg[0] ? 1 : -1;
    if (w >= 0) S.wins[w]++;
    S.results.push(w);
    const how = c[0] !== c[1] ? 'flags ' + c[0] + '–' + c[1] : 'tags ' + tg[0] + '–' + tg[1];
    const res = w === 0 ? 'Round ' + S.round + ' won' : w === 1 ? 'Round ' + S.round + ' lost' : 'Round ' + S.round + ' drawn';
    S.banner = res + ', ' + how + ' · They ran ' + S.enemyF.name;
    S.flash = { text: w === 0 ? 'Round won' : w === 1 ? 'Round lost' : 'Draw', t: 1.6, team: w === 1 ? 1 : 0 };
    say(res + ', ' + how + '. They played ' + S.enemyF.name + '. Match ' + S.wins[0] + '–' + S.wins[1] + '.', true);
    const done = S.wins[0] >= 2 || S.wins[1] >= 2 || (S.results.length >= 3 && S.wins[0] !== S.wins[1]) || S.results.length >= 5;
    if (done) {
      S.phase = 'over'; setBar();
      setTimeout(endMatch, 1500);
    } else {
      S.round++;
      toPlan();
    }
  }

  function rankFor(score) { let r = RANKS[0][1]; RANKS.forEach(([m, n]) => { if (score >= m) r = n; }); return r; }

  function endMatch() {
    S.phase = 'idle'; setBar();
    box.classList.remove('is-on'); document.body.classList.remove('is-playing');
    const t = S.tot, w = S.wins;
    const score = Math.max(0, w[0] * 1000 + t.caps * 300 + t.tags * 20 - t.tagged * 10);
    const rank = rankFor(score);
    const best = getBest(), isBest = score > best;
    if (isBest) { try { localStorage.setItem('bnt-ctf-best', String(score)); } catch (e) { /* storage off */ } }
    if (hud.best) hud.best.textContent = Math.max(best, score);
    const verdict = w[0] > w[1] ? 'Victory' : w[0] < w[1] ? 'Defeat' : 'Draw';
    const sc = w[0] + '–' + w[1];
    $('[data-a-rank]').textContent = verdict + ' ' + sc + ' · ' + rank;
    $('[data-a-final]').textContent = score;
    $('[data-a-newbest]').hidden = !isBest;
    const next = RANKS.find(([m]) => m > score);
    $('[data-a-next]').textContent = next ? (next[0] - score) + ' points to ' + next[1] : 'Top rank';
    $('[data-a-stats]').innerHTML = '<li><span>Captures</span><b>' + t.caps + '</b></li><li><span>Tags</span><b>' + t.tags + '</b></li><li><span>Tagged</span><b>' + t.tagged + '</b></li><li><span>Rounds won</span><b>' + w[0] + '</b></li>';
    const lead = w[0] > w[1] ? 'I won ' + sc + ' at B&T OPS Capture the Flag. Can you out-plan me? '
      : w[0] < w[1] ? 'I lost ' + sc + ' at B&T OPS Capture the Flag. Think you can out-plan them? '
      : 'I drew ' + sc + ' at B&T OPS Capture the Flag. Can you out-plan me? ';
    const share = $('[data-a-share]');
    if (share) share.href = 'https://wa.me/?text=' + encodeURIComponent(lead + location.origin + location.pathname);
    scrEnd.hidden = false;
    say(verdict + ' ' + sc + '. Score ' + score + '. Rank ' + rank + '.', true);
    const again = $('[data-a-again]'); if (again) again.focus({ preventScroll: true });
    draw();
  }

  /* ---------- plan input ---------- */
  function slotFree(u, v) { return !S.plan.some(p => p[0] === u && p[1] === v); }
  function autoPlace() {
    for (const a of AUTO) { if (S.plan.length >= 5) break; if (slotFree(a[0], a[1])) S.plan.push(a.slice()); }
    for (const s of SLOTS) { if (S.plan.length >= 5) break; if (slotFree(s[0], s[1])) S.plan.push([s[0], s[1], defaultRole(s[0], s[1])]); }
    setBar(); say('Five players placed. Press Ready.', true);
  }
  bClear.addEventListener('click', () => { S.plan = []; setBar(); say('Cleared. Place five players.', true); });
  bAuto.addEventListener('click', autoPlace);
  bReady.addEventListener('click', startRound);
  bSpeed.addEventListener('click', () => { S.speed = S.speed === 1 ? 2 : 1; bSpeed.setAttribute('aria-pressed', S.speed === 2 ? 'true' : 'false'); bSpeed.className = 'btn btn--sm ' + (S.speed === 2 ? 'btn--accent' : 'btn--line'); });

  cv.addEventListener('pointerdown', e => {
    if (S.phase !== 'plan') return;
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    // tap a placed player: cycle role
    let hitP = null, hd = Math.max(L.rad * 1.7, 24);
    S.plan.forEach(p => { const s = scr(p[0] + .5, p[1] + .5), d = Math.hypot(s.x - px, s.y - py); if (d < hd) { hd = d; hitP = p; } });
    if (hitP) {
      hitP[2] = ROLES[(ROLES.indexOf(hitP[2]) + 1) % 4];
      say('Player set to ' + ROLE[hitP[2]].name, true);
      return;
    }
    if (S.plan.length >= 5) { say('All five placed. Tap a player to change its role, or press Clear.', true); return; }
    let best = null, bd = Math.max(L.kLat, L.kDep) * 1.6;
    SLOTS.forEach(s => {
      if (!slotFree(s[0], s[1])) return;
      const p = scr(s[0] + .5, s[1] + .5), d = Math.hypot(p.x - px, p.y - py);
      if (d < bd) { bd = d; best = s; }
    });
    if (best) {
      const role = defaultRole(best[0], best[1]);
      S.plan.push([best[0], best[1], role]);
      setBar();
      const left = 5 - S.plan.length;
      say(ROLE[role].name + ' placed. ' + (left ? left + ' left.' : 'Press Ready.'), true);
    }
  });

  /* ---------- layout & drawing ---------- */
  const L = { w: 0, h: 0, dpr: 1, orient: 'p', ox: 0, oy: 0, kLat: 20, kDep: 20, rad: 8, top: 52 };
  function layout() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const bottom = bar.hidden ? 12 : (bar.offsetHeight || 60) + 6;
    const top = L.top, pad = 10;
    const aw = w - pad * 2, ah = h - top - bottom;
    const orient = w > h * 1.1 ? 'l' : 'p';
    let kLat, kDep;
    if (orient === 'p') { kLat = aw / W; kDep = ah / D; } else { kDep = aw / D; kLat = ah / W; }
    if (kLat > kDep * 1.6) kLat = kDep * 1.6;
    if (kDep > kLat * 1.6) kDep = kLat * 1.6;
    const mw = orient === 'p' ? kLat * W : kDep * D, mh = orient === 'p' ? kDep * D : kLat * W;
    Object.assign(L, { w, h, dpr, orient, kLat, kDep, ox: (w - mw) / 2, oy: top + (ah - mh) / 2, mw, mh, rad: Math.max(7, Math.min(kLat, kDep) * .42) });
    if (S.phase !== 'play' || S.paused) draw();
  }
  function scr(x, y) {
    return L.orient === 'p' ? { x: L.ox + x * L.kLat, y: L.oy + (D - y) * L.kDep } : { x: L.ox + y * L.kDep, y: L.oy + x * L.kLat };
  }
  function cellRect(i, j) {
    const a = scr(i, j), b = scr(i + 1, j + 1);
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
  }

  function colors() {
    const cs = getComputedStyle(box);
    const pc = (cs.getPropertyValue('--pc').trim() || '239 236 229').split(/\s+/).join(',');
    return {
      fg: 'rgb(' + pc + ')', fgA: a => 'rgba(' + pc + ',' + a + ')',
      bg: cs.getPropertyValue('--pbg').trim() || '#0A0A09',
      acc: getComputedStyle(html).getPropertyValue('--accent').trim() || '#F28C28',
      red: '#E5483B'
    };
  }
  const font = px => '800 ' + px + 'px "Barlow Condensed", sans-serif';

  function drawFlag(c, x, y, col, s) {
    cx.strokeStyle = c.fg; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(x, y + s * .5); cx.lineTo(x, y - s); cx.stroke();
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(x, y - s); cx.lineTo(x + s * .9, y - s * .72); cx.lineTo(x, y - s * .44); cx.closePath(); cx.fill();
  }

  function drawDisc(c, x, y, team, role, alpha, ring) {
    const r = L.rad;
    cx.globalAlpha = alpha;
    cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2);
    if (team === 0) { cx.fillStyle = c.acc; cx.fill(); cx.strokeStyle = c.acc; }
    else { cx.fillStyle = c.bg; cx.fill(); cx.strokeStyle = c.red; }
    cx.lineWidth = 1.6; cx.stroke();
    if (ring) { cx.beginPath(); cx.arc(x, y, r + 3.5, 0, Math.PI * 2); cx.strokeStyle = c.fgA(.5); cx.lineWidth = 1.2; cx.stroke(); }
    cx.fillStyle = team === 0 ? '#16150F' : c.fg;
    cx.font = font(Math.round(r * 1.25)); cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(role, x, y + r * .07);
    cx.globalAlpha = 1;
  }

  function drawMap(c) {
    const m = { x: L.ox, y: L.oy, w: L.mw, h: L.mh };
    // own half tint in plan phase
    if (S.phase === 'plan') {
      const a = scr(0, 0), b = scr(W, MID);
      cx.fillStyle = c.acc; cx.globalAlpha = .06;
      cx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      cx.globalAlpha = 1;
    }
    // faint grid
    cx.strokeStyle = c.fgA(.07); cx.lineWidth = 1;
    cx.beginPath();
    for (let i = 0; i <= W; i++) { const a = scr(i, 0), b = scr(i, D); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }
    for (let j = 0; j <= D; j++) { const a = scr(0, j), b = scr(W, j); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }
    cx.stroke();
    // border + midline
    cx.strokeStyle = c.fgA(.5); cx.lineWidth = 1.5; cx.strokeRect(m.x, m.y, m.w, m.h);
    const ma = scr(0, D / 2), mb = scr(W, D / 2);
    cx.setLineDash([6, 6]); cx.strokeStyle = c.fgA(.35); cx.beginPath(); cx.moveTo(ma.x, ma.y); cx.lineTo(mb.x, mb.y); cx.stroke(); cx.setLineDash([]);
    // base zones
    [0, 1].forEach(t => {
      const p = scr(flagPos(t).x, flagPos(t).y), rr = Math.min(L.kLat, L.kDep) * 1.15;
      cx.strokeStyle = t ? 'rgba(229,72,59,.55)' : c.acc; cx.globalAlpha = t ? 1 : .7; cx.lineWidth = 1.4;
      cx.setLineDash([3, 4]); cx.beginPath(); cx.arc(p.x, p.y, rr, 0, Math.PI * 2); cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1;
    });
    // obstacles
    for (const o of obstacles) {
      const r = cellRect(o.i, o.j), ins = 2;
      const x = r.x + ins, y = r.y + ins, w = r.w - ins * 2, h = r.h - ins * 2;
      if (o.t === 2) {
        cx.fillStyle = c.fgA(.14); cx.fillRect(x, y, w, h);
        cx.strokeStyle = c.fgA(.75); cx.lineWidth = 1.5; cx.strokeRect(x, y, w, h);
      } else {
        cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
        cx.strokeStyle = c.fgA(.4); cx.lineWidth = 1;
        cx.beginPath();
        for (let k = -h; k < w; k += 5) { cx.moveTo(x + k, y + h); cx.lineTo(x + k + h, y); }
        cx.stroke(); cx.restore();
        cx.strokeStyle = c.fgA(.55); cx.lineWidth = 1.4; cx.strokeRect(x, y, w, h);
      }
    }
    // lane labels (subtle)
    if (S.phase === 'plan' || S.phase === 'idle') {
      cx.fillStyle = c.fgA(.3); cx.font = font(Math.max(10, Math.round(Math.min(L.kLat, L.kDep) * .42))); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      [['LEFT', 1.5], ['CENTRE', 5.5], ['RIGHT', 9.5]].forEach(([s, u]) => { const p = scr(u, 4.5); cx.fillText(s, p.x, p.y); });
    }
  }

  function drawIntent(c) {
    cx.strokeStyle = c.acc; cx.globalAlpha = .55; cx.lineWidth = 1.4; cx.setLineDash([4, 5]);
    for (const p of S.plan) {
      const [u, v, role] = p, pts = [[u + .5, v + .5]];
      if (role === 'R') pts.push([5.5, D - .5]);
      else if (role === 'G') pts.push([u + .5, Math.min(v, 3) + .5], [5.5, .5]);
      else if (role === 'S') { let best = SNIPER_POSTS[0], bd = 1e9; SNIPER_POSTS.forEach(s => { const d = Math.hypot(s[0] - u, s[1] - v); if (d < bd) { bd = d; best = s; } }); pts.push([best[0] + .5, best[1] + .5]); }
      else (u <= 5 ? [[.5, 7.5], [1.5, 11.5], [2.5, 13.5]] : [[10.5, 7.5], [9.5, 11.5], [8.5, 13.5]]).forEach(w => pts.push(w));
      if (pts.length < 2) continue;
      cx.beginPath();
      pts.forEach((q, k) => { const s = scr(q[0], q[1]); if (k) cx.lineTo(s.x, s.y); else cx.moveTo(s.x, s.y); });
      cx.stroke();
      if (role === 'S') { const q = pts[pts.length - 1], s = scr(q[0], q[1]); cx.setLineDash([]); cx.beginPath(); cx.arc(s.x, s.y, ROLE.S.range * Math.min(L.kLat, L.kDep), 0, Math.PI * 2); cx.globalAlpha = .12; cx.stroke(); cx.globalAlpha = .55; cx.setLineDash([4, 5]); }
    }
    cx.setLineDash([]); cx.globalAlpha = 1;
  }

  function drawBand(c) {
    const w = L.w, right = 56, maxW = w - 12 - right;
    let line1;
    if (S.phase === 'plan') {
      const left = 5 - S.plan.length;
      const ran = S.enemyF && S.round > 1 ? ' · They ran ' + S.enemyF.name : '';
      if (left) line1 = 'Round ' + S.round + ran + ' · Place 5 · ' + left + ' left';
      else line1 = S.banner ? S.banner : 'Round ' + S.round + ' · Tap a player to change role';
    } else if (S.phase === 'play') {
      line1 = 'Round ' + S.round + ' · Flags ' + S.caps[0] + '–' + S.caps[1] + ' · Match ' + S.wins[0] + '–' + S.wins[1] + (S.paused ? ' · Paused' : '');
    } else if (S.phase === 'over') line1 = S.banner;
    else line1 = 'Capture the Flag';
    let fs = 15;
    cx.font = font(fs);
    while (fs > 10 && cx.measureText(line1).width > maxW) { fs--; cx.font = font(fs); }
    cx.fillStyle = c.fg; cx.textAlign = 'left'; cx.textBaseline = 'middle';
    cx.fillText(line1.toUpperCase(), 12, 15);
    // legend
    const r = 7; let x = 12 + r; const y = 36;
    cx.font = font(12);
    for (const k of ROLES) {
      cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fillStyle = c.acc; cx.fill();
      cx.fillStyle = '#16150F'; cx.textAlign = 'center'; cx.fillText(k, x, y + .5);
      cx.fillStyle = c.fgA(.7); cx.textAlign = 'left';
      const lab = ROLE[k].name; cx.fillText(lab, x + r + 4, y + .5);
      x += r * 2 + 4 + cx.measureText(lab).width + 12;
      if (x > maxW) break;
    }
    if (S.phase === 'play' || S.phase === 'plan') {
      // enemy marker legend
      if (x + 70 < maxW + 20) {
        cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fillStyle = c.bg; cx.fill(); cx.strokeStyle = c.red; cx.lineWidth = 1.5; cx.stroke();
        cx.fillStyle = c.fgA(.7); cx.fillText('Them', x + r + 4, y + .5);
      }
    }
  }

  function draw() {
    if (!L.w) return;
    const c = colors();
    cx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    cx.clearRect(0, 0, L.w, L.h);
    cx.save();
    if (S.shake > 0 && !isReduced()) { cx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake)); }
    drawMap(c);
    // flags at base
    [0, 1].forEach(t => {
      if (S.flags[t].carrier) return;
      const p = scr(flagPos(t).x, flagPos(t).y);
      drawFlag(c, p.x, p.y + L.rad * .3, t ? c.red : c.acc, L.rad * 1.5);
    });
    if (S.phase === 'plan') {
      // free slots
      if (S.plan.length < 5) {
        cx.strokeStyle = c.acc; cx.lineWidth = 1.4; cx.setLineDash([3, 3]);
        SLOTS.forEach(s => { if (!slotFree(s[0], s[1])) return; const p = scr(s[0] + .5, s[1] + .5); cx.beginPath(); cx.arc(p.x, p.y, L.rad * .95, 0, Math.PI * 2); cx.stroke(); });
        cx.setLineDash([]);
      }
      drawIntent(c);
      S.plan.forEach(p => { const s = scr(p[0] + .5, p[1] + .5); drawDisc(c, s.x, s.y, 0, p[2], 1, false); });
    } else {
      // tracers
      for (const f of S.fx) {
        if (f.k === 'tr') {
          const a = scr(f.x1, f.y1), b = scr(f.x2, f.y2);
          cx.strokeStyle = f.team ? c.red : c.acc; cx.globalAlpha = Math.min(1, f.t / .16) * .9; cx.lineWidth = 1.4;
          cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); cx.globalAlpha = 1;
        } else if (f.k === 'splat') {
          const p = scr(f.x, f.y), k = 1 - f.t / .45;
          cx.strokeStyle = f.team ? c.red : c.acc; cx.globalAlpha = 1 - k; cx.lineWidth = 1.5;
          cx.beginPath(); cx.arc(p.x, p.y, L.rad * (1 + k * 1.6), 0, Math.PI * 2); cx.stroke();
          for (let n = 0; n < 6; n++) { const an = n * 1.047 + .3, r1 = L.rad * (1.1 + k), r2 = L.rad * (1.5 + k * 2); cx.beginPath(); cx.moveTo(p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1); cx.lineTo(p.x + Math.cos(an) * r2, p.y + Math.sin(an) * r2); cx.stroke(); }
          cx.globalAlpha = 1;
        }
      }
      for (const u of S.units) {
        if (!u.alive) {
          if (u.ghost > 0) { const p = scr(u.gx, u.gy); drawDisc(c, p.x, p.y, u.team, u.role, Math.max(0, u.ghost) * .35, false); }
          continue;
        }
        const p = scr(u.x, u.y);
        const blink = u.inv > 0 ? (.55 + .45 * Math.abs(Math.sin(u.inv * 12))) : 1;
        drawDisc(c, p.x, p.y, u.team, u.role, isReduced() && u.inv > 0 ? .7 : blink, false);
        if (u.hasFlag) drawFlag(c, p.x + L.rad * .55, p.y - L.rad * .6, u.team ? c.acc : c.red, L.rad * 1.2);
      }
    }
    cx.restore();
    if (S.flash && S.flash.t > 0) {
      const k = isReduced() ? 1 : Math.min(1, S.flash.t / .4);
      cx.globalAlpha = k;
      cx.font = font(Math.round(Math.min(L.w / 8, 56))); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillStyle = S.flash.team ? c.red : c.acc;
      cx.fillText(S.flash.text.toUpperCase(), L.w / 2, L.oy + L.mh / 2);
      cx.globalAlpha = 1;
    }
    drawBand(c);
  }

  /* ---------- loop ---------- */
  function loop(now) {
    if (!box.classList.contains('is-on') && S.phase === 'idle') { loop.on = false; return; }
    const dtR = loop.last ? Math.min(.05, (now - loop.last) / 1000) : 0;
    loop.last = now;
    if (S.phase === 'play' && !S.paused && dtR > 0) {
      let rem = dtR * S.speed;
      while (rem > 1e-6 && S.phase === 'play') { const d = Math.min(.05, rem); step(d); rem -= d; }
      updHud();
    }
    if (S.flash) { S.flash.t -= dtR; if (S.flash.t <= 0) S.flash = null; }
    if (S.shake > 0) { S.shake *= .86; if (S.shake < .3) S.shake = 0; }
    draw();
    requestAnimationFrame(loop);
  }
  loop.on = false; loop.last = 0;

  /* ---------- wiring ---------- */
  box.addEventListener('click', e => { if (e.target.closest('[data-a-go]')) startMatch(); });
  document.addEventListener('visibilitychange', () => {
    if (S.phase !== 'play') return;
    if (document.hidden) { S.paused = true; } else { S.paused = false; loop.last = 0; }
  });
  new MutationObserver(() => { if (!loop.on) draw(); }).observe(html, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'class'] });
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(cv); else window.addEventListener('resize', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!loop.on) draw(); });
  layout();
})();
