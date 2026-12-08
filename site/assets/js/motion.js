/* B&T OPS — scroll motion: split-word headings, label rules, image wipes, count-ups,
   parallax, staggered cards, scroll progress and magnetic buttons. Pixel Code.
   Everything here is skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  const html = document.documentElement;

  /* ---------- loader: reticle locks on while the page loads, then a shot, a splat and a wipe ---------- */
  const loader = document.querySelector('[data-loader]');
  if (loader && getComputedStyle(loader).display !== 'none') {
    const pct = loader.querySelector('[data-loader-pct]'), msg = loader.querySelector('[data-loader-msg]'), t0 = performance.now();
    const msgs = [[0, 'Locking on'], [35, 'Loading the hopper'], [70, 'Safety brief'], [96, 'Fire']];
    let loaded = document.readyState === 'complete', shown = 0;
    addEventListener('load', () => loaded = true);
    loader.style.setProperty('--lp', 0);
    (function step(t) {
      const el = t - t0, cap = loaded ? 100 : Math.min(92, el / 22);
      shown += (cap - shown) * (loaded && el > 900 ? .14 : .08);
      const v = Math.min(100, Math.round(shown));
      pct.textContent = String(v).padStart(2, '0'); loader.style.setProperty('--lp', (v / 100).toFixed(3));
      msg.textContent = msgs.filter(m => v >= m[0]).pop()[1];
      if ((loaded && v >= 100 && el > 1100) || el > 4200) {
        pct.textContent = '100'; loader.classList.add('hit');
        setTimeout(() => loader.classList.add('done'), 950);
        setTimeout(() => loader.remove(), 1800);
      } else requestAnimationFrame(step);
    })(t0);
  } else if (loader) loader.remove();

  if (html.classList.contains('reduced')) return;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* ---------- split headings into masked words ---------- */
  function split(el) {
    if (el.dataset.split) return; el.dataset.split = '1';
    let i = 0;
    const wrap = node => {
      const s = document.createElement('span'); s.className = 'w';
      const inner = document.createElement('span'); inner.className = 'w__i'; inner.style.setProperty('--i', i++);
      inner.appendChild(node); s.appendChild(inner); return s;
    };
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(' ') : wrap(document.createTextNode(part)));
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') n.replaceWith(wrap(n.cloneNode(true)));
    });
    el.classList.add('split');
  }
  $$('.sec .display:not(legend), .sec-head .display').forEach(split);
  const h1 = document.querySelector('.hero h1, .phero h1');
  if (h1) { split(h1); requestAnimationFrame(() => setTimeout(() => h1.classList.add('in'), 150)); }

  /* ---------- section labels draw an accent rule ---------- */
  $$('.sec-head > .label, .kit__head > .label, .pb__copy > .label, .play__head > .label, .groups__in .label').forEach(l => l.classList.add('ln'));

  /* ---------- typed text: labels type out when they appear; [data-type] paragraphs type as you scroll ---------- */
  function typeLabel(l) {
    const full = l.textContent; if (!full.trim()) return;
    l.setAttribute('aria-label', full); l.textContent = '';
    const out = document.createElement('span'), caret = document.createElement('i'); caret.className = 'lt-caret';
    l.append(out, caret); let i = 0;
    const id = setInterval(() => { out.textContent = full.slice(0, ++i); if (i >= full.length) { clearInterval(id); setTimeout(() => caret.remove(), 900); } }, 34);
  }
  const typers = $$('[data-type]').map(el => {
    const words = el.textContent.trim().split(/\s+/); el.setAttribute('aria-label', el.textContent.trim()); el.textContent = '';
    const chars = [];
    words.forEach((w, wi) => {
      const ws = document.createElement('span'); ws.className = 'tw'; ws.setAttribute('aria-hidden', 'true');
      [...w].forEach(c => { const cs = document.createElement('span'); cs.className = 'tc'; cs.textContent = c; ws.appendChild(cs); chars.push(cs); });
      el.appendChild(ws); if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return { el, chars, last: -1 };
  });

  /* ---------- image wipes ---------- */
  $$('.pb__media > img, .pb__inset, .notfound img').forEach(el => el.classList.add('rv-clip'));

  /* ---------- leads fade up softly ---------- */
  $$('.sec-head .lead, .kit__head .lead, .pb__copy .lead, .groups__in .lead').forEach(el => el.classList.add('rv-soft'));

  /* ---------- count-ups ---------- */
  $$('.facts dd').forEach(dd => {
    const m = dd.textContent.trim().match(/^(\D*)(\d+)(.*)$/);
    if (m) { dd.dataset.count = m[2]; dd.dataset.pre = m[1]; dd.dataset.post = m[3]; dd.classList.add('count'); }
  });
  function count(dd) {
    const to = +dd.dataset.count, t0 = performance.now(), dur = 1400;
    (function f(t) {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      dd.textContent = dd.dataset.pre + Math.round(to * e) + dd.dataset.post;
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ---------- stagger siblings (replaces the global 4-step delay) ---------- */
  $$('.reveal').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    el.style.transitionDelay = (sibs.indexOf(el) % 6) * 90 + 'ms';
  });

  /* ---------- observer for everything above ---------- */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    const t = en.target; t.classList.add('in'); io.unobserve(t);
    if (t.classList.contains('ln')) typeLabel(t);
    if (t.classList.contains('facts')) $$('.count', t).forEach(count);
    if (t.classList.contains('intro2')) $$('[data-count]', t).forEach((el, k) => { const n = +el.dataset.count, t0 = performance.now() + k * 120, d = 1300;
      const tick = now => { const p = Math.min(1, Math.max(0, (now - t0) / d)); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); }; el.textContent = '0'; requestAnimationFrame(tick); });
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.split:not(.hero h1), .ln, .rv-clip, .rv-soft, .facts, .deco, .intro2, .pb, .numline__p').forEach(el => io.observe(el));

  /* ---------- parallax + scroll progress ---------- */
  const par = [
    ['.pb__media > img', -.06], ['.pb__inset', -.16], ['.groups__bg img', .14],
    ['.intro__text', -.04], ['.play__head .display', .05],
  ].flatMap(([s, k]) => $$(s).map(el => ({ el, k })));
  const bar = document.createElement('div'); bar.className = 'scrollbar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  // Kit drawing: draws in with the scroll; on phones the scroller pans along with the drawing
  const kit = document.querySelector('[data-kit]'), kitScroll = kit && kit.querySelector('.kit__scroll');
  let kitTouched = false, kitP = 0, kitT = 0;
  if (kit) { kit.style.setProperty('--p', 0); kitScroll.addEventListener('pointerdown', () => kitTouched = true, { passive: true }); kitScroll.addEventListener('touchstart', () => kitTouched = true, { passive: true }); }
  let ticking = false;
  function frame() {
    ticking = false;
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    if (kit) {
      const r = kit.getBoundingClientRect(); kitT = Math.min(1, Math.max(0, (vh * .92 - r.top) / (vh * .8)));
      kitLoop();
    }
    typeFrame(vh); tlFrame(vh);
    par.forEach(({ el, k }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      el.style.translate = `0 ${((r.top + r.height / 2) - vh / 2) * k}px`;
    });
  }
  let kitRun = false;
  function kitLoop() {
    if (kitRun || !kit) return; kitRun = true;
    (function f() {
      kitP += (kitT - kitP) * .09;
      if (Math.abs(kitT - kitP) < .0015) kitP = kitT;
      kit.style.setProperty('--p', kitP.toFixed(4));
      if (!kitTouched && kitScroll.scrollWidth > kitScroll.clientWidth) kitScroll.scrollLeft = kitP * (kitScroll.scrollWidth - kitScroll.clientWidth);
      if (kitP !== kitT) requestAnimationFrame(f); else kitRun = false;
    })();
  }
  const tl = document.querySelector('[data-tl]'), tlItems = tl ? $$('.tl__item', tl) : [];
  function tlFrame(vh) {
    if (!tl) return;
    const r = tl.getBoundingClientRect(), line = vh * .62, p = Math.min(1, Math.max(0, (line - r.top) / r.height));
    tl.style.setProperty('--tl', p.toFixed(4));
    tlItems.forEach(li => { const n = li.querySelector('.tl__node').getBoundingClientRect(); li.classList.toggle('lit', n.top + n.height / 2 < line); });
  }
  function typeFrame(vh) {
    typers.forEach(t => {
      const r = t.el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (vh * .88 - r.top) / (vh * .55 + r.height * .5)));
      const n = Math.round(p * t.chars.length);
      if (n === t.last) return; t.last = n;
      t.chars.forEach((c, i) => { c.classList.toggle('on', i < n); c.classList.toggle('cur', i === n - 1 && n < t.chars.length); });
    });
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', frame); frame();

  /* ---------- tilt + light on cards (mouse only) ---------- */
  if (fine) $$('.special, .pack, .venue, .realthing__card, .hero__base').forEach(c => {
    c.classList.add('tilt');
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('is-tilting');
      c.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('is-tilting'); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- activities: a photo / poster follows the cursor over the list ---------- */
  const alist = document.querySelector('[data-actlist]'), prev = document.querySelector('[data-actprev]');
  if (fine && alist && prev) {
    const box = prev.firstElementChild, cols = ['var(--accent)', '#FFC83D', '#7ED957', '#FF4F9A', '#3DA5FF', '#FFC83D'];
    let px = 0, py = 0, tx = 0, ty = 0, cur = null, raf = 0;
    const move = () => { px += (tx - px) * .16; py += (ty - py) * .16; prev.style.translate = `${px}px ${py}px`; raf = Math.abs(tx - px) + Math.abs(ty - py) > .5 ? requestAnimationFrame(move) : 0; };
    alist.addEventListener('pointermove', e => {
      const r = alist.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(move);
      const act = e.target.closest('.act'); const sum = e.target.closest('summary');
      if (!sum || !act) { prev.classList.remove('on'); cur = null; return; }
      if (act !== cur) {
        cur = act; const d = act.dataset;
        box.style.setProperty('--pc', cols[+d.c]);
        box.innerHTML = d.img ? `<img src="${d.img}" alt=""><span class="actprev__cap">${d.op} · ${d.name}</span>` : `<div class="actprev__poster"><span class="actprev__op">${d.op}</span><b>${d.name}</b><small>${d.long}</small></div>`;
        prev.classList.remove('on'); void prev.offsetWidth; prev.classList.add('on');
      }
    });
    alist.addEventListener('pointerleave', () => { prev.classList.remove('on'); cur = null; });
  }

  /* ---------- deals: pinned, the track slides left as you scroll down (all screens) ---------- */
  const hs = document.querySelector('[data-hs]');
  if (hs) {
    const track = hs.querySelector('[data-hs-track]'), view = hs.querySelector('[data-hs-view]'), cards = [...track.children];
    const nEl = hs.querySelector('[data-hs-n]'), bar = hs.querySelector('[data-hs-bar]');
    const wide = matchMedia('all'); // pinned + scroll-driven on every screen size
    let dist = 0, hx = 0, ht = 0, hrun = false;
    const size = () => {
      if (wide.matches) { dist = Math.max(0, track.scrollWidth - view.clientWidth); hs.style.height = `${innerHeight + dist}px`; }
      else { dist = 0; hs.style.height = ''; track.style.transform = ''; }
    };
    const setUI = i => { nEl.textContent = String(i + 1).padStart(2, '0'); bar.style.transform = `scaleX(${(i + 1) / cards.length})`; };
    const run = () => { if (hrun) return; hrun = true; (function f() { hx += (ht - hx) * .1; if (Math.abs(ht - hx) < .3) hx = ht; track.style.transform = `translate3d(${-hx}px,0,0)`; if (hx !== ht) requestAnimationFrame(f); else hrun = false; })(); };
    const onScroll = () => {
      if (!wide.matches) return;
      const r = hs.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, hs.offsetHeight - innerHeight)));
      ht = p * dist; run(); setUI(Math.min(cards.length - 1, Math.round(p * (cards.length - 1))));
    };
    // mobile: native swipe with snap, one card at a time
    view.addEventListener('scroll', () => { if (wide.matches) return; const w = cards[0].offsetWidth + 14; setUI(Math.min(cards.length - 1, Math.round(view.scrollLeft / w))); }, { passive: true });
    const go = dir => {
      if (wide.matches) { const r = hs.getBoundingClientRect(), step = (hs.offsetHeight - innerHeight) / (cards.length - 1), y = scrollY + r.top + Math.max(0, Math.min(hs.offsetHeight - innerHeight, -r.top + dir * step));
        window.BNTApp && BNTApp.lenis ? BNTApp.lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' }); }
      else view.scrollBy({ left: dir * (cards[0].offsetWidth + 14), behavior: 'smooth' });
    };
    hs.querySelector('[data-hs-prev]').addEventListener('click', () => go(-1));
    hs.querySelector('[data-hs-next]').addEventListener('click', () => go(1));
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { size(); onScroll(); });
    wide.addEventListener('change', () => { size(); onScroll(); });
    addEventListener('load', () => { size(); onScroll(); }); size(); onScroll(); setUI(0);
    // mobile: slides itself one card at a time while in view; a touch pauses it for a while
    let auto = 0, held = 0, seen = false;
    const tick = () => {
      if (wide.matches || !seen || Date.now() < held) return;
      const w = cards[0].offsetWidth + 14, i = Math.round(view.scrollLeft / w), next = i >= cards.length - 1 ? 0 : i + 1;
      view.scrollTo({ left: next * w, behavior: 'smooth' });
    };
    ['touchstart', 'pointerdown', 'wheel'].forEach(ev => view.addEventListener(ev, () => held = Date.now() + 7000, { passive: true }));
    new IntersectionObserver(es => { seen = es[0].isIntersecting; }, { threshold: .5 }).observe(view);
    auto = setInterval(tick, 3200);
  }

  /* ---------- footer slider: speeds up and turns round with your scroll ---------- */
  const mq = document.querySelector('[data-ftr-mq]');
  if (mq) {
    let x = 0, v = 0, dirn = 1, lastY = scrollY, w = 0, on = false;
    const measure = () => { w = mq.firstElementChild.offsetWidth; };
    addEventListener('scroll', () => { const d = scrollY - lastY; lastY = scrollY; if (d) dirn = d > 0 ? 1 : -1; v = Math.min(30, v + Math.abs(d) * .25); }, { passive: true });
    new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) { measure(); requestAnimationFrame(f); } }).observe(mq);
    addEventListener('resize', measure);
    function f() {
      if (!on) return;
      v *= .92; x -= (1.1 + v) * dirn;
      if (w) { if (x <= -w) x += w; if (x > 0) x -= w; }
      mq.style.transform = `translate3d(${x}px,0,0) skewX(${(-v * .5 * dirn).toFixed(2)}deg)`;
      requestAnimationFrame(f);
    }
  }

  /* ---------- kit: pick a part to light it up ---------- */
  const kfig = document.querySelector('[data-kit]');
  if (kfig) {
    const info = kfig.querySelector('[data-kit-info]'), btns = [...kfig.querySelectorAll('button[data-part]')];
    const def = info.innerHTML;
    let sel = 0, tour = 0, touched = false;
    const pick = (k, user) => {
      if (user) { touched = true; clearInterval(tour); }
      sel = sel === k && user ? 0 : k;
      if (sel) kfig.dataset.sel = sel; else delete kfig.dataset.sel;
      btns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.part === sel)));
      const b = btns.find(b => +b.dataset.part === sel);
      info.innerHTML = b ? `<b>${String(sel).padStart(2, '0')} · ${b.textContent.replace(/^\d+/, '')}</b><span>${b.dataset.desc}</span>` : def;
      info.classList.remove('flash'); void info.offsetWidth; info.classList.add('flash');
    };
    btns.forEach(b => {
      b.addEventListener('click', () => pick(+b.dataset.part, true));
      b.addEventListener('mouseenter', () => { if (touched) kfig.dataset.hov = b.dataset.part; });
      b.addEventListener('mouseleave', () => delete kfig.dataset.hov);
    });
    kfig.querySelector('svg').addEventListener('click', e => { const t = e.target.closest('[data-part]'); if (t) pick(+t.dataset.part, true); });
    // hover follows the mouse only: no highlight flicker while the page scrolls under a still cursor
    let lastHov = '';
    kfig.querySelector('svg').addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target.closest('[data-part]'), k = t ? t.dataset.part : '';
      if (k === lastHov) return; lastHov = k;
      if (k) kfig.dataset.hov = k; else delete kfig.dataset.hov;
    }, { passive: true });
    addEventListener('scroll', () => { if (lastHov) { lastHov = ''; delete kfig.dataset.hov; } }, { passive: true });
    kfig.querySelector('svg').addEventListener('pointerleave', () => delete kfig.dataset.hov);
    // once the drawing is done, walk through the parts by itself until the visitor takes over
    new IntersectionObserver(es => {
      if (touched) return;
      if (es[0].isIntersecting) { clearInterval(tour); setTimeout(() => { if (touched) return; let i = 0; tour = setInterval(() => { if (+getComputedStyle(kfig).getPropertyValue('--p') < .95) return; i = i % 9 + 1; pick(i); }, 2400); }, 1200); }
      else { clearInterval(tour); pick(0); }
    }, { threshold: .45 }).observe(kfig);
  }

  /* ---------- magnetic accent buttons (mouse only) ---------- */
  if (fine) $$('.btn--accent').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
})();
