// node build/build.mjs  → writes site/
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, bases, games, packages, specials, extras, faqs, wear, reviews } from './data.mjs';
import { page, esc, icon, waLink } from './layout.mjs';
import { marker, kitLegend } from './kit.mjs';
import { splat } from './splat.mjs';

// paint splats scattered through the page, and caution-tape bands
const deco = (seed, cls) => `<span class="deco ${cls}" aria-hidden="true">${splat(seed)}</span>`;
const gelCols = ['o', 'b', 'g', 'p', 'y', 'v'];
const gel = (seed, count = 6) => { count = Math.min(count, 4); let r = seed * 7919; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  return `<div class="gels" aria-hidden="true">${Array.from({ length: count }, (_, i) => `<i class="gel gel--${gelCols[(seed + i) % gelCols.length]}" style="left:${(rnd() * 96).toFixed(1)}%;top:${(rnd() * 90).toFixed(1)}%;--s:${(18 + rnd() * 46).toFixed(0)}px;--d:${(6 + rnd() * 8).toFixed(1)}s;--dl:${(-rnd() * 8).toFixed(1)}s"></i>`).join('')}</div>`; };
const tape = (words, cls = '') => { const run = words.map(w => `<span>${w}</span><i></i>`).join('').repeat(4); return `<div class="tape ${cls}" aria-hidden="true"><div class="tape__track"><div>${run}</div><div>${run}</div></div></div>`; };

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'site');
const write = (p, s) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); console.log('  ' + p); };
const fromPrice = x => x.from ? `From R${x.from}` : 'On request';
const baseNames = ids => ids.map(id => bases.find(b => b.id === id).name).join(' & ');
const pad = n => String(n).padStart(2, '0');

// ---------------- SECTIONS (shared by every page) ----------------
function sections(root) {
  const minPrice = Math.min(...games.filter(g => g.from).map(g => g.from));

  const hero = `<section class="hero has-deco" data-hero data-hero3d-wait>${gel(2, 3)}${deco(47, 'deco--hero deco--h1')}${deco(29, 'deco--hero deco--h2 deco--pnk')}
  <div class="hero__media"><img src="${root}assets/img/ops-smoke.jpg" alt="A player in a tactical helmet and skull mask, lit red, with smoke drifting out of the dark" width="736" height="1308" fetchpriority="high" data-hero-img></div>
  <div class="hero__shade" aria-hidden="true"></div>
  <div class="hero__content wrap">
    <p class="label hero__eyebrow">Airsoft · Paintball · Gel blasters</p>
    <h1 class="display display--xl">Choose<br>your ops.</h1>
    <p class="hero__lead">An indoor arena at Clearwater Mall and an outdoor field in Boksburg. No experience needed: the team kits you out and takes you through the rules and safety before every game.</p>
    <div class="actions"><button class="btn btn--accent" data-deploy>Book a session</button><a class="btn btn--line btn--light" href="#activities">See all activities</a></div>
  </div>
  <div class="hero__bases wrap">${bases.map(b => `<a href="#venues" class="hero__base"><span class="hero__kind">${b.kind}</span><b>${b.name}${b.id === 'clearwater' ? ' Mall' : ''}</b><span class="hero__meta">${games.filter(g => g.bases.includes(b.id)).length} activities · ${b.phone}</span><span class="hero__go">${icon.arrowUR}</span></a>`).join('')}</div>
</section>`;

  const ring = (txt, id) => `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="${id}" d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0"/></defs><text><textPath href="#${id}">${txt}</textPath></text></svg>`;
  const factIco = {
    act: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    kid: '<circle cx="12" cy="6" r="3"/><path d="M6 21v-5a6 6 0 0112 0v5M9 21v-4M15 21v-4"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  };
  const facts = [
    ['act', games.length, '', 'Activities', 'From CQB to axe throwing', 'var(--accent)'],
    ['pin', bases.length, '', 'Venues', 'Outdoor field + indoor arena', '#3DA5FF'],
    ['kid', 4, '+', 'Youngest age', 'Young Guns gel blasting', '#FFC83D'],
    ['tag', minPrice, '', 'Games from', 'Rand per player', '#FF4F9A'],
  ];
  const intro = `<section class="intro2 sec wrap has-deco">${gel(4, 4)}${deco(61, 'deco--e deco--blu')}
  <div class="intro2__copy">
    <p class="label">Why B&amp;T OPS</p>
    <h2 class="display display--lg intro2__h"><span>Pulse-racing</span> <span class="intro2__hl">action<i aria-hidden="true">${splat(19, { drips: false })}</i></span></h2>
    <p class="intro__text" data-type>For families, birthdays, bachelors and teams. Compete in the airsoft close-quarters zone, take the kids gel blasting, or test your reflexes on the Trigger Happy range.</p>
    <div class="actions"><button class="btn btn--accent" data-deploy>Book a session</button><a class="btn btn--line" href="${root}about/">About us</a></div>
    <div class="intro2__badge" aria-hidden="true">${ring('MAKE IT YOUR GAME • CHOOSE YOUR OPS • ', 'ring-intro')}<span class="intro2__core"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg></span></div>
  </div>
  <dl class="intro2__facts">${facts.map(([ic, n, suf, t, sub, c], i) => `<div class="fct reveal" style="--cc:${c};--d:${i * .09}s">
    <span class="fct__splat" aria-hidden="true">${splat(23 + i * 6, { drips: false })}</span>
    <span class="fct__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${factIco[ic]}</svg></span>
    <dd><span class="fct__pre">${ic === 'tag' ? 'R' : ''}</span><span data-count="${n}">${n}</span>${suf}</dd>
    <dt>${t}<small>${sub}</small></dt>
  </div>`).join('')}</dl>
</section>`;
  const kit = `<section class="kit sec" id="kit">
  <div class="wrap">
    <header class="kit__head"><p class="label">Kit</p><h2 class="display display--lg">No gear?<br>No problem.</h2>
      <p class="lead">Paintball at Boksburg comes with rental gear and a safety briefing before every game. Airsoft CQB and the PEW PEW range have rental built into their prices too.</p></header>
    <figure class="kit__fig" data-kit><div class="kit__scroll" data-lenis-prevent-touch>${marker}</div><p class="kit__swipe" aria-hidden="true">Swipe · tap a part</p><figcaption class="kit__cap"><p class="kit__info" data-kit-info aria-live="polite"><b>Tap a part</b><span>Every player gets the full kit. Pick a part to see what it does.</span></p><ol class="kit__legend">${kitLegend.map(([n, t, d]) => `<li><button type="button" data-part="${n}" data-desc="${esc(d)}"><b>${n}</b>${esc(t)}</button></li>`).join('')}</ol></figcaption></figure>
  </div>
</section>`;
  const pbGame = games.find(x => x.id === 'paintball');
  const paintball = `<section class="pb sec has-deco" id="paintball">${gel(6, 7)}${deco(53, 'deco--k deco--pnk')}${deco(59, 'deco--l deco--grn')}
  <div class="pb__word" aria-hidden="true"><span>PAINTBALL • PAINTBALL • PAINTBALL • PAINTBALL • </span><span>PAINTBALL • PAINTBALL • PAINTBALL • PAINTBALL • </span></div>
  <div class="pb__in wrap">
    <figure class="pb__media reveal"><span class="pb__burst" aria-hidden="true">${[['#FF4F9A', 71], ['#FFC83D', 73], ['var(--accent)', 79], ['#3DA5FF', 83]].map(([c, sd], k) => `<i style="--c:${c};--k:${k}">${splat(sd, { drips: false })}</i>`).join('')}</span>
      <span class="pb__badge" aria-hidden="true">${ring(`${pbGame.modes.length} GAME MODES • OUTDOOR • BOKSBURG • `, 'ring-pb')}<b>${pbGame.modes.length}</b></span><img src="${root}assets/img/paint-helmet.jpg" alt="A paintball player in a helmet and tinted goggles, covered in pink and yellow paint" width="736" height="736" loading="lazy">
      <figure class="pb__inset"><img src="${root}assets/img/field.jpg" alt="Players at the B&amp;T OPS Boksburg paintball field" width="1600" height="1335" loading="lazy"><figcaption>The Boksburg field</figcaption></figure>
    </figure>
    <div class="pb__copy">
      <p class="label">Paintball · Boksburg · Outdoor</p>
      <h2 class="display display--lg pb__h">Paint<br>the <span class="pb__hl">field.</span></h2>
      <p class="lead">${esc(pbGame.pitch)}</p>
      <ol class="pb__modes">${pbGame.modes.map((m, i) => `<li style="--mc:${['var(--accent)', '#FF4F9A', '#FFC83D', '#3DA5FF', '#7ED957', '#FFC83D', 'var(--accent)', '#FF4F9A'][i]};--i:${i}"><span>${pad(i + 1)}</span>${esc(m)}</li>`).join('')}</ol>
      <div class="actions"><button class="btn btn--accent" data-deploy data-deploy-op="paintball">Book paintball</button><a class="btn btn--line" href="${waLink(bases.find(b => b.id === 'boksburg').whatsapp, 'Hi B&T OPS Boksburg, what does paintball cost for our group?')}" target="_blank" rel="noopener">${icon.wa} Ask for a price</a></div>
    </div>
  </div>
</section>`;

  const actImg = { paintball: 'field.jpg', cqb: 'ops-smoke.jpg' };
  const activities = `<section class="acts sec has-deco" id="activities" data-acts>${deco(67, 'deco--d deco--grn')}${deco(7, 'deco--b deco--yel')}${deco(43, 'deco--i deco--blu')}
  <div class="wrap">
    <header class="sec-head"><p class="label">Activities</p><h2 class="display display--lg">Pick your game.</h2>
      <div class="filters" role="group" aria-label="Filter activities">${[['all', 'All'], ['Indoor', 'Indoor'], ['Outdoor', 'Outdoor'], ['kids', 'Kids'], ['boksburg', 'Boksburg'], ['clearwater', 'Clearwater']].map(([v, l], i) => `<button class="chip${i ? '' : ' is-on'}" data-filter="${v}" aria-pressed="${i ? 'false' : 'true'}">${l}</button>`).join('')}</div>
    </header>
    <div class="acts__list" data-actlist>${games.map((g, i) => `<details class="act reveal" data-op="${esc(g.op)}" data-name="${esc(g.name)}" data-long="${esc(g.long)}" data-c="${i % 6}"${actImg[g.id] ? ` data-img="${root}assets/img/${actImg[g.id]}"` : ''} data-setting="${esc(g.setting)}" data-kids="${g.minAge && g.minAge < 10 ? 1 : 0}" data-bases="${g.bases.join(' ')}">
      <summary><span class="act__n">${pad(i + 1)}</span><span class="act__name"><b>${esc(g.name)}</b><small>${esc(g.long)}</small></span><span class="act__meta">${esc(g.setting)} · ${baseNames(g.bases)}${g.ages ? ` · ${esc(g.ages)}` : ''}</span><span class="act__price">${fromPrice(g)}</span><span class="act__plus" aria-hidden="true">${icon.plus}</span></summary>
      <div class="act__body"><p>${esc(g.pitch)}</p>
        <ul class="prices">${g.price.map(([l, v]) => `<li><span>${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
        ${g.modes ? `<p class="act__modes"><span class="label">Game modes</span>${g.modes.map(esc).join(' · ')}</p>` : ''}
        <div class="actions"><button class="btn btn--accent btn--sm" data-deploy data-deploy-op="${g.id}">Book ${esc(g.name)}</button><a class="btn btn--line btn--sm" href="${root}activities/${g.id}/">Full details ${icon.arrowUR}</a></div>
      </div>
    </details>`).join('')}</div>
  </div>
</section>`;

  const stepIco = [
    '<path d="M4 6h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
  ];
  const stepTag = ['WhatsApp or call', 'Gear + safety brief', 'Staff on every game'];
  const steps = `<section class="steps sec has-deco">${deco(11, 'deco--c deco--vio')}${deco(71, 'deco--a deco--yel')}
  <div class="wrap">
  <header class="sec-head"><p class="label">How a visit works</p><h2 class="display display--lg">First time? Easy.</h2></header>
  <ol class="tl" data-tl>
    <li class="tl__rail" aria-hidden="true"><i class="tl__fill"></i><i class="tl__dot"></i></li>
    ${[['Book your slot', 'Send a request on WhatsApp or call the venue. Tell us the activity, the group size and the day.'], ['Gear up and brief', 'The team hands out the equipment and walks every player through the rules and safety before each activity.'], ['Play', 'Staff supervise every game. Add more rounds on the day, or book the party room for after.']].map(([h, t], i) => `<li class="tl__item">
      <span class="tl__node"><b>0${i + 1}</b></span>
      <div class="tl__card frost"><span class="tl__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${stepIco[i]}</svg></span><p class="label">Step 0${i + 1}</p><h3>${h}</h3><p>${t}</p><span class="tl__tag">${stepTag[i]}</span></div>
    </li>`).join('')}
  </ol>
  <div class="tl__end"><button class="btn btn--accent" data-deploy>Book your slot</button></div>
  </div>
</section>`;

  const play = `<section class="rxs sec has-deco" id="play">${deco(17, 'deco--f deco--yel')}
  <div class="rxs__in wrap">
    <div class="rxs__copy"><p class="label">Quick Draw · warm-up</p><h2 class="display display--lg">How fast<br>are you?</h2>
      <p class="lead">Test your reflexes right here. Wait for the pad to turn orange, then hit it. Beat your best, then try the full 30-second Quick Draw or the real Trigger Happy range at Clearwater.</p>
      <div class="actions"><a class="btn btn--accent" href="${root}play/">Play Quick Draw ${icon.arrow}</a><button class="btn btn--line" data-deploy data-deploy-op="trigger-happy">Book Trigger Happy</button></div></div>
    <div class="rx reveal" data-rx>
      <button class="rx__pad" type="button" data-rx-pad>
        <svg class="rx__scope" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle cx="100" cy="100" r="58"/><circle cx="100" cy="100" r="28"/><path d="M100 0v40M100 160v40M0 100h40M160 100h40"/></svg>
        <span class="rx__txt" aria-live="polite"><b data-rx-big>Tap to start</b><small data-rx-sub>Then wait for orange.</small></span>
      </button>
      <dl class="rx__stats"><div><dt>Last</dt><dd data-rx-last>---</dd></div><div><dt>Best</dt><dd data-rx-best>---</dd></div><div><dt>Rank</dt><dd data-rx-rank>Recruit</dd></div></dl>
    </div>
  </div>
</section>`;

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const packs = packages.filter(p => ['package-1', 'package-2'].includes(p.id));
  // one short line per card, all about the same length, written from the published offer
  const blurb = {
    'tue-thu-cqb': 'Two airsoft CQB games each, any day Tuesday to Thursday.',
    friday: 'Gear and six CQB games for two, Friday afternoon to close.',
    'adrenaline-rush': 'Seven activities, two rounds of each, gear in, about 4 hours.',
    junior: 'Party room plus a Young Gun or gel blasting package for kids.',
    'demo-squad': 'Placeholder deal: a group rate for six on the outdoor field.',
    'demo-student': 'Placeholder deal: CQB and Trigger Happy at a student rate.',
    'demo-night': 'Placeholder deal: Haunted House glow gel blasting after dark.',
    'package-1': 'Five CQB games, two Trigger Happy and ten PEW PEW shots.',
    'package-2': 'Eight CQB games, three Trigger Happy, twenty PEW PEW shots.',
  };
  const hsCount = specials.length;
  const specialsSec = `<section class="specials hs" id="specials" data-hs>
  <div class="hs__sticky has-deco">${gel(2, 9)}${deco(5, 'deco--d deco--grn')}${deco(13, 'deco--e')}
    <div class="wrap hs__head">
      <header class="sec-head"><p class="label">Deals</p><h2 class="display display--lg">Better value, more games.</h2><p class="lead">Deals marked <span class="pill pill--live">On today</span> are running right now (South African time).</p></header>
      <div class="hs__ctl"><span class="hs__count"><b data-hs-n>01</b> / ${pad(hsCount)}</span><span class="hs__bar"><i data-hs-bar></i></span>
        <span class="hs__btns"><button class="iconbtn" data-hs-prev aria-label="Previous card">${icon.arrow.replace('<svg', '<svg style="transform:scaleX(-1)"')}</button><button class="iconbtn" data-hs-next aria-label="Next card">${icon.arrow}</button></span></div>
    </div>
    <div class="hs__view" data-hs-view>
      <div class="hs__track" data-hs-track>${specials.map((x, i) => {
        const b = bases.find(y => y.id === x.base);
        const v = i % 7 + 1, cc = ['var(--accent)', '#FFC83D', '#7ED957', '#FF4F9A', '#3DA5FF', '#7ED957', '#FFC83D'][i % 7];
        const pills = `${x.demo ? '<span class="pill pill--demo">Demo</span>' : ''}<span class="pill pill--live" data-active-label hidden>On today</span>${x.tape ? `<span class="pill">${esc(x.tape.toLowerCase().replace(/^./, c => c.toUpperCase()))}</span>` : ''}`;
        const price = `<p class="special__price">${x.was ? `<s>${x.was}</s>` : ''}<b>${x.price}</b><span>${esc(x.per)}</span></p>`;
        const btn = splashBtn('Book', x.id, 31 + i * 4), txt = esc(blurb[x.id] || x.detail);
        const week = `<ol class="dc__week" aria-label="Days">${days.map((d, k) => `<li${x.days.includes(k) ? ' class="on"' : ''}>${d[0]}</li>`).join('')}</ol>`;
        const body = {
          1: `<span class="hs__no">${pad(i + 1)}</span><div class="special__top"><span class="label">${b.name} · Deal</span>${pills}</div>
              <h3>${esc(x.title)}</h3><p class="special__when">${esc(x.when)}</p><p class="hs__blurb">${txt}</p><div class="pack__foot">${price}${btn}</div>`,
          2: `<div class="dc__poster">${price}<span class="label">${b.name}</span></div><div class="dc__in"><div class="special__top">${pills}</div>
              <h3>${esc(x.title)}</h3><p class="special__when">${esc(x.when)}</p><p class="hs__blurb">${txt}</p><div class="pack__foot">${btn}</div></div>`,
          3: `<div class="dc__in"><div class="special__top"><span class="label">${b.name} · ${pad(i + 1)}</span>${pills}</div><h3>${esc(x.title)}</h3><p class="special__when">${esc(x.when)}</p><p class="hs__blurb">${txt}</p></div>
              <div class="dc__stub">${price}${btn}</div>`,
          4: `<span class="dc__side" aria-hidden="true">${esc(x.title)}</span><div class="dc__in"><div class="special__top"><span class="label">${b.name}</span>${pills}</div>
              <h3>${esc(x.title)}</h3><p class="special__when">${esc(x.when)}</p><p class="hs__blurb">${txt}</p><div class="pack__foot">${price}${btn}</div></div>`,
          5: `<div class="special__top"><span class="label">${b.name} · Deal ${pad(i + 1)}</span>${pills}</div>${week}
              <h3>${esc(x.title)}</h3><p class="special__when">${esc(x.when)}</p><p class="hs__blurb">${txt}</p><div class="pack__foot">${price}${btn}</div>`,
          6: `<div class="special__top"><span class="label">Deal slip ${pad(i + 1)}</span>${pills}</div><h3>${esc(x.title)}</h3>
              <dl class="dc__slip"><div><dt>Base</dt><dd>${b.name}</dd></div><div><dt>When</dt><dd>${esc(x.when)}</dd></div><div><dt>For</dt><dd>${esc(x.per)}</dd></div></dl>
              <p class="hs__blurb">${txt}</p><div class="pack__foot">${price}${btn}</div>`,
          7: `<span class="dc__stamp" aria-hidden="true"><b>${x.price}</b><i>${esc(x.per)}</i></span><div class="special__top"><span class="label">${b.name}</span>${pills}</div>
              <div class="dc__low"><p class="special__when">${esc(x.when)}</p><h3>${esc(x.title)}</h3><p class="hs__blurb">${txt}</p><div class="pack__foot">${price}${btn}</div></div>`,
        }[v];
        return `<article class="special hs__card dc dc--${v}" data-special data-days="${x.days.join(',')}" ${x.from ? `data-from="${x.from}"` : ''} style="--cc:${cc}">${body}</article>`;
      }).join('')}</div>
    </div>
  </div>
</section>`;

  const venues = `<section class="venues sec has-deco" id="venues">${gel(5, 10)}${deco(61, 'deco--m deco--blu')}${deco(67, 'deco--n')}
  <div class="wrap">
  <header class="sec-head"><p class="label">Venues</p><h2 class="display display--lg">Two venues. Two ways to play.</h2></header>
  <div class="venues__grid">${bases.map((b, i) => `<article class="venue frost reveal">
      <div class="venue__map"><span class="venue__pin" aria-hidden="true">${splat(b.id === 'boksburg' ? 31 : 37, { drips: false })}<b>B&amp;T OPS</b></span><iframe title="Map of ${esc(b.full)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(b.mapQuery)}&amp;z=14&amp;output=embed"></iframe><span class="venue__tag">${esc(b.kind)}</span></div>
      <div class="venue__body">
        <div class="venue__top"><span class="venue__no">0${i + 1}</span><p class="label">${b.id === 'boksburg' ? 'East Rand' : 'West Rand'}</p><span class="openb" data-open="${b.id}" hidden></span></div>
        <h3 class="display display--md">${b.name}${b.id === 'clearwater' ? ' Mall' : ''}</h3>
        <p class="venue__blurb">${esc(b.blurb)}</p>
        <ul class="venue__info">
          <li>${icon.pin}<span>${esc(b.address)}<small>${esc(b.landmark)}</small></span></li>
          <li>${icon.phone}<a href="tel:${b.tel}">${b.phone}</a></li>
        </ul>
        <div class="venue__acts"><span class="label">On site</span><ul>${games.filter(x => x.bases.includes(b.id)).map(x => `<li>${esc(x.name)}</li>`).join('')}</ul></div>
        ${b.comingSoon.length ? `<p class="venue__soon">Coming soon: ${b.comingSoon.map(esc).join(', ')}</p>` : ''}
        <div class="actions"><a class="btn btn--accent btn--sm" href="${waLink(b.whatsapp, `Hi B&T OPS ${b.name}, `)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a><a class="btn btn--line btn--sm" href="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(b.mapQuery)}" target="_blank" rel="noopener">Directions ${icon.arrowUR}</a></div>
      </div>
    </article>`).join('')}</div>
  <p class="venues__note">Opening hours vary. Call or WhatsApp the venue before you visit.</p>
  </div>
</section>`;

  const room = extras.find(x => x.id === 'party-room');
  const funIco = [
    '<path d="M12 3v3M8 8h8l-1 12H9z"/><path d="M12 6c-1.5 0-2-1.5-1-2.5S12 2 12 2s1 .5 1 1.5-.5 2.5-1 2.5z"/>',
    '<path d="M8 21h8M12 15v6M6 3h12l-1 6a5 5 0 01-10 0z"/>',
    '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20a6 6 0 0112 0M10 20a6 6 0 0112 0"/>',
    '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9V5h10v4M3 14h18"/>',
  ];
  const fun = [
    ['Kids birthdays', 'Young Guns gel blasting from age 4, plus laser tag and Trigger Happy in the kids packages.', '#FFC83D'],
    ['Bachelors', 'Adrenaline Rush at Boksburg: seven activities, gear included, about four hours.', '#FF4F9A'],
    ['Team building', 'Corporate teams and school groups, from CQB squads to outdoor paintball game modes.', '#3DA5FF'],
    ['Party room', `Two tables that seat ${room.detail.match(/seats (\d+)/)[1]}, ${room.price} for ${room.per}. Bring your own decor.`, '#7ED957'],
  ];
  const groups = `<section class="fun sec wrap has-deco" id="groups">${deco(33, 'deco--c deco--yel')}
  <div class="fun__grid">
    <div class="fun__copy"><p class="label">Fun days</p><h2 class="display display--lg">Birthdays, bachelors and team days.</h2>
      <p class="lead">Groups of ten or more on Package 1 or 2 get a free printed group photo. Tell us the occasion and the team sets up the day.</p>
      <div class="actions"><button class="btn btn--accent" data-deploy>Plan your fun day</button><button class="btn btn--line" data-chat-open data-chat-prompt="Plan a birthday">Ask OPS</button></div></div>
    <ul class="fun__tiles">${fun.map(([t, d, c], i) => `<li class="fun__tile reveal" style="--cc:${c};--d:${i * .08}s"><span class="fun__n" aria-hidden="true">${pad(i + 1)}</span><span class="fun__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${funIco[i]}</svg></span><h3>${t}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
  </div>
</section>`;

  const faq = `<section class="faq sec wrap has-deco" id="faq">${deco(21, 'deco--g deco--pnk')}${deco(47, 'deco--j deco--yel')}
  <header class="sec-head"><p class="label">FAQ</p><h2 class="display display--lg">Good to know.</h2></header>
  <div class="faq__list">${faqs.map(([q, a]) => `<details class="qa reveal"><summary>${esc(q)}<span aria-hidden="true">${icon.plus}</span></summary><p>${esc(a)}</p></details>`).join('')}</div>
</section>`;

  return { hero, intro, kit, paintball, activities, steps, play, specialsSec, venues, groups, faq };
}

// ---------------- DEALS PAGE ----------------
const splashBtn = (label, op, seed = 5) => `<button class="sbtn" data-deploy${op ? ` data-deploy-op="${op}"` : ''}><span class="sbtn__ink" aria-hidden="true">${splat(seed, { drips: false })}</span><span class="sbtn__t">${label}</span></button>`;
function dealsSec() {
  const dn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], order = [1, 2, 3, 4, 5, 6, 0];
  const cols = ['var(--accent)', '#FFC83D', '#7ED957', '#FF4F9A', '#3DA5FF', '#FFC83D', 'var(--accent)'];
  return `<section class="dl sec wrap has-deco" data-deals>${deco(5, 'deco--d deco--grn')}
  <div class="dl__bar">
    <div class="filters" role="group" aria-label="Filter deals">${[['all', 'All deals'], ['today', 'On today'], ['boksburg', 'Boksburg'], ['clearwater', 'Clearwater']].map(([v, l], i) => `<button class="chip${i ? '' : ' is-on'}" data-dfilter="${v}" aria-pressed="${i ? 'false' : 'true'}">${l}</button>`).join('')}</div>
    <p class="dl__count"><b data-dl-n>${specials.length}</b> deals</p>
  </div>
  <div class="dl__grid" data-dl-grid>${specials.map((x, i) => {
    const b = bases.find(y => y.id === x.base);
    return `<article class="deal reveal" data-special data-base="${x.base}" data-days="${x.days.join(',')}" ${x.from ? `data-from="${x.from}"` : ''} style="--cc:${cols[i % cols.length]};--d:${(i % 3) * .08}s">
      <header class="deal__top"><span class="label">${b.name} · ${b.kind}</span><span class="deal__tags"><span class="pill pill--live" data-active-label hidden>On today</span>${x.demo ? '<span class="pill pill--demo">Demo</span>' : ''}${x.tape ? '<span class="pill">Launch deal</span>' : ''}</span></header>
      <h3>${esc(x.title)}</h3>
      <p class="deal__when">${esc(x.when)}</p>
      <ol class="deal__days" aria-label="Days">${order.map(d => `<li class="${x.days.includes(d) ? 'on' : ''}">${dn[d][0]}</li>`).join('')}</ol>
      <p class="deal__d">${esc(x.detail)}</p>
      <div class="deal__cut" aria-hidden="true"></div>
      <footer class="deal__foot"><p class="deal__price">${x.was ? `<s>${x.was}</s>` : ''}<b>${x.price}</b><span>${esc(x.per)}</span></p>${splashBtn('Book', x.id, 31 + i * 4)}</footer>
    </article>`;
  }).join('')}</div>
  <p class="dl__empty" data-dl-empty hidden>No deals running today. Pick another filter or <a href="../contact/">ask the team</a>.</p>
  <p class="venues__note">Deals come from B&amp;T OPS and can change. T&amp;Cs apply. The venue confirms the final price with your booking.</p>
</section>`;
}

// ---------------- PRICES ----------------
function pricesSec(root) {
  const priced = games.filter(g => g.price && g.price.length);
  const bname = id => bases.find(x => x.id === id).name;
  const fromOf = g => g.from ? `R${g.from}` : (g.price.find(([, v]) => /^R\d/.test(v)) || [, ''])[1];
  const feat = packages.find(p => p.was) || packages[0], rest = packages.filter(p => p !== feat);

  const cmp = ['package-1', 'package-2', 'adrenaline-rush'].map(id => packages.find(p => p.id === id));
  const compareSec = `<header class="sec-head lo__h" id="lo-compare"><p class="label">Compare</p><h2 class="display display--lg">Side by side.</h2></header>
  <div class="cmp reveal"><table>
    <thead><tr><th scope="col"><span class="sr-only">Feature</span></th>${cmp.map(p => `<th scope="col" class="${p.was ? 'is-best' : ''}">${p.was ? '<em>Best value</em>' : ''}${esc(p.name)}</th>`).join('')}</tr></thead>
    <tbody>
      <tr><th scope="row">Price</th>${cmp.map(p => `<td><b class="cmp__p">${p.price}</b>${p.was ? ` <s>${p.was}</s>` : ''}<small>per ${esc(p.per)}</small></td>`).join('')}</tr>
      <tr><th scope="row">Time</th>${cmp.map(p => `<td>${esc(p.time)}</td>`).join('')}</tr>
      <tr><th scope="row">Venue</th>${cmp.map(p => `<td>${bases.find(x => x.id === p.base).name}</td>`).join('')}</tr>
      <tr><th scope="row">What’s in it</th>${cmp.map(p => `<td><ul>${p.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></td>`).join('')}</tr>
      <tr><th scope="row">Group perk</th>${cmp.map(p => `<td>${esc(p.perk || '-')}</td>`).join('')}</tr>
      <tr><th scope="row"><span class="sr-only">Book</span></th>${cmp.map(p => `<td><button class="btn btn--${p.was ? 'accent' : 'line'} btn--sm" data-deploy data-deploy-op="${p.id}">Book</button></td>`).join('')}</tr>
    </tbody></table></div>`;
  const calcOpts = [
    ...packages.map(p => ({ id: p.id, name: p.name, grp: 'Packages', unit: p.unit, per: p.per, perPerson: true, was: p.was ? +p.was.replace(/\D/g, '') : 0, perk: p.perk || '', base: p.base })),
    ...games.filter(g => g.calc).map(g => ({ id: g.id, name: g.name, grp: 'Activities', unit: g.calc.unit, per: g.calc.per, perPerson: g.calc.per === 'person', free: g.calc.buyXgetOne || 0, base: g.bases[0] })),
  ];
  const calcSec = `<header class="sec-head lo__h" id="lo-calc"><p class="label">Squad calculator</p><h2 class="display display--lg">What will it cost?</h2><p class="lead">Pick a package or activity and your squad size for a quick estimate. The venue confirms the final price.</p></header>
  <div class="calc reveal" data-calc='${esc(JSON.stringify(calcOpts))}'>
    <div class="calc__in">
      <label class="calc__f"><span class="label">Package or activity</span><select data-calc-op>${['Packages', 'Activities'].map(gp => `<optgroup label="${gp}">${calcOpts.filter(o => o.grp === gp).map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="calc__f"><span class="label">Players</span><div class="calc__step"><button type="button" data-calc-n="-1" aria-label="Fewer players">−</button><output data-calc-players>6</output><button type="button" data-calc-n="1" aria-label="More players">+</button></div></div>
      <div class="calc__f" data-calc-rwrap><span class="label" data-calc-rlabel>Games each</span><div class="calc__step"><button type="button" data-calc-r="-1" aria-label="Fewer">−</button><output data-calc-rounds>2</output><button type="button" data-calc-r="1" aria-label="More">+</button></div></div>
    </div>
    <div class="calc__out" aria-live="polite">
      <p class="calc__total"><small>Estimated total</small><b data-calc-total>R0</b></p>
      <p class="calc__pp" data-calc-pp></p>
      <ul class="calc__notes" data-calc-notes></ul>
      <button class="btn btn--accent" data-deploy data-calc-book>Book this</button>
    </div>
  </div>`;
  return `<section class="lo sec wrap has-deco" data-lo>${deco(97, 'deco--b deco--grn')}
  <nav class="lo__bar" aria-label="Loadouts">
    <div class="lo__jump"><a href="#lo-packs">Packages <small>${packages.length}</small></a><a href="#lo-acts">Activities <small>${priced.length}</small></a><a href="#lo-calc">Calculator</a><a href="#lo-addons">Add-ons <small>3</small></a></div>
    <div class="lo__venue" role="group" aria-label="Filter by venue"><button class="is-on" data-lo-v="all" aria-pressed="true">All venues</button>${bases.map(x => `<button data-lo-v="${x.id}" aria-pressed="false">${x.name}</button>`).join('')}</div>
  </nav>

  <header class="sec-head lo__h" id="lo-packs"><p class="label">Packages</p><h2 class="display display--lg">More games, one price.</h2></header>
  <article class="lo__feat reveal" data-lo-b="${feat.base}">
    <div class="lo__fhead"><span class="label">${bname(feat.base)} · Best value</span><h3>${esc(feat.name)}</h3>
      <p class="lo__fprice">${feat.was ? `<s>${feat.was}</s>` : ''}<b>${feat.price}</b><span>per ${esc(feat.per)} · ${esc(feat.time)}</span></p>
      ${feat.perk ? `<p class="lo__perk">${esc(feat.perk)}</p>` : ''}<button class="btn btn--accent" data-deploy data-deploy-op="${feat.id}">Book ${esc(feat.name)}</button></div>
    <ol class="lo__fitems">${feat.items.map((t, i) => `<li><span>${pad(i + 1)}</span>${esc(t)}</li>`).join('')}</ol>
  </article>
  <div class="lo__crates">${rest.map((p, i) => `<article class="lo__crate reveal" data-lo-b="${p.base}" style="--d:${i * .07}s">
    <div class="lo__ctop"><span>${bname(p.base)}${p.kids ? ' · Kids' : ''}</span><span>${esc(p.time)}</span></div>
    <h3>${esc(p.name)}</h3>
    <p class="lo__cprice"><b>${p.price}</b><span>per ${esc(p.per)}</span></p>
    <ul>${p.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${p.perk ? `<p class="lo__perk">${esc(p.perk)}</p>` : ''}
    <button class="btn btn--line btn--sm" data-deploy data-deploy-op="${p.id}">Book</button>
  </article>`).join('')}</div>

  ${compareSec}

  <header class="sec-head lo__h" id="lo-acts"><p class="label">Activities</p><h2 class="display display--lg">Pick, play, pay.</h2><p class="lead">Tap an activity to see every price.</p></header>
  <div class="lo__list">${priced.map((g, i) => `<details class="lo__row" data-lo-b="${g.bases.join(' ')}"${i === 0 ? ' open' : ''}>
    <summary><span class="lo__op">${esc(g.op || pad(i + 1))}</span><span class="lo__nm"><b>${esc(g.name)}</b><small>${esc(g.long || g.kind)}</small></span>
      <span class="lo__tags"><i>${esc(g.kind)}</i>${g.setting ? `<i>${esc(g.setting)}</i>` : ''}${g.bases.map(b => `<i>${bname(b)}</i>`).join('')}</span>
      <span class="lo__from"><small>from</small><b>${fromOf(g)}</b></span><span class="lo__chev" aria-hidden="true"></span></summary>
    <div class="lo__body"><p class="lo__pitch">${esc(g.pitch || '')}</p>
      <ul class="prices">${g.price.map(([l, v]) => `<li><span>${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
      <div class="lo__acts"><button class="btn btn--accent btn--sm" data-deploy data-deploy-op="${g.id}">Book ${esc(g.name)}</button><a class="btn btn--line btn--sm" href="${root}activities/${g.id}/">Details</a></div></div>
  </details>`).join('')}</div>

  ${calcSec}

  <header class="sec-head lo__h" id="lo-addons"><p class="label">Extras</p><h2 class="display display--lg">Add-ons.</h2><p class="lead">Small extras that make the day easier. Ask for them when you book.</p></header>
  ${(() => {
    const room = extras.find(x => x.id === 'party-room'), lock = extras.find(x => x.id === 'locker');
    const seats = n => Array.from({ length: n }, (_, k) => k);
    const table = (x) => `<rect x="${x}" y="52" width="74" height="36" rx="6" class="ao__tbl"/>${seats(3).map(k => `<circle cx="${x + 13 + k * 24}" cy="38" r="7" class="ao__seat" style="--k:${k}"/><circle cx="${x + 13 + k * 24}" cy="102" r="7" class="ao__seat" style="--k:${k + 3}"/>`).join('')}`;
    return `<div class="ao">
    <article class="ao__card ao__card--room reveal">
      <div class="ao__art" aria-hidden="true"><svg viewBox="0 0 220 140">${table(18)}${table(128)}</svg></div>
      <div class="ao__txt"><span class="ao__tag">For parties</span><h3>${esc(room.name)}</h3><p>${esc(room.detail)}</p></div>
      <div class="ao__foot"><p class="ao__price"><b>${room.price}</b><span>${esc(room.per)}</span></p><button class="btn btn--accent btn--sm" data-deploy data-deploy-op="party-room">Add to booking</button></div>
    </article>
    <article class="ao__card ao__card--lock reveal" style="--d:.08s">
      <div class="ao__art" aria-hidden="true"><svg viewBox="0 0 120 140"><rect x="22" y="10" width="76" height="120" rx="6" class="ao__door"/>${seats(4).map(k => `<rect x="38" y="${24 + k * 8}" width="44" height="3" rx="1.5" class="ao__vent"/>`).join('')}<circle cx="84" cy="76" r="6" class="ao__knob"/><path d="M84 82v10" class="ao__key"/></svg></div>
      <div class="ao__txt"><h3>${esc(lock.name)}</h3><p>Keep your phone and keys safe while you play.</p></div>
      <p class="ao__price"><b>${lock.price}</b><span>refundable ${esc(lock.per)}</span></p>
    </article>
    <article class="ao__card ao__card--photo reveal" style="--d:.16s">
      <div class="ao__pol" aria-hidden="true"><span></span><i>Squad photo</i></div>
      <div class="ao__txt"><h3>Group photo</h3><p>Free printed group picture when 10 or more book Package 1 or 2.</p></div>
      <p class="ao__price ao__price--free"><b>Free</b><span>10+ players</span></p>
    </article>
  </div>`;
  })()}
  <p class="venues__note">Prices come from B&T OPS and can change. The venue confirms the final price with your booking.</p>
</section>`;
}

// ---------------- ACTIVITY PAGES ----------------
function activityPage(g, i) {
  const root = '../../', S = sections(root);
  const gb = g.bases.map(id => bases.find(b => b.id === id));
  const others = [1, 2, 3].map(k => games[(i + k) % games.length]);
  const stats = [['Time', g.stats.time], ['Shots', g.stats.shots], ['Age', g.stats.age === 'CONFIRM' ? 'Ask the team' : g.stats.age]];
  const body = `<section class="gd sec wrap has-deco">${deco(i * 13 + 5, 'deco--c deco--pnk')}
  <div class="gd__grid">
    <div class="gd__copy reveal">
      <p class="label">${esc(g.op)} · ${esc(g.kind)} · ${esc(g.setting)}</p>
      <h2 class="display display--lg">${esc(g.long)}.</h2>
      <p class="lead">${esc(g.pitch)}</p>
      <dl class="gd__stats">${stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${g.modes ? `<div class="gd__modes"><p class="label">Game modes</p><ul>${g.modes.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}
      <div class="gd__where"><p class="label">Where to play</p>${gb.map(b => `<a class="gd__base frost" href="${root}contact/"><b>${b.name}</b><span>${esc(b.kind)} · ${b.phone}</span>${icon.arrowUR}</a>`).join('')}</div>
    </div>
    <aside class="gd__price frost reveal">
      <p class="label">Prices</p>
      <ul class="prices">${g.price.map(([l, v]) => `<li><span>${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul>
      <button class="btn btn--accent" data-deploy data-deploy-op="${g.id}">Book ${esc(g.name)}</button>
      <a class="btn btn--line" href="${waLink(gb[0].whatsapp, `Hi B&T OPS, I have a question about ${g.name}.`)}" target="_blank" rel="noopener">${icon.wa} Ask on WhatsApp</a>
      <p class="gd__note">The venue confirms the final price with your booking.</p>
    </aside>
  </div>
</section>
<section class="more sec wrap"><header class="sec-head"><p class="label">Keep playing</p><h2 class="display display--md">More activities.</h2></header>
  <div class="more__grid more__grid--3">${others.map((o, k) => `<a class="more__card tilt" href="${root}activities/${o.id}/" style="--cc:${['#FFC83D', '#7ED957', '#3DA5FF'][k]}"><span class="more__no">${esc(o.op)}</span><h3>${esc(o.name)}</h3><p>${esc(o.pitch.split('. ')[0])}.</p><span class="more__go">${icon.arrowUR}</span></a>`).join('')}</div>
</section>`;
  return page({ root, path: `activities/${g.id}/`, bodyClass: 'inner page-activity', title: `${g.name} | B&T OPS`, desc: `${g.long} at B&T OPS ${gb.map(b => b.name).join(' and ')}: ${g.pitch}`.slice(0, 158),
    body: phero(root, { label: g.name, trail: [['Activities', 'activities/']], title: esc(g.name), lead: esc(g.long) + ' · ' + gb.map(b => b.name).join(' & '), seed: i * 3 + 19, words: [g.kind, g.setting, ...gb.map(b => b.name)] }) + body + S.steps });
}

// ---------------- BOOK (step form → WhatsApp) ----------------
function bookPage() {
  const root = '../';
  const steps = ['Venue', 'Activity', 'Squad', 'When', 'You', 'Send'];
  const opts = [
    ...packages.map(p => ({ id: p.id, name: p.name, sub: p.items.slice(0, 2).join(' · '), price: p.price + (p.per ? ' / ' + p.per : ''), bases: [p.base], tag: 'Package' })),
    ...games.map(g => ({ id: g.id, name: g.name, sub: g.long, price: g.from ? 'from R' + g.from : 'on request', bases: g.bases, tag: g.kind })),
  ];
  const who = ['Just for fun', 'Kids birthday', 'Adult birthday', 'Bachelors', 'Team building', 'School group'];
  const times = ['Morning', 'Midday', 'Afternoon', 'Evening', 'Flexible'];
  const body = `<section class="bk sec wrap has-deco">${deco(101, 'deco--a')}${deco(103, 'deco--h deco--blu')}
  <div class="bk__head"><nav class="crumbs" aria-label="Breadcrumb"><a href="${root}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Book</span></nav>
    <h1 class="display display--lg">Book a session.</h1><p class="lead">Six quick steps. Your request opens in WhatsApp, addressed to the venue, and the team confirms the slot and final price.</p></div>
  <ol class="bk__prog" data-bk-prog>${steps.map((s, i) => `<li data-i="${i}"><span>${pad(i + 1)}</span><b>${s}</b></li>`).join('')}</ol>
  <form class="bk__form frost" data-bk novalidate>
    <fieldset class="bk__step" data-step="0"><legend class="display display--md">Where do you want to play?</legend>
      <div class="bk__cards bk__cards--2">${bases.map((b, i) => `<label class="bk__card"><input type="radio" name="base" value="${b.id}"><span class="bk__ci"><span class="label">${b.kind}</span><b>${b.name}${b.id === 'clearwater' ? ' Mall' : ''}</b><small>${esc(b.landmark && !/confirm/i.test(b.landmark) ? b.landmark : b.address)}</small></span><i class="bk__tick" aria-hidden="true"></i></label>`).join('')}</div></fieldset>
    <fieldset class="bk__step" data-step="1" hidden><legend class="display display--md">Pick your game.</legend>
      <div class="bk__cards bk__cards--3" data-bk-ops>${opts.map(o => `<label class="bk__card bk__card--op" data-bases="${o.bases.join(' ')}"><input type="radio" name="op" value="${o.id}" data-name="${esc(o.name)}"><span class="bk__ci"><span class="label">${esc(o.tag)}</span><b>${esc(o.name)}</b><small>${esc(o.sub)}</small><em>${esc(o.price)}</em></span><i class="bk__tick" aria-hidden="true"></i></label>`).join('')}</div></fieldset>
    <fieldset class="bk__step" data-step="2" hidden><legend class="display display--md">Who's coming?</legend>
      <div class="bk__count"><button type="button" class="iconbtn" data-bk-n="-1" aria-label="Fewer players">−</button><output data-bk-squad>4</output><button type="button" class="iconbtn" data-bk-n="1" aria-label="More players">+</button><input type="hidden" name="squad" value="4"><span class="label">players</span></div>
      <p class="label bk__sub">What's the occasion?</p><div class="bk__chips">${who.map((w, i) => `<label class="bk__chip"><input type="radio" name="who" value="${w}" ${i ? '' : 'checked'}><span>${w}</span></label>`).join('')}</div></fieldset>
    <fieldset class="bk__step" data-step="3" hidden><legend class="display display--md">When suits you?</legend>
      <label class="bk__field"><span class="label">Preferred date</span><input type="date" name="date" required></label>
      <p class="label bk__sub">Time of day</p><div class="bk__chips">${times.map((t, i) => `<label class="bk__chip"><input type="radio" name="time" value="${t}" ${i === 4 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>
    <fieldset class="bk__step" data-step="4" hidden><legend class="display display--md">Who's booking?</legend>
      <label class="bk__field"><span class="label">Name and surname</span><input name="name" autocomplete="name" required placeholder="Your name"></label>
      <label class="bk__field"><span class="label">Anything we should know? (optional)</span><textarea name="notes" rows="3" placeholder="Ages, own gear, party room, questions"></textarea></label>
      <p class="bk__note">Your details go only into the WhatsApp message you send. Nothing is stored on this site.</p></fieldset>
    <fieldset class="bk__step" data-step="5" hidden><legend class="display display--md">Ready to deploy.</legend>
      <dl class="bk__sum" data-bk-sum></dl>
      <div class="wear"><p class="label">What to wear</p><ul class="wear__list">${wear.map(([t, s], i) => `<li><label><input type="checkbox"><span class="wear__box" aria-hidden="true"></span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></label></li>`).join('')}</ul></div>
      <p class="bk__note">This opens WhatsApp with your request. The venue confirms availability and the final price.</p></fieldset>
    <div class="bk__nav"><button type="button" class="btn btn--line" data-bk-back>Back</button><span class="bk__err" data-bk-err role="alert"></span><button type="button" class="btn btn--accent" data-bk-next>Next</button><button type="submit" class="btn btn--accent" data-bk-send hidden>${icon.wa} Send on WhatsApp</button></div>
  </form>
</section>`;
  return page({ root, path: 'book/', bodyClass: 'inner page-book', title: 'Book a session | B&T OPS', desc: 'Book airsoft, paintball, gel blasters and more at B&T OPS Boksburg or Clearwater Mall in six quick steps.', body, scripts: ['book.js'] });
}

// ---------------- ABOUT ----------------
function aboutSec(root) {
  const [bk, cw] = [bases.find(b => b.id === 'boksburg'), bases.find(b => b.id === 'clearwater')];
  const minP = Math.min(...games.filter(g => g.from).map(g => g.from));
  const ar = packages.find(p => p.id === 'adrenaline-rush');
  const pb = games.find(g => g.id === 'paintball');
  const half = (b, mood) => `<article class="duo__half duo__half--${mood}">
      <span class="duo__name" aria-hidden="true">${b.name}</span>
      <div class="duo__in">
        <p class="label">${b.kind} · ${mood === 'day' ? 'Day ops' : 'Night ops'}</p>
        <h3>${esc(b.tagline)}</h3>
        <p>${esc(b.blurb)}</p>
        <ul class="duo__list">${games.filter(g => g.bases.includes(b.id)).map(g => `<li><a href="${root}activities/${g.id}/">${esc(g.name)}</a></li>`).join('')}</ul>
        ${b.comingSoon && b.comingSoon.length ? `<p class="duo__soon"><b>Coming soon</b> ${b.comingSoon.map(esc).join(', ')}</p>` : ''}
        <p class="duo__addr">${esc(b.address)}</p>
        <div class="actions"><a class="btn btn--accent btn--sm" href="${waLink(b.whatsapp, `Hi B&T OPS ${b.name}, `)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a><a class="btn btn--line btn--sm" href="tel:${b.tel}">${b.phone}</a></div>
      </div>
    </article>`;
  const crowd = [
    ['Families', 'Mixed ages, one mission. Gel blasting for the little ones, CQB and the ranges for everyone else.'],
    ['Kids birthdays', 'Young Guns gel blasting from age 4, plus a party room with two tables that seats twelve.'],
    ['Bachelors', `${ar.name} at Boksburg: seven activities, two rounds of each, gear included, about four hours.`],
    ['Team building', `Corporate teams take the outdoor field across ${pb.modes.length} paintball game modes, from Capture the Flag to VIP Escort.`],
    ['School groups', 'Supervised games with a safety briefing first, at both venues.'],
    ['Just for fun', 'Walk in for a ten-minute CQB game, three rounds of Trigger Happy or five arrows of archery.'],
  ];
  return `<section class="story sec wrap has-deco">${deco(91, 'deco--c deco--yel')}
  <div class="story__grid">
    <aside class="story__side"><p class="label">Our story</p><p class="story__parent">Part of<br><b>${esc(site.parent)}</b></p></aside>
    <div class="story__body reveal">
      <p class="story__lede">B&amp;T OPS is the action side of ${esc(site.parent)}. Two venues, built for one thing: getting people off the couch and into the game.</p>
      <div class="story__cols">
        <p>In Boksburg, ${esc(bk.landmark.toLowerCase())}, there is an outdoor paintball and tactical field. Inside Clearwater Mall in Roodepoort there is an indoor arena with neon-lit CQB, gel blasters, laser tag, two ranges and a glow-in-the-dark Haunted House.</p>
        <p>You don't need experience, your own gear or a big group. The team kits every player out, explains the rules and runs a safety briefing before the first shot. Then it is over to you: airsoft close-quarters battle, team paintball, reflex time trials on Trigger Happy, archery, ninja stars, axe throwing and more.</p>
        <p>We built B&amp;T OPS for families, friends, birthday groups, bachelors, schools and corporate teams, and for anyone who wants a pulse-racing afternoon. ${esc(site.aboutSafety)} Every game runs under staff supervision with proper safety equipment, because the best adrenaline is the safe kind.</p>
        <p>And we keep adding to it. Next up at Boksburg: a ${esc(bk.comingSoon[0].toLowerCase())}.</p>
      </div>
      <blockquote class="story__quote"><span>Choose your ops.</span> <span>Make it your game.</span></blockquote>
    </div>
  </div>
</section>
<section class="numline sec wrap" aria-label="B&T OPS in numbers">
  <p class="numline__p reveal"><b>${games.length}</b> activities. <b>${bases.length}</b> venues. Players from age <b>4</b>. Games from <b>R${minP}</b>. Experience needed: <b>none</b>.</p>
</section>
<section class="duo" aria-label="Our two venues">${half(bk, 'day')}${half(cw, 'night')}</section>
<section class="crowd sec wrap has-deco" data-crowd>${deco(97, 'deco--b deco--blu')}
  <header class="sec-head"><p class="label">Who we host</p><h2 class="display display--lg">Bring whoever you like.</h2></header>
  <div class="crowd__grid">
    <ul class="crowd__words" role="list">${crowd.map(([t], i) => `<li><button type="button" data-crowd-i="${i}" class="${i ? '' : 'on'}" style="--i:${i}">${t}</button></li>`).join('')}</ul>
    <div class="crowd__panel" aria-live="polite">${crowd.map(([t, d], i) => `<div class="crowd__txt${i ? '' : ' on'}" data-crowd-t="${i}"><span class="crowd__n">${pad(i + 1)} / ${pad(crowd.length)}</span><h3>${t}</h3><p>${esc(d)}</p></div>`).join('')}<button class="btn btn--accent" data-deploy>Plan your visit</button></div>
  </div>
</section>
<section class="values sec has-deco">${deco(107, 'deco--b deco--pnk')}
  <div class="wrap"><header class="sec-head"><p class="label">What we stand for</p><h2 class="display display--lg">Three rules of engagement.</h2></header>
  <div class="values__grid">${[
    ['01', 'Safety first', 'Masks stay on, staff run every game, and every player gets the rules and a safety briefing before they play.', '#3DA5FF'],
    ['02', 'Everyone plays', 'No experience needed. The team helps every player with equipment, rules and safety, from four-year-old gel blasters to corporate teams.', '#FFC83D'],
    ['03', 'Make it your game', 'Eleven activities across two venues, so a birthday, a bachelors or a Friday afternoon each gets the mission it deserves.', 'var(--accent)'],
  ].map(([n, t, d, c], i) => `<article class="value reveal" style="--cc:${c};--d:${i * .1}s"><span class="value__n">${n}</span><span class="value__splat" aria-hidden="true">${splat(111 + i * 4, { drips: false })}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></div>
</section>
</section>`;
}

// ---------------- HOME ----------------
function home() {
  const root = './', S = sections(root);

  const stars = n => `<span class="rv__stars" aria-label="${n} out of 5 stars">${'★'.repeat(n)}</span>`;
  const reviewsSec = `<section class="rv sec" aria-labelledby="rv-h">
  <div class="wrap rv__head"><div><p class="label">Reviews</p><h2 class="display display--lg" id="rv-h">Straight from the field.</h2></div>
    <a class="rv__score" href="${reviews.url}" target="_blank" rel="noopener"><b>${String(reviews.rating).replace('.', ',')}</b><span>${stars(5)}<small>${reviews.count} Google reviews · Clearwater Mall</small></span>${icon.arrowUR}</a></div>
  ${[0, 1].map(row => `<div class="rv__row${row ? ' rv__row--rev' : ''}" aria-hidden="${row ? 'true' : 'false'}"><div class="rv__track">${[0, 1].map(dup => reviews.list.filter((_, k) => k % 2 === row).map(r => `<figure class="rv__card"${dup ? ' aria-hidden="true"' : ''}>${stars(r.stars)}<blockquote>“${esc(r.text)}”</blockquote><figcaption><b>${esc(r.name)}</b><span>${esc(r.when)} · Google</span></figcaption></figure>`).join('')).join('')}</div></div>`).join('')}
</section>`;
  const more = `<section class="more sec wrap has-deco">${deco(83, 'deco--b deco--pnk')}
  <header class="sec-head"><p class="label">Keep exploring</p><h2 class="display display--lg">Plan the day.</h2></header>
  <div class="more__grid">${[
    ['fun-days/', 'Fun days', 'Birthdays, bachelors, team building and school groups.', '#FFC83D'],
    ['deals/', 'Deals', 'Midweek CQB, Friday Fire and the Boksburg launch deal.', '#7ED957'],
    ['contact/', 'Contact & venues', 'Boksburg outdoor field, Clearwater Mall arena, calls and WhatsApp.', '#3DA5FF'],
    ['faq/', 'FAQ', 'Ages, gear, safety and what to expect on the day.', '#FF4F9A'],
  ].map(([h, t, d, c], i) => `<a class="more__card tilt" href="${root}${h}" style="--cc:${c}"><span class="more__no">0${i + 1}</span><h3>${t}</h3><p>${d}</p><span class="more__go">${icon.arrowUR}</span></a>`).join('')}</div>
</section>`;
  return page({
    root, path: '', bodyClass: 'home',
    title: 'B&T OPS | Airsoft, Paintball & Gel Blasters in Boksburg and Clearwater',
    desc: 'Airsoft CQB, outdoor paintball, gel blasters for ages 4+, Trigger Happy, laser tag, archery and axe throwing. Birthdays, bachelors and team building in Boksburg and at Clearwater Mall.',
    body: S.hero + tape(['Airsoft', 'Paintball', 'Gel blasters']) + S.intro + S.paintball + S.activities + S.specialsSec + S.steps + S.kit + S.play + tape(['Boksburg', 'Clearwater Mall', 'No experience needed', 'Gear included'], 'tape--alt') + S.venues + reviewsSec + more,
    scripts: ['home.js', 'module:hero3d.js'],
  });
}

// ---------------- INNER PAGES ----------------
const phero = (root, { label, title, lead, seed, words, trail = [] }) => `<section class="phero sec has-deco">${gel(seed, 9)}${deco(seed * 3 + 1, 'deco--a')}${deco(seed * 5 + 2, 'deco--h deco--blu')}${deco(seed * 7 + 3, 'deco--d deco--grn')}
  <div class="wrap phero__in">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="${root}">Home</a><span aria-hidden="true">/</span>${trail.map(([t, h]) => `<a href="${root}${h}">${t}</a><span aria-hidden="true">/</span>`).join('')}<span aria-current="page">${label}</span></nav>
    <h1 class="display display--xl">${title}</h1>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
  </div>
</section>` + tape(words || ['Airsoft', 'Paintball', 'Gel blasters']);

function inner({ slug, label, title, h1, lead, desc, seed, words, body, scripts = [] }) {
  const root = '../', S = sections(root);
  return page({ root, path: slug + '/', bodyClass: 'inner page-' + slug, title: `${title} | B&T OPS`, desc,
    body: phero(root, { label, title: h1, lead, seed, words }) + body(S, root), scripts });
}

const legal = (root, blocks) => `<section class="legal sec wrap"><div class="legal__body">${blocks.map(([h, t]) => `<h2>${h}</h2>${t}`).join('')}</div>
  <aside class="legal__side frost"><p class="label">Questions?</p><p>Email <a href="mailto:${site.email}">${site.email}</a> or WhatsApp the venue.</p><button class="btn btn--accent btn--sm" data-chat-open>Ask OPS</button></aside></section>`;

const contactSec = root => `<section class="contact sec wrap has-deco">
  <div class="contact__grid">${bases.map((b, i) => `<article class="contact__card frost" style="--cc:${i ? '#3DA5FF' : 'var(--accent)'}">
    <span class="venue__tag">${esc(b.kind)}</span>
    <h2 class="display display--md">${esc(b.full)}</h2>
    <p class="contact__addr">${esc(b.address)}${b.landmark ? `<br><small>${esc(b.landmark)}</small>` : ''}</p>
    <dl class="contact__dl"><div><dt>Phone</dt><dd><a href="tel:${b.tel}">${b.phone}</a></dd></div><div><dt>Email</dt><dd><a href="mailto:${site.email}">${site.email}</a></dd></div></dl>
    <div class="actions"><a class="btn btn--accent" href="${waLink(b.whatsapp, `Hi B&T OPS ${b.name}, `)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a><a class="btn btn--line" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.mapQuery)}" target="_blank" rel="noopener">${icon.pin} Directions</a></div>
  </article>`).join('')}</div>
  <div class="contact__more"><a href="${site.instagram}" target="_blank" rel="noopener">${icon.ig} ${site.instagramHandle}</a><button class="btn btn--line btn--sm" data-chat-open>Ask OPS a question</button></div>
</section>`;

const pages = [
  { slug: 'activities', label: 'Activities', title: 'Activities', h1: `${games.length} ways<br>to play.`, seed: 3, scripts: ['home.js'],
    lead: 'Airsoft, paintball, gel blasters and more across two venues. No experience needed: the team kits you out and briefs you first.',
    desc: 'Every B&T OPS activity: airsoft CQB, paintball, gel blasters, Trigger Happy, laser tag, archery, axe throwing and more, with prices.',
    body: S => S.activities + S.specialsSec + S.paintball + S.kit + S.steps + S.play },
  { slug: 'deals', label: 'Deals', title: 'Deals', h1: 'Deals worth<br>the trip.', seed: 5, scripts: ['home.js'], words: ['Deals', 'On today', 'Better value'],
    lead: 'Every deal at both venues on one page. Deals running right now are marked On today.',
    desc: 'B&T OPS deals in Boksburg and at Clearwater Mall.',
    body: () => dealsSec() },
  { slug: 'loadouts', label: 'Loadouts', title: 'Loadouts', h1: 'Pick your<br>loadout.', seed: 17, scripts: ['loadouts.js'], words: ['Loadouts', 'Packages', 'Extras'],
    lead: 'What each activity costs, the group packages and the extras. The venue confirms the final price when it confirms your booking.',
    desc: 'B&T OPS loadouts and price list: airsoft CQB, gel blasters, Trigger Happy, laser tag, archery, packages and party rooms.',
    body: (S, root) => pricesSec(root) + S.steps },
  { slug: 'fun-days', label: 'Fun days', title: 'Fun days', h1: 'Bring the<br>whole squad.', seed: 9, scripts: ['home.js'], words: ['Birthdays', 'Bachelors', 'Team building'],
    lead: 'Kids parties from age 4, bachelor days, team building and school groups, with party rooms and group packages.',
    desc: 'Fun days at B&T OPS: birthdays, bachelors, team building and school outings, with party rooms and group packages.',
    body: S => S.groups + S.specialsSec + S.steps },
  { slug: 'about', label: 'About', title: 'About', h1: 'Make it<br>your game.', seed: 15, words: ['Blades & Triggers', 'Two bases', 'Safety first'],
    lead: 'B&T OPS is the action side of Blades & Triggers: an outdoor field in Boksburg and an indoor arena at Clearwater Mall.',
    desc: 'About B&T OPS: airsoft, paintball, gel blasters and more at two venues in Boksburg and Clearwater Mall.',
    body: (S, root) => aboutSec(root) + S.steps },
  { slug: 'faq', label: 'FAQ', title: 'FAQ', h1: 'Questions?<br>Sorted.', seed: 11, words: ['Good to know', 'Safety first', 'Ask OPS'],
    lead: 'Ages, gear, safety and what to expect on the day. Still stuck? Ask OPS or WhatsApp the team.',
    desc: 'Frequently asked questions about B&T OPS: ages, gear, safety, bookings and venues.',
    body: (S, root) => S.faq + contactSec(root) },
  { slug: 'contact', label: 'Contact', title: 'Contact', h1: 'Talk to<br>the team.', seed: 13, words: ['WhatsApp', 'Call', 'Visit'],
    lead: 'WhatsApp or call the venue you want to play at. The team confirms bookings, slots and final prices.',
    desc: 'Contact B&T OPS in Boksburg and at Clearwater Mall: phone, WhatsApp, email and directions.',
    body: (S, root) => contactSec(root) + S.venues },
  { slug: 'privacy', label: 'Privacy', title: 'Privacy policy', h1: 'Privacy<br>policy.', seed: 15, words: ['POPIA', 'Your data', 'Your choice'],
    desc: 'How B&T OPS handles personal information on this website, in line with POPIA.',
    body: (S, root) => legal(root, [
      ['Who we are', `<p>${esc(site.name)} (part of ${esc(site.parent)}) runs this website. Contact: <a href="mailto:${site.email}">${site.email}</a>.</p>`],
      ['What this site collects', '<p>The site has no accounts and no database. Booking requests and the Ask OPS booking open WhatsApp with your message filled in; nothing is sent until you press send in WhatsApp, and from there it goes only to the venue you picked.</p><p>Your browser keeps a few small settings on your device: light or dark mode, the venue you last chose and whether you have seen the intro. These never leave your device.</p>'],
      ['Cookies and analytics', '<p>Necessary storage keeps the site working. Analytics only run if you accept them in the cookie banner, and you can change your mind by clearing your browser data.</p>'],
      ['Your rights under POPIA', '<p>You can ask what personal information we hold about you, ask us to correct or delete it, and object to how it is used. Email us and we will respond. You may also complain to the Information Regulator (South Africa).</p>'],
    ]) },
  { slug: 'terms', label: 'Terms', title: 'Terms of use', h1: 'Terms of<br>use.', seed: 17, words: ['Play fair', 'Play safe', 'Have fun'],
    desc: 'Terms of use for the B&T OPS website and booking requests.',
    body: (S, root) => legal(root, [
      ['Prices and specials', '<p>Prices and specials on this site come from B&T OPS and can change. The venue confirms the final price when it confirms your booking.</p>'],
      ['Booking requests', '<p>A request sent through this site or Ask OPS is not a confirmed booking until the venue team confirms it with you.</p>'],
      ['On the day', '<p>Staff supervise every game. Follow their safety briefing and instructions, keep masks on in play areas and use equipment only as issued.</p>'],
      ['Estimates', '<p>Totals shown by Ask OPS are estimates from published prices, not quotes.</p>'],
    ]) },
  { slug: 'indemnity', label: 'Indemnity', title: 'Indemnity', h1: 'Indemnity.', seed: 19, words: ['Safety first', 'Masks on', 'Staff on every game'],
    desc: 'Indemnity information for B&T OPS players.',
    body: (S, root) => legal(root, [
      ['Before you play', '<p>Every activity runs under staff supervision with safety equipment, and the team briefs every player on gear, rules and safety first.</p>'],
      ['Indemnity form', '<p>The full indemnity text will be published here once B&T OPS supplies it. Until then, ask the team at the venue or email us for a copy before your visit.</p>'],
    ]) },
];
// mute + pause buttons shared by every browser game
const ctl = p => `<div class="play__ctls"><button class="play__ctl" type="button" data-${p}-pause aria-label="Pause"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></button><button class="play__ctl" type="button" data-${p}-mute aria-pressed="false" aria-label="Turn sound off"><svg class="on" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg><svg class="off" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/><path d="M17 9l5 6M22 9l-5 6"/></svg></button></div>`;

// ---------------- Quick Draw (own page) ----------------
// ---------------- Arcade: more browser games (own pages under play/) ----------------
const arcade = [
  { id: 'quickdraw', slug: '', name: 'Quick Draw', kind: 'Reflex range', blurb: 'Thirty seconds, ten rounds a mag. Targets, steel plates and friendlies.', icon: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 1.5v4.5M12 18v4.5M1.5 12H6M18 12h4.5"/>' },
  { id: 'clear', slug: 'clear-the-room', name: 'Clear the Room', kind: 'Room clearing', op: 'cqb', opName: 'CQB',
    blurb: 'Doors open one at a time. Hostile or hostage? Decide fast.', icon: '<path d="M3 3h18v18H3z"/><path d="M3 9h3M18 9h3M9 3v3M9 18v3"/><path d="M6 9a3 3 0 013-3"/><circle cx="12" cy="13" r="2.5"/>',
    lead: 'Doors swing open one at a time. Shoot the hostiles, spare the hostages, and clear three rooms before your streak runs cold.',
    rules: ['Ring target in a doorway: shoot it before the door shuts.', 'Hostage: hold fire. Three hostage hits ends the run.', 'Clean hits in a row raise your streak multiplier.'] },
  { id: 'splat', slug: 'paint-splat-tactics', name: 'Paint Splat Tactics', kind: 'Turn-based', op: 'paintball', opName: 'paintball',
    blurb: 'Move your squad of three between cover and outlast the other team.', icon: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/><circle cx="6" cy="18" r="1.6" fill="currentColor"/><circle cx="18" cy="6" r="1.6"/>',
    lead: 'Paintball, one move at a time. Move your squad of three between cover, line up your shots and still have more players standing after ten rounds.',
    rules: ['Tap a player, then a tile to move up to 3 squares.', 'Then tap an enemy to fire. Cover lowers the hit chance.', 'Most players left after 10 rounds wins.'] },
  { id: 'glow', slug: 'glow-night', name: 'Glow Night', kind: 'In the dark', op: 'haunted-house', opName: 'Haunted House',
    blurb: 'Targets glow for a moment, then vanish. Find them with your torch.', icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    lead: 'The lights are out. Targets glow for a moment, then fade into the dark. Sweep your torch to find them before they are gone.',
    rules: ['Hit a target while it glows for the most points.', 'Faded targets show up in your torch beam.', 'Leave the glow sticks alone.'] },
  { id: 'ctf', slug: 'capture-the-flag', name: 'Capture the Flag', kind: 'Strategy', op: 'laser-tag', opName: 'Laser Tag',
    blurb: 'Place five players, pick their roles, watch the round play out.', icon: '<path d="M5 21V3M5 4h12l-3 4 3 4H5"/>',
    lead: 'A planning game, not a reflex test. Place your five players, give each a role, then watch the round play out. Best of three takes it.',
    rules: ['Place 5 players on your half and tap to change roles.', 'Runners grab the flag, guards hold, flankers support.', 'Bring their flag home to score. Best of three.'] },
];
const arcNav = (root, current) => `<nav class="arcnav" aria-label="Choose a game"><p class="arcnav__lbl">Choose a game</p><ul class="arcnav__list">${arcade.map(a => `<li><a class="arcnav__item" href="${root}play/${a.slug ? a.slug + '/' : ''}" data-arc-best="${a.id}"${a.id === current ? ' aria-current="page"' : ''}><span class="arcnav__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a.icon}</svg></span><span class="arcnav__txt"><b>${a.name}</b><small>${a.kind}<i></i></small></span></a></li>`).join('')}</ul></nav>`;
const arcadeStrip = (root, current) => `<section class="sec wrap arcade-more">
  <header class="sec-head"><p class="label">B&amp;T OPS arcade</p><h2 class="display display--lg">More games<br>to play.</h2></header>
  <div class="arcade-more__grid">${arcade.filter(a => a.id !== current).map((a, i) => `<a class="arcade-card reveal" href="${root}play/${a.slug ? a.slug + '/' : ''}"><span class="arcade-card__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a.icon}</svg></span><span class="label">${pad(i + 1)} · ${a.kind}</span><h3 class="display display--md">${a.name}</h3><p>${a.blurb}</p><span class="arcade-card__go">Play ${icon.arrow}</span></a>`).join('')}</div>
</section>`;
function arcadePage(a) {
  const root = '../../', g = games.find(x => x.id === a.op);
  const body = `<section class="play play--page sec" id="play">
  <div class="wrap">
    <header class="play__head"><p class="label">${a.kind} · B&amp;T OPS arcade</p><h1 class="display display--xl">${a.name}</h1>
      <p class="lead">${a.lead}</p></header>
    ${arcNav(root, a.id)}
    <div class="play__box" data-arcade="${a.id}">
      <div class="play__hud" data-a-hud aria-hidden="true"></div>
      <div class="play__stage" data-a-stage>
        <canvas tabindex="-1" aria-label="${a.name} game area"></canvas>
        <div class="play__screen" data-a-start>
          <p class="label">${a.kind}</p>
          <p class="play__title">${a.name}</p>
          <ul class="play__rules play__rules--list">${a.rules.map(r => `<li>${r}</li>`).join('')}</ul>
          <button class="btn btn--accent" data-a-go>Start</button>
        </div>
        <div class="play__screen" data-a-end hidden>
          <p class="label" data-a-rank></p>
          <p class="play__score" data-a-final>0</p>
          <p class="play__newbest" data-a-newbest hidden>New personal best</p>
          <p class="play__next" data-a-next></p>
          <ul class="play__stats" data-a-stats></ul>
          <div class="actions"><button class="btn btn--accent" data-a-go data-a-again>Play again</button><a class="btn btn--line" data-a-share target="_blank" rel="noopener">${icon.wa} Challenge a mate</a>${g ? `<button class="btn btn--line" data-deploy data-deploy-op="${g.id}">Book ${a.opName}</button>` : ''}</div>
        </div>
      </div>
      <p class="sr" aria-live="polite" data-a-live></p>
    </div>
  </div>
</section>`;
  const real = g ? `<section class="sec wrap realthing realthing--one">
  <header class="sec-head"><p class="label">Now do it for real</p><h2 class="display display--lg">${esc(g.name)} at ${esc(baseNames(g.bases))}.</h2></header>
  <article class="realthing__card reveal"><p class="label">${esc(g.long || g.kind)}</p><p>${esc(g.blurb || g.pitch || '')}</p><p class="realthing__price">${fromPrice(g)}</p><button class="btn btn--accent btn--sm" data-deploy data-deploy-op="${g.id}">Book ${esc(g.name)}</button></article>
</section>` : '';
  return page({
    root, path: `play/${a.slug}/`, bodyClass: 'gamepage',
    title: `${a.name}: free browser game | B&T OPS`,
    desc: `${a.name}, a free browser game from B&T OPS. ${a.blurb}`,
    body: body + arcadeStrip(root, a.id) + real, scripts: ['arcnav.js', `g-${a.id}.js`],
  });
}

function gamePage() {
  const root = '../';
  const play = `<section class="play play--page sec" id="play">
  <div class="wrap">
    <header class="play__head"><p class="label">Quick Draw · warm-up</p><h1 class="display display--xl">How fast<br>are you?</h1>
      <p class="lead">Thirty seconds and a 10-round magazine. Hit the targets before they drop, go for the centre and the steel plates, and leave the friendlies alone. Then try the real thing on the Trigger Happy range at Clearwater: ${esc(games.find(x => x.id === 'trigger-happy').price[0][0])} for ${games.find(x => x.id === 'trigger-happy').price[0][1]}.</p></header>
    ${arcNav(root, 'quickdraw')}
    <div class="play__box" data-game>
      <div class="play__hud" aria-hidden="true"><div><span>Score</span><b data-g-score>0</b></div><div><span>Time</span><b data-g-time>30.0</b></div><div><span>Combo</span><b data-g-combo>×1</b></div><div><span>Best</span><b data-g-best>0</b></div></div>
      <div class="play__stage">
        <canvas tabindex="-1" aria-label="Quick Draw game area"></canvas>
        ${ctl('g')}
        <button class="play__reload" type="button" data-g-reload aria-label="Reload"><b data-g-ammo>10</b><span>/10</span><em>Reload</em></button>
        <div class="play__screen" data-g-start>
          <p class="label">Fig. 02 · Reflex range</p>
          <p class="play__title">Quick Draw</p>
          <ul class="play__rules"><li><i class="play__ico play__ico--t"></i>Target: hit it. Centre scores most.</li><li><i class="play__ico play__ico--p"></i>Steel plate: small, 200 points.</li><li><i class="play__ico play__ico--f"></i>Friendly: don't shoot, −150.</li><li><i class="play__ico play__ico--r"></i><span>10 shots, then hit Reload<span class="play__kb"> (or R, or right-click)</span>.</span></li></ul>
          <fieldset class="play__diff"><legend class="sr">Difficulty</legend>${['easy', 'normal', 'hard'].map(d => `<label><input type="radio" name="qd-diff" value="${d}"${d === 'normal' ? ' checked' : ''}><span>${d[0].toUpperCase() + d.slice(1)}</span></label>`).join('')}</fieldset>
          <button class="btn btn--accent" data-g-go>Start round</button>
        </div>
        <div class="play__screen" data-g-pausescr hidden>
          <p class="label">Round paused</p>
          <p class="play__title">Paused</p>
          <div class="actions"><button class="btn btn--accent" data-g-resume>Resume</button><button class="btn btn--line" data-g-quit>End round</button></div>
        </div>
        <div class="play__screen" data-g-end hidden>
          <p class="label" data-g-rank>Recruit</p>
          <p class="play__score" data-g-final>0</p>
          <p class="play__newbest" data-g-newbest hidden>New personal best</p>
          <p class="play__next" data-g-next></p>
          <ul class="play__stats" data-g-stats></ul>
          <p class="play__hist" data-g-hist></p>
          <div class="actions"><button class="btn btn--accent" data-g-go data-g-again>Play again</button><a class="btn btn--line" data-g-share target="_blank" rel="noopener">${icon.wa} Challenge a mate</a><button class="btn btn--line" data-deploy data-deploy-op="trigger-happy">Book Trigger Happy</button></div>
        </div>
      </div>
      <p class="sr" aria-live="polite" data-g-live></p>
    </div>
  </div>
</section>`;
  return page({
    root, path: 'play/', bodyClass: 'gamepage',
    title: 'Quick Draw: online reflex game | B&T OPS',
    desc: 'A 30-second reflex game from B&T OPS. Hit the targets, spare the friendlies and beat your best, then try the Trigger Happy range at Clearwater Mall.',
    body: play + arcadeStrip(root, 'quickdraw'), scripts: ['arcnav.js', 'game.js'],
  });
}

// ---------------- 404 ----------------
function mia() {
  const root = site.base;
  const body = `<section class="notfound wrap">
  <p class="label">Error 404</p>
  <h1 class="display display--xl">Page not found.</h1>
  <p class="lead">This page has moved, or it is still being built. Everything you need is on the home page.</p>
  <div class="actions"><a class="btn btn--accent" href="${root}">Back to home</a><button class="btn btn--line" data-chat-open>Ask OPS a question</button></div>
</section>`;
  return page({ root, path: '404', title: 'Page not found | B&T OPS', desc: 'Page not found.', body, bodyClass: 'nf' });
}

// ---------------- data.js (client copy of the facts) ----------------
const clientData = `window.BNT=${JSON.stringify({ site, bases, games, packages, specials, extras, faqs, wear })};`;

console.log('Building B&T OPS →', OUT);
write('index.html', home());
write('404.html', mia());
write('play/index.html', gamePage());
arcade.filter(a => a.slug).forEach(a => write(`play/${a.slug}/index.html`, arcadePage(a)));
pages.forEach(pg => write(pg.slug + '/index.html', inner(pg)));
games.forEach((g, i) => write(`activities/${g.id}/index.html`, activityPage(g, i)));
write('book/index.html', bookPage());
write('assets/js/data.js', clientData);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url><url><loc>${site.url}play/</loc></url>${arcade.filter(a => a.slug).map(a => `<url><loc>${site.url}play/${a.slug}/</loc></url>`).join('')}${pages.map(pg => `<url><loc>${site.url}${pg.slug}/</loc></url>`).join('')}${games.map(g => `<url><loc>${site.url}activities/${g.id}/</loc></url>`).join('')}<url><loc>${site.url}book/</loc></url></urlset>\n`);
write('.htaccess', `ErrorDocument 404 ${site.base}404.html
<IfModule mod_alias.c>
Redirect 301 ${site.base}price-list/ ${site.base}loadouts/
Redirect 301 ${site.base}prices/ ${site.base}loadouts/
Redirect 301 ${site.base}games/ ${site.base}activities/
Redirect 301 ${site.base}summer-specials/ ${site.base}deals/
Redirect 301 ${site.base}specials/ ${site.base}deals/
Redirect 301 ${site.base}venues/ ${site.base}contact/
Redirect 301 ${site.base}parties/ ${site.base}fun-days/
Redirect 301 ${site.base}young-guns/ ${site.base}games/young-guns/
Redirect 301 ${site.base}pew-pew/ ${site.base}games/pew-pew/
Redirect 301 ${site.base}cqb/ ${site.base}games/cqb/
Redirect 301 ${site.base}green-light-red-light/ ${site.base}games/green-light-red-light/
Redirect 301 ${site.base}trigger-happy/ ${site.base}games/trigger-happy/
Redirect 301 ${site.base}boksburg/ ${site.base}bases/boksburg/
Redirect 301 ${site.base}ops-games/ ${site.base}games/
Redirect 301 ${site.base}product/bnt-ops-game/ ${site.base}book/
</IfModule>
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType font/woff2 "access plus 1 year"
ExpiresByType image/png "access plus 1 month"
ExpiresByType text/css "access plus 1 week"
ExpiresByType application/javascript "access plus 1 week"
</IfModule>
`);
write('assets/img/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0F100E"/><path d="M9 22V10h6.2c2.6 0 4 1.2 4 3.1 0 1.3-.7 2.2-1.8 2.6 1.4.4 2.3 1.4 2.3 2.9 0 2.2-1.6 3.4-4.3 3.4z" fill="#F28C28"/></svg>`);
console.log('Done.');
// old /prices/ address: send visitors to the renamed Loadouts page (backs up the .htaccess redirect)
write('prices/index.html', `<!DOCTYPE html><html lang="en-ZA"><head><meta charset="utf-8"><title>Loadouts | B&T OPS</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.url}loadouts/"><meta http-equiv="refresh" content="0; url=../loadouts/"></head><body><p><a href="../loadouts/">Go to Loadouts</a></p></body></html>\n`);
