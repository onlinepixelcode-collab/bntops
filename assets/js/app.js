/* B&T OPS — global behaviour. Pixel Code. */
(function () {
  'use strict';
  const D = window.BNT || {};
  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const store = {
    get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
  };
  const reduced = html.classList.contains('reduced');
  const App = window.BNTApp = { store, sound() { } };

  /* ---------- venue + SAST helpers (used by chat and specials) ---------- */
  const baseById = id => (D.bases || []).find(b => b.id === id);
  App.base = () => baseById(store.get('bnt-base', 'boksburg')) || (D.bases || [])[0];
  App.sast = () => { const o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).forEach(x => o[x.type] = x.value); return o; };

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: .11, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  App.lenis = lenis;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]'); if (!a) return;
    const url = new URL(a.href, location.href); if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
    const t = document.getElementById(url.hash.slice(1)); if (!t) return;
    e.preventDefault(); if (document.body.classList.contains('menu-open')) openMenu(false);
    lenis ? lenis.scrollTo(t, { offset: -70 }) : t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', url.hash);
  });

  /* ---------- light / dark theme ---------- */
  const themeBtn = $('[data-theme-toggle]');
  const syncTheme = () => {
    const light = html.dataset.theme === 'light';
    $('meta[name=theme-color]').content = light ? '#F5F2EC' : '#0F100E';
    if (themeBtn) { themeBtn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); themeBtn.setAttribute('aria-pressed', light); }
  };
  /* the new theme bursts out of the toggle as a big paint splat */
  const splatPath = () => {
    const n = 26, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = Math.random() < .3 ? 70 + Math.random() * 22 : 52 + Math.random() * 12; pts.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
    let d = ''; pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ` : `M${m[0].toFixed(1)} ${m[1].toFixed(1)} Q${p[0].toFixed(1)} ${p[1].toFixed(1)} `) + `${m[0].toFixed(1)} ${m[1].toFixed(1)}`; });
    let drops = ''; for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, r = 84 + Math.random() * 14; drops += `<circle cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(100 + Math.sin(a) * r).toFixed(1)}" r="${(2 + Math.random() * 4.5).toFixed(1)}"/>`; }
    return `<path d="${d}Z"/>${drops}`;
  };
  const flipTheme = () => { html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light'; store.set('bnt-mode', html.dataset.theme); syncTheme(); };
  /* theme change: a quick, smooth circle wipe out of the toggle (about 0.45s) */
  themeBtn && themeBtn.addEventListener('click', () => {
    if (html.classList.contains('reduced') || !document.startViewTransition) {
      html.classList.add('theme-fade'); flipTheme(); setTimeout(() => html.classList.remove('theme-fade'), 320); return;
    }
    const r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    html.classList.add('ts-quick');
    const vt = document.startViewTransition(flipTheme);
    vt.ready.then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 450, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }));
    vt.finished.finally(() => html.classList.remove('ts-quick'));
  });
  syncTheme();

  /* ---------- header: solid after hero, hides on scroll down ---------- */
  const hdr = $('[data-hdr]'); let lastY = 0;
  function onScroll() {
    const y = scrollY, hero = $('[data-hero]'), edge = hero ? hero.offsetHeight - 90 : 10;
    hdr.classList.toggle('is-solid', y > Math.min(edge, 60));
    // header stays on screen (sticky); it only turns solid once you leave the hero
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- mobile menu ---------- */
  const menu = $('[data-menu]'), mBtn = $('[data-menu-open]');
  function openMenu(o) {
    if (o) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); document.body.classList.add('menu-open'); lenis && lenis.stop(); }
    else { menu.classList.remove('is-open'); document.body.classList.remove('menu-open'); lenis && lenis.start(); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 350); }
    mBtn.setAttribute('aria-expanded', o); mBtn.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  }
  mBtn && mBtn.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu && !menu.hidden) { openMenu(false); mBtn.focus(); } });
  menu && menu.addEventListener('click', e => { if (e.target.closest('[data-deploy], [data-chat-open]')) openMenu(false); });

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.reveal').forEach((el, i) => { if (io) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); } else el.classList.add('in'); });
  // safety net: anything already on screen after load is shown even if the observer stalls
  addEventListener('load', () => setTimeout(() => $$('.reveal:not(.in)').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 1200));

  /* ---------- hero image: slow parallax ---------- */
  const himg = $('[data-hero-img]');
  if (himg && !reduced) addEventListener('scroll', () => { const y = scrollY; if (y < innerHeight * 1.2) himg.style.translate = `0 ${y * -0.12}px`; }, { passive: true });

  /* ---------- booking drawer (request → WhatsApp) ---------- */
  const drawer = $('[data-drawer]'), form = $('[data-deploy-form]'); let lastFocus = null;
  function fillOps(baseId, pick) {
    const sel = $('[data-deploy-ops]', form);
    const gs = D.games.filter(g => g.bases.includes(baseId)), ps = D.packages.filter(p => p.base === baseId);
    sel.innerHTML = `<optgroup label="Packages">${ps.map(p => `<option value="${p.id}">${p.name} (${p.price})</option>`).join('')}</optgroup><optgroup label="Activities">${gs.map(g => `<option value="${g.id}">${g.name} (${g.from ? 'from R' + g.from : 'price on request'})</option>`).join('')}</optgroup>`;
    if (pick && sel.querySelector(`option[value="${pick}"]`)) sel.value = pick;
  }
  App.openDeploy = function (op) {
    lastFocus = document.activeElement;
    let baseId = App.base().id;
    if (op) { const g = D.games.find(x => x.id === op), p = D.packages.find(x => x.id === op); if (g && !g.bases.includes(baseId)) baseId = g.bases[0]; if (p) baseId = p.base; }
    $$('input[name=base]', form).forEach(r => r.checked = r.value === baseId);
    fillOps(baseId, op);
    $('input[name=date]', form).min = new Date().toISOString().slice(0, 10);
    drawer.hidden = false; lenis && lenis.stop(); setTimeout(() => $('input[name=base]:checked', form).focus(), 50);
  };
  function closeDeploy() { drawer.hidden = true; lenis && lenis.start(); lastFocus && lastFocus.focus && lastFocus.focus(); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-deploy]'); if (b) { e.preventDefault(); const root = ($('.hdr__logo') && $('.hdr__logo').getAttribute('href')) || './'; location.href = root + 'book/' + (b.dataset.deployOp ? '?op=' + encodeURIComponent(b.dataset.deployOp) : ''); } });
  $$('[data-drawer-close]').forEach(b => b.addEventListener('click', closeDeploy));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer && !drawer.hidden) closeDeploy(); });
  form && form.addEventListener('change', e => { if (e.target.name === 'base') { store.set('bnt-base', e.target.value); fillOps(e.target.value); } });
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form), b = baseById(fd.get('base')), opEl = $('[data-deploy-ops]', form);
    const opName = opEl.options[opEl.selectedIndex] ? opEl.options[opEl.selectedIndex].text : '';
    const txt = `Hi B&T OPS ${b.name}, I'd like to book.\nActivity: ${opName}\nGroup size: ${fd.get('squad')}\nDate: ${fd.get('date') || 'flexible'}\nName: ${fd.get('name') || '-'}`;
    window.open(`https://wa.me/${b.whatsapp}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  });

  /* ---------- about: who we host (hover or tap a word) ---------- */
  const crowd = $('[data-crowd]');
  if (crowd) {
    const pick = i => { $$('[data-crowd-i]', crowd).forEach(b => b.classList.toggle('on', b.dataset.crowdI === i)); $$('[data-crowd-t]', crowd).forEach(t => t.classList.toggle('on', t.dataset.crowdT === i)); };
    $$('[data-crowd-i]', crowd).forEach(b => { ['click', 'mouseenter', 'focus'].forEach(ev => b.addEventListener(ev, () => pick(b.dataset.crowdI))); });
  }

  /* ---------- footer: today's weekly special (SAST) ---------- */
  const week = $('[data-week]');
  if (week) {
    const dn = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[App.sast().weekday];
    const td = $(`[data-day="${dn}"]`, week), st = $('[data-week-status]', week);
    if (td) { td.classList.add('today'); const on = !td.classList.contains('off'); st.classList.toggle('on', on); $('em', st).textContent = on ? `On today: ${$('b', td).textContent}` : 'No weekly special today'; }
  }

  /* ---------- footer radar: SAST clock + hover a base to lock on ---------- */
  const clock = $('[data-sast-clock]');
  if (clock) { const tick = () => { const t = App.sast(); clock.textContent = `${t.hour}:${t.minute} SAST`; }; tick(); setInterval(tick, 15000); }
  const radar = $('[data-radar]'), focus = radar && $('[data-radar-focus] b', radar);
  const lock = id => {
    if (!radar) return;
    $$('[data-blip]', radar).forEach(b => b.classList.toggle('is-lock', b.dataset.blip === id));
    const b = baseById(id); focus.textContent = b ? `${b.name} · ${b.kind} · ${b.phone}` : 'Hover a base';
  };
  $$('[data-blip], [data-blip-link]').forEach(el => {
    const id = el.dataset.blip || el.dataset.blipLink;
    el.addEventListener('pointerenter', () => lock(id)); el.addEventListener('focus', () => lock(id));
    el.addEventListener('pointerleave', () => lock(null)); el.addEventListener('blur', () => lock(null));
  });
  $$('[data-top]').forEach(b => b.addEventListener('click', () => lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })));

  /* ---------- mobile bar: WhatsApp the venue the visitor last chose; mark Home ---------- */
  const mwa = $('[data-mb-wa]');
  if (mwa && App.base()) mwa.href = `https://wa.me/${App.base().whatsapp}?text=${encodeURIComponent(`Hi B&T OPS ${App.base().name}, `)}`;
  const mh = $('[data-mb=home]'); if (mh && $('[data-hero]')) mh.setAttribute('aria-current', 'page');
  document.querySelectorAll('.hdr__nav a, .menu__nav a, .hdr__game').forEach(a => { const lp = new URL(a.href).pathname, cur = location.pathname.replace(/index\.html$/, ''); if (lp === cur || (lp.split('/').length > 3 && cur.startsWith(lp))) a.setAttribute('aria-current', 'page'); });

  /* ---------- cookie notice (POPIA) ---------- */
  const ck = $('[data-cookie]');
  if (ck && !store.get('bnt-cookie')) setTimeout(() => ck.hidden = false, 2500);
  $$('[data-cookie-btn]').forEach(b => b.addEventListener('click', () => { store.set('bnt-cookie', b.dataset.cookieBtn); ck.hidden = true; }));
})();

/* ---------- home: "How fast are you?" reaction pad ---------- */
(() => {
  const box = document.querySelector('[data-rx]'); if (!box) return;
  const pad = box.querySelector('[data-rx-pad]'), q = k => box.querySelector(`[data-rx-${k}]`);
  const KEY = 'bnt-rx-best';
  let best = 0; try { best = +localStorage.getItem(KEY) || 0; } catch (e) {}
  const rank = ms => ms < 220 ? 'Sniper' : ms < 280 ? 'Operator' : ms < 350 ? 'Rifleman' : ms < 450 ? 'Cadet' : 'Recruit';
  const show = () => { if (best) { q('best').textContent = best + ' ms'; q('rank').textContent = rank(best); } };
  show();
  let state = 'idle', timer = 0, t0 = 0;
  const set = (st, big, sub) => { state = st; box.dataset.state = st; q('big').textContent = big; q('sub').textContent = sub; };
  const hit = e => {
    if (e.type === 'keydown') { if (e.key !== ' ' && e.key !== 'Enter') return; if (e.repeat) return; }
    e.preventDefault();
    if (state === 'idle' || state === 'done' || state === 'early') {
      set('wait', 'Wait…', 'Hit it the moment it turns orange.');
      timer = setTimeout(() => { set('go', 'Fire!', ''); t0 = performance.now(); }, 1200 + Math.random() * 2600);
    } else if (state === 'wait') {
      clearTimeout(timer); set('early', 'Too soon!', 'Tap to try again.');
    } else if (state === 'go') {
      const ms = Math.round(performance.now() - t0);
      q('last').textContent = ms + ' ms';
      if (!best || ms < best) { best = ms; try { localStorage.setItem(KEY, ms); } catch (e) {} }
      show(); set('done', ms + ' ms', `${rank(ms)}. Tap to go again.`);
    }
  };
  pad.addEventListener('pointerdown', hit);
  pad.addEventListener('keydown', hit);
  pad.addEventListener('click', e => e.preventDefault());
})();
/* home hero: if the 3D scene hasn't started after 4s, fall back to the photo */
(() => { const h = document.querySelector('.hero[data-hero3d-wait]'); if (h) setTimeout(() => { if (!h.classList.contains('has-3d')) h.classList.add('no-3d'); }, 4000); })();

/* ---------- venues: live "Open now" badge (only when the venue's hours are on file) ---------- */
(() => {
  const D = window.BNT; if (!D) return;
  const badges = document.querySelectorAll('[data-open]'); if (!badges.length) return;
  const keys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const now = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: keys.indexOf(p.weekday.toLowerCase().slice(0, 3)), m: +p.hour * 60 + +p.minute }; };
  const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const paint = () => {
    const t = now();
    badges.forEach(el => {
      const b = D.bases.find(x => x.id === el.dataset.open); if (!b || !b.hours) { el.hidden = true; return; }
      const today = b.hours[keys[t.d]], open = today && t.m >= mins(today[0]) && t.m < mins(today[1]);
      el.hidden = false; el.classList.toggle('is-open', !!open);
      el.textContent = open ? `Open now · until ${today[1]}` : today && t.m < mins(today[0]) ? `Opens ${today[0]}` : 'Closed now';
    });
  };
  paint(); setInterval(paint, 60000);
})();
