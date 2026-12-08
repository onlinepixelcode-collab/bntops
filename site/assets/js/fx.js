/* B&T OPS — crosshair cursor (mouse only) and a paintball splat wherever you click or tap. Pixel Code.
   Both are skipped with reduced motion. The 3D hero and the Quick Draw game handle their own shots. */
(function () {
  'use strict';
  const html = document.documentElement;

  /* ---------- every load, the splats and paint balls land somewhere new ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const gelCls = ['gel--o', 'gel--b', 'gel--g', 'gel--p', 'gel--y', 'gel--v'];
  document.querySelectorAll('.deco').forEach(d => {
    const side = Math.random() < .5 ? 'left' : 'right';
    d.style.left = d.style.right = d.style.bottom = 'auto';
    d.style[side] = `${rand(-9, 5).toFixed(1)}%`;
    d.style.top = `${rand(-4, 82).toFixed(1)}%`;
    d.style.setProperty('--rot', `${Math.round(rand(0, 360))}deg`);
    d.style.scale = rand(.75, 1.2).toFixed(2);
    const svg = d.querySelector('.splat'); if (svg) svg.outerHTML = splatSVG(1 + Math.floor(Math.random() * 9999));
  });
  document.querySelectorAll('.gel').forEach(g => {
    g.style.left = `${rand(2, 94).toFixed(1)}%`; g.style.top = `${rand(4, 90).toFixed(1)}%`;
    g.style.setProperty('--s', `${Math.round(rand(18, 60))}px`);
    g.classList.remove(...gelCls); g.classList.add(gelCls[Math.floor(Math.random() * gelCls.length)]);
  });

  // home banner: keep the paint clear of the headline (one splat on the right edge, one low on the left, beads on the right)
  const hd1 = document.querySelector('.deco--h1'), hd2 = document.querySelector('.deco--h2');
  if (hd1) { hd1.style.left = 'auto'; hd1.style.right = `${rand(-7, -2).toFixed(1)}%`; hd1.style.top = `${rand(14, 34).toFixed(1)}%`; }
  if (hd2) { hd2.style.right = 'auto'; hd2.style.left = `${rand(-6, -3).toFixed(1)}%`; hd2.style.top = `${rand(4, 12).toFixed(1)}%`; }
  document.querySelectorAll('.hero .gel').forEach(g => { g.style.left = `${rand(56, 94).toFixed(1)}%`; g.style.top = innerWidth < 860 ? `${rand(12, 28).toFixed(1)}%` : `${rand(12, 70).toFixed(1)}%`; g.style.setProperty("--s", `${Math.round(rand(16, 34))}px`); });

  if (html.classList.contains('reduced')) return;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const cols = [null, '#FFC83D', '#7ED957', '#FF4F9A', '#3DA5FF', '#FFC83D']; // null = theme accent

  /* ---------- splat shape (same recipe as build/splat.mjs) ---------- */
  function splatSVG(seed) {
    let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const n = 22, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rad = r() < .28 ? 62 + r() * 26 : 40 + r() * 14; pts.push([100 + Math.cos(a) * rad, 100 + Math.sin(a) * rad]); }
    let d = '';
    pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? ` Q${p[0]} ${p[1]} ` : `M${m[0]} ${m[1]} Q${p[0]} ${p[1]} `) + `${m[0]} ${m[1]}`; });
    let drops = '';
    for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, dist = 74 + r() * 24; drops += `<circle cx="${100 + Math.cos(a) * dist}" cy="${100 + Math.sin(a) * dist}" r="${2 + r() * 5}"/>`; }
    return `<svg class="splat" viewBox="-10 -10 220 220" aria-hidden="true"><g fill="currentColor"><path d="${d}Z"/>${drops}</g><ellipse cx="82" cy="80" rx="16" ry="9" fill="#fff" opacity=".25" transform="rotate(-30 82 80)"/></svg>`;
  }

  const layer = document.createElement('div'); layer.className = 'splats'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer);
  let k = 0;
  function splat(x, y, colour) {
    const el = document.createElement('span'); el.className = 'csplat';
    const c = colour || cols[k++ % cols.length];
    el.style.cssText = `left:${x}px;top:${y}px;--sz:${70 + Math.random() * 60}px;--r:${Math.random() * 360}deg;--c:${c || 'var(--accent)'}`;
    el.innerHTML = splatSVG(1 + Math.floor(Math.random() * 9999));
    layer.appendChild(el);
    if (layer.children.length > 24) layer.firstChild.remove();
    setTimeout(() => el.remove(), 5200);
  }
  addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('.hero.has-3d, [data-game], .chat, .drawer, input, textarea, select, iframe, .kit__scroll')) return;
    const g = e.target.closest('.gel');
    if (g) { g.classList.add('pop'); splat(e.pageX, e.pageY, getComputedStyle(g).getPropertyValue('--c').trim()); setTimeout(() => g.classList.remove('pop'), 2600); return; }
    splat(e.pageX, e.pageY);
  }, { passive: true });

  /* ---------- crosshair cursor ---------- */
  if (!fine) return;
  const cur = document.createElement('div'); cur.className = 'cur is-off'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span class="cur__ring"><svg viewBox="0 0 38 38" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="19" cy="19" r="12" stroke-dasharray="14 4.85"/><path d="M19 1v8M19 29v8M1 19h8M29 19h8"/></svg></span><span class="cur__dot"></span>';
  document.body.appendChild(cur); html.classList.add('has-cur');
  let x = -100, y = -100, rx = x, ry = y;
  const ring = cur.querySelector('.cur__ring'), dot = cur.querySelector('.cur__dot');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; cur.classList.remove('is-off');
    dot.style.translate = `${x}px ${y}px`;
    cur.classList.toggle('is-hot', !!e.target.closest('a, button, summary, [role=button], label, .tease__scope'));
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('is-off'));
  addEventListener('pointerdown', () => cur.classList.add('is-down'), { passive: true });
  addEventListener('pointerup', () => cur.classList.remove('is-down'), { passive: true });
  (function loop() { rx += (x - rx) * .22; ry += (y - ry) * .22; ring.parentElement && (ring.style.translate = `${rx}px ${ry}px`); requestAnimationFrame(loop); })();
})();
