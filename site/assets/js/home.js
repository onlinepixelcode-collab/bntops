/* B&T OPS — home page: activity filters and live specials. */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const App = window.BNTApp || {};

  /* ---------- activity filters ---------- */
  const acts = $('[data-acts]');
  if (acts) acts.addEventListener('click', e => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    const f = b.dataset.filter;
    $$('[data-filter]', acts).forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    $$('.act', acts).forEach(a => {
      const show = f === 'all' || (f === 'kids' ? a.dataset.kids === '1' : (f === 'Indoor' || f === 'Outdoor') ? a.dataset.setting.includes(f.toLowerCase()) || a.dataset.setting.includes(f) : a.dataset.bases.split(' ').includes(f));
      a.classList.toggle('is-out', !show); if (!show) a.open = false; else a.classList.add('in');
    });
  });

  /* ---------- deals page: filters ---------- */
  const dl = $('[data-deals]');
  if (dl) dl.addEventListener('click', e => {
    const b = e.target.closest('[data-dfilter]'); if (!b) return;
    const f = b.dataset.dfilter; let n = 0;
    $$('[data-dfilter]', dl).forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    $$('.deal', dl).forEach(d => { const show = f === 'all' || (f === 'today' ? (d.classList.contains('is-live') || d.dataset.days.split(',').length === 7) : d.dataset.base === f); d.hidden = !show; if (show) { n++; d.classList.add('in'); } });
    $('[data-dl-n]', dl).textContent = n; $('[data-dl-empty]', dl).hidden = n > 0;
  });

  /* ---------- specials: mark the ones running today (SAST) ---------- */
  const t = App.sast ? App.sast() : null;
  if (t) {
    const day = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[t.weekday], now = +t.hour * 60 + +t.minute;
    $$('[data-special]').forEach(s => {
      const days = s.dataset.days.split(',').map(Number); if (days.length === 7) return; // always-on offers are not "today" news
      let live = days.includes(day);
      if (live && s.dataset.from) { const [h, m] = s.dataset.from.split(':').map(Number); live = now >= h * 60 + m; }
      s.classList.toggle('is-live', live); $('[data-active-label]', s).hidden = !live;
    });
    const g = $('[data-dl-grid]'); if (g) $$('.deal.is-live', g).reverse().forEach(d => g.prepend(d));
  }
})();
