/* B&T OPS — book page: a six-step request that opens in WhatsApp. */
(() => {
  const f = document.querySelector('[data-bk]'); if (!f) return;
  const D = window.BNT, $ = (s, r = f) => r.querySelector(s), $$ = (s, r = f) => [...r.querySelectorAll(s)];
  const steps = $$('.bk__step'), prog = $$('[data-bk-prog] li', document), err = $('[data-bk-err]');
  const back = $('[data-bk-back]'), next = $('[data-bk-next]'), send = $('[data-bk-send]');
  let cur = 0;
  const val = n => { const el = f.elements[n]; return el ? (el.value || '') : ''; };
  const date = $('input[name=date]'); date.min = new Date().toISOString().slice(0, 10);

  function filterOps() {
    const b = val('base');
    $$('.bk__card--op').forEach(c => { const ok = !b || c.dataset.bases.split(' ').includes(b); c.hidden = !ok; if (!ok) c.querySelector('input').checked = false; });
  }
  function check(i) {
    if (i === 0 && !val('base')) return 'Pick a venue.';
    if (i === 1 && !val('op')) return 'Pick an activity or package.';
    if (i === 3 && !val('date')) return 'Choose a date.';
    if (i === 4 && val('name').trim().length < 2) return 'Add your name.';
    return '';
  }
  function summary() {
    const b = D.bases.find(x => x.id === val('base')), op = $('input[name=op]:checked');
    const rows = [['Venue', b ? `${b.name} (${b.kind})` : '-'], ['Activity', op ? op.dataset.name : '-'], ['Players', val('squad')], ['Occasion', val('who')],
      ['Date', val('date') ? new Date(val('date') + 'T12:00').toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Flexible'], ['Time', val('time')], ['Name', val('name')]];
    if (val('notes').trim()) rows.push(['Notes', val('notes').trim()]);
    $('[data-bk-sum]').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${String(v).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</dd></div>`).join('');
    return { b, rows };
  }
  function go(i) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => s.hidden = k !== cur);
    prog.forEach((p, k) => { p.classList.toggle('on', k === cur); p.classList.toggle('done', k < cur); });
    back.style.visibility = cur ? 'visible' : 'hidden';
    next.hidden = cur === steps.length - 1; send.hidden = !next.hidden; err.textContent = '';
    if (cur === 1) filterOps();
    if (cur === steps.length - 1) summary();
    const top = f.getBoundingClientRect().top + scrollY - 140; if (scrollY > top) scrollTo({ top, behavior: 'smooth' });
    const first = steps[cur].querySelector('input:checked, input:not([type=hidden]), textarea'); first && first.focus({ preventScroll: true });
  }
  next.addEventListener('click', () => { const m = check(cur); if (m) { err.textContent = m; return; } go(cur + 1); });
  back.addEventListener('click', () => go(cur - 1));
  prog.forEach((p, k) => p.addEventListener('click', () => { if (k < cur) go(k); }));
  // tap a card: select and move on
  f.addEventListener('change', e => { if (e.target.name === 'base' || e.target.name === 'op') setTimeout(() => go(cur + 1), 220); });
  $$('[data-bk-n]').forEach(b => b.addEventListener('click', () => {
    const n = Math.max(1, Math.min(200, (+val('squad') || 1) + +b.dataset.bkN)); f.elements.squad.value = n; $('[data-bk-squad]').textContent = n;
  }));
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); next.hidden ? send.click() : next.click(); } });
  f.addEventListener('submit', e => {
    e.preventDefault();
    const { b, rows } = summary(); if (!b) return go(0);
    const txt = `Hi B&T OPS ${b.name}, I'd like to book.\n` + rows.slice(1).map(([k, v]) => `${k}: ${v}`).join('\n')
      + ((D.wear || []).length ? `\n\nWhat to wear (noted):\n` + D.wear.filter(w => !/^Gear/i.test(w[0])).map(w => `- ${w[0]}`).join('\n') : '');
    window.open(`https://wa.me/${b.whatsapp}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  });
  // prefill from ?op=… (links from activity and deal buttons)
  const op = new URLSearchParams(location.search).get('op');
  if (op) {
    const g = D.games.find(x => x.id === op), p = D.packages.find(x => x.id === op), s = D.specials.find(x => x.id === op);
    const baseId = p ? p.base : g ? g.bases[0] : s ? s.base : null;
    if (baseId) { f.elements.base.value = baseId; filterOps(); const r = $(`input[name=op][value="${op}"]`); if (r) { r.checked = true; go(2); return; } go(1); return; }
  }
  go(0);
})();
