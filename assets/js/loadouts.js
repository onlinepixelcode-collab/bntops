/* B&T OPS — Loadouts page: venue filter and jump bar. */
(() => {
  const root = document.querySelector('[data-lo]'); if (!root) return;
  const btns = [...root.querySelectorAll('[data-lo-v]')];
  btns.forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.loV;
    btns.forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    root.querySelectorAll('[data-lo-b]').forEach(el => { el.hidden = v !== 'all' && !el.dataset.loB.split(' ').includes(v); });
  }));
  root.querySelectorAll('.lo__jump a').forEach(a => a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href')); if (!t) return; e.preventDefault();
    const y = t.getBoundingClientRect().top + scrollY - 150;
    window.BNTApp && BNTApp.lenis ? BNTApp.lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' });
  }));
})();

/* ---------- loadouts: squad calculator ---------- */
(() => {
  const box = document.querySelector('[data-calc]'); if (!box) return;
  const opts = JSON.parse(box.dataset.calc), q = s => box.querySelector(s);
  const sel = q('[data-calc-op]'); let players = 6, rounds = 2;
  const R = n => 'R' + Math.round(n).toLocaleString('en-ZA');
  const run = () => {
    const o = opts.find(x => x.id === sel.value); const notes = [];
    const perUnit = !o.perPerson || o.grp === 'Packages' ? false : true;
    const showR = o.grp === 'Activities' && !o.perPerson;
    q('[data-calc-rwrap]').hidden = !showR;
    q('[data-calc-rlabel]').textContent = `${o.per.replace(/^\d+\s*/, '').replace(/^./, c => c.toUpperCase())} each`;
    let total, pay = players;
    if (o.grp === 'Packages') {
      const m = /(\d+)[^\d]+pay for (\d+)/i.exec(o.perk);
      if (m && players >= +m[1]) { const k = Math.floor(players / +m[1]); pay = players - k * (+m[1] - +m[2]); notes.push(`${o.perk}: you pay for ${pay} of ${players}.`); }
      total = pay * o.unit;
      if (o.was) notes.push(`Launch price: you save ${R((o.was - o.unit) * players)} on the usual ${R(o.was)} each.`);
      if (/group pic/i.test(o.perk) && players >= 10) notes.push('Free printed group picture for 10+ players.');
      if (/confirm/i.test(o.per)) notes.push('Price basis (per person or per group) is being confirmed with the venue.');
    } else if (o.perPerson) {
      total = players * o.unit;
    } else {
      let paid = rounds;
      if (o.free) { const f = Math.floor(rounds / (o.free + 1)); paid = rounds - f; if (f) notes.push(`Buy ${o.free}, get 1 free: ${f} free per player.`); else if (rounds === o.free) notes.push(`Add one more: the next one is free (buy ${o.free}, get 1 free).`); }
      total = players * paid * o.unit;
      notes.push(`${R(o.unit)} per ${o.per}.`);
    }
    q('[data-calc-players]').textContent = players; q('[data-calc-rounds]').textContent = rounds;
    q('[data-calc-total]').textContent = R(total);
    q('[data-calc-pp]').textContent = `${R(total / players)} per player · ${players} player${players > 1 ? 's' : ''}`;
    q('[data-calc-notes]').innerHTML = notes.map(n => `<li>${n.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</li>`).join('');
    q('[data-calc-book]').dataset.deployOp = o.id;
  };
  sel.addEventListener('change', run);
  box.querySelectorAll('[data-calc-n]').forEach(b => b.addEventListener('click', () => { players = Math.max(1, Math.min(100, players + +b.dataset.calcN)); run(); }));
  box.querySelectorAll('[data-calc-r]').forEach(b => b.addEventListener('click', () => { rounds = Math.max(1, Math.min(20, rounds + +b.dataset.calcR)); run(); }));
  run();
})();
