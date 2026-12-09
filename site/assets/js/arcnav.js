/* B&T OPS arcade: game switcher. Shows each game's personal best and keeps the current game in view. */
(function () {
  'use strict';
  const nav = document.querySelector('.arcnav'); if (!nav) return;
  const keys = { quickdraw: ['bnt-quickdraw', 'bnt-quickdraw-easy', 'bnt-quickdraw-hard'], clear: ['bnt-clear-best'], splat: ['bnt-splat-best'], glow: ['bnt-glow-best'], ctf: ['bnt-ctf-best'] };
  const get = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
  const paint = () => nav.querySelectorAll('[data-arc-best]').forEach(a => {
    const best = Math.max(0, ...(keys[a.dataset.arcBest] || []).map(get)), i = a.querySelector('small i');
    if (i) i.textContent = best ? ` · Best ${best.toLocaleString('en-ZA')}` : '';
  });
  paint(); addEventListener('storage', paint); addEventListener('pageshow', paint);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
  const box = document.querySelector('[data-game],[data-arcade]');
  if (box) new MutationObserver(paint).observe(box, { attributes: true, attributeFilter: ['class'] });   // refresh after a round ends
  const cur = nav.querySelector('[aria-current]'), list = nav.querySelector('.arcnav__list');
  if (cur && list && list.scrollWidth > list.clientWidth) list.scrollLeft = cur.offsetLeft - (list.clientWidth - cur.offsetWidth) / 2;
})();
