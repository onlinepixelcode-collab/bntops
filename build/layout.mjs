import { site, bases, games, specials } from './data.mjs';
import { splat } from './splat.mjs';

export const esc = (s = '') => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const waLink = (num, text = '') => `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// ---------- Icons (line icons, 1.6 stroke) ----------
const sv = (d, s = 20, extra = '') => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
export const icon = {
  arrow: sv('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
  arrowUR: sv('<path d="M7 17L17 7M8 7h9v9"/>', 18),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>', 20),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 18),
  phone: sv('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>', 18),
  pin: sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', 18),
  mail: sv('<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.6 6.5L12 13l8.4-6.5"/>', 18),
  ig: sv('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>', 18),
  chat: sv('<path d="M4 5h16v11H9l-5 4z"/>', 20),
  send: sv('<path d="M12 19V5M6 11l6-6 6 6"/>', 18),
  mic: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', 18),
  refresh: sv('<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>', 18),
  speaker: sv('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>', 18),
  palette: sv('<path d="M12 3a9 9 0 100 18c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.8-1.6 1.7-1.6H17a4 4 0 004-4c0-4.4-4-8.1-9-8.1z"/><circle cx="7.5" cy="11" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.1" fill="currentColor"/><circle cx="15" cy="7.6" r="1.1" fill="currentColor"/>', 18),
  wa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.4a.5.5 0 000-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.2c0-.2-.2-.2-.5-.3z"/></svg>',
};

export const aiIco = `<svg class="ai-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true"><circle class="ai-ico__ring" cx="12" cy="12" r="6.2" pathLength="100"/><g class="ai-ico__br"><path d="M3 7.5V3h4.5M16.5 3H21v4.5M21 16.5V21h-4.5M7.5 21H3v-4.5"/></g><circle class="ai-ico__dot" cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`;

export const logo = (root) => `<span class="logo" role="img" aria-label="B&amp;T OPS"><i class="logo__ink" style="-webkit-mask-image:url(${root}assets/img/logo-ink.png);mask-image:url(${root}assets/img/logo-ink.png)"></i><i class="logo__or" style="-webkit-mask-image:url(${root}assets/img/logo-orange.png);mask-image:url(${root}assets/img/logo-orange.png)"></i></span>`;


export const navLinks = [
  ['Activities', 'activities/'],
  ['Deals', 'deals/'],
  ['Loadouts', 'loadouts/'],
  ['Fun Days', 'fun-days/'],
  ['About', 'about/'],
  ['Quick Draw', 'play/'],
  ['FAQ', 'faq/'],
  ['Contact', 'contact/'],
];

function header(root) {
  const links = navLinks.map(([l, h]) => `<a href="${root}${h}">${l}</a>`).join('');
  const deskLinks = navLinks.filter(([, h]) => h !== 'play/' && h !== 'faq/').map(([l, h]) => h === 'deals/' ? `<a class="hdr__deal" href="${root}${h}"><span class="hdr__dtxt">${l}</span></a>` : `<a href="${root}${h}">${l}</a>`).join('');
  return `<a class="skip" href="#main">Skip to content</a>
<header class="hdr" data-hdr>
  <div class="hdr__in wrap">
    <a class="hdr__logo" href="${root}" aria-label="B&amp;T OPS home">${logo(root)}</a>
    <nav class="hdr__nav" aria-label="Main">${deskLinks}</nav>
    <div class="hdr__tools">
      <button class="iconbtn themebtn" data-theme-toggle aria-label="Switch to light mode" title="Light / dark (auto by time of day)">
        <svg class="themebtn__sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>
        <svg class="themebtn__moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>
      </button>
      <a class="hdr__game" href="${root}play/" aria-label="Play Quick Draw, the reflex game" title="Play Quick Draw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 1.5v4.5M12 18v4.5M1.5 12H6M18 12h4.5"/></svg><span>Play</span></a>
      <a class="btn btn--accent btn--sm hdr__book" href="${root}book/">Book now</a>
      <button class="iconbtn hdr__menu" data-menu-open aria-expanded="false" aria-controls="menu" aria-label="Open menu"><span class="burger"><i></i><i></i></span></button>
    </div>
  </div>
</header>
<div class="menu" id="menu" data-menu data-lenis-prevent hidden>
  <span class="menu__splat" aria-hidden="true">${splat(77)}</span>
  <div class="menu__in wrap">
    <p class="label menu__lbl">Menu</p>
    <nav class="menu__nav" aria-label="Mobile">${[['Home', ''], ...navLinks].map(([l, h], i) => `<a href="${root}${h}" style="--i:${i}"><span class="menu__n">${String(i + 1).padStart(2, '0')}</span><span class="menu__t">${l}</span><span class="menu__go">${icon.arrowUR}</span></a>`).join('')}</nav>
    <div class="menu__cta" style="--i:9"><button class="btn btn--accent" data-deploy>Book a session</button><button class="btn btn--line menu__ask" data-chat-open><span class="ai-disc ai-disc--sm">${aiIco}</span>Ask OPS</button></div>
    <div class="menu__foot" style="--i:10">${bases.map(b => `<div class="menu__base"><span class="label">${b.name} · ${b.kind}</span><a href="tel:${b.tel}">${b.phone}</a><a class="menu__wa" href="${waLink(b.whatsapp, `Hi B&T OPS ${b.name}, `)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a></div>`).join('')}</div>
    <a class="menu__ig" href="${site.instagram}" target="_blank" rel="noopener" style="--i:11">${icon.ig} ${site.instagramHandle}</a>
  </div>
</div>`;
}

function footer(root) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekly = specials.filter(x => x.days.length < 7);
  // radar: place both venues by their real coordinates around the midpoint between them
  const mid = { lat: bases.reduce((t, b) => t + b.lat, 0) / bases.length, lng: bases.reduce((t, b) => t + b.lng, 0) / bases.length };
  const span = Math.max(...bases.map(b => Math.abs(b.lng - mid.lng)), .01), R = 38 / span;
  const blips = bases.map(b => { const x = (b.lng - mid.lng) * R, y = -(b.lat - mid.lat) * R; const ang = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; return { ...b, x: 60 + x, y: 60 + y, ang }; });
  const km = (() => { const [p, q] = bases, toR = d => d * Math.PI / 180, dLat = toR(q.lat - p.lat), dLng = toR(q.lng - p.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(p.lat)) * Math.cos(toR(q.lat)) * Math.sin(dLng / 2) ** 2; return Math.round(6371 * 2 * Math.asin(Math.sqrt(h))); })();
  return `<footer class="ftr">
  <section class="fsign wrap" aria-label="Follow B&T OPS">
    <p class="fsign__eyebrow"><span class="fsign__dot" aria-hidden="true"></span>Comms open</p>
    <h2 class="fsign__h"><span class="fsign__l">See you</span><span class="fsign__l fsign__l--r">on the field</span></h2>
    <div class="fsign__row">
      <a class="fsign__ig" href="${site.instagram}" target="_blank" rel="noopener"><span class="fsign__igic">${icon.ig}</span><span><small>Follow for games, events and offers</small><b>${site.instagramHandle}</b></span><span class="fsign__go" aria-hidden="true">${icon.arrow}</span></a>
      <a class="btn btn--line" href="${root}book/">Book a session</a>
    </div>
  </section>
  <div class="ftr__in wrap">
    <p class="ftr__big" aria-label="Make it your game."><span class="ftr__track" data-ftr-mq aria-hidden="true"><span class="ftr__set"><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Airsoft<i class="ftr__sq"></i></span><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Paintball<i class="ftr__sq"></i></span><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Gel blasters<i class="ftr__sq"></i></span></span><span class="ftr__set"><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Airsoft<i class="ftr__sq"></i></span><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Paintball<i class="ftr__sq"></i></span><span class="ftr__mi">Make it your game<i class="ftr__sq"></i></span><span class="ftr__mi ftr__mi--o">Gel blasters<i class="ftr__sq"></i></span></span></span></p>
    <div class="ftr__grid">
      <div class="ftr__col"><h4>Explore</h4><ul><li><a href="${root}activities/">Activities</a></li><li><a href="${root}deals/">Deals</a></li><li><a href="${root}loadouts/">Loadouts</a></li><li><a href="${root}fun-days/">Fun days</a></li><li><a href="${root}about/">About</a></li><li><a href="${root}play/">Quick Draw</a></li></ul></div>
      <div class="ftr__col"><h4>Help</h4><ul><li><button data-deploy>Book a session</button></li><li><button data-chat-open>Ask OPS</button></li><li><a href="${root}faq/">FAQ</a></li><li><a href="${root}contact/">Contact</a></li><li><a href="${root}activities/#kit">Gear &amp; safety</a></li></ul></div>
      <div class="ftr__col"><h4>Legal</h4><ul><li><a href="${root}privacy/">Privacy</a></li><li><a href="${root}terms/">Terms</a></li><li><a href="${root}indemnity/">Indemnity</a></li></ul></div>
      <div class="ftr__col ftr__comms"><h4>Comms</h4>
        ${bases.map(b => `<div class="ftr__base"><span class="ftr__bn"><i class="ftr__bdot"></i>${b.name} · ${b.kind}</span><a href="tel:${b.tel}">${b.phone}</a><a class="ftr__wa" href="${waLink(b.whatsapp, `Hi B&T OPS ${b.name}, `)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a></div>`).join('')}
        <a class="ftr__line" href="mailto:${site.email}">${icon.mail} ${site.email}</a>
        <a class="ftr__line" href="${site.instagram}" target="_blank" rel="noopener">${icon.ig} ${site.instagramHandle}</a>
      </div>
      <div class="ftr__col ftr__radar"><h4>Live radar</h4>
        <div class="radar frost" data-radar style="--sweep:4.8s">
          <div class="radar__scope">
            <span class="radar__sweep" aria-hidden="true"></span>
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="57"/><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="22"/><path d="M60 3v114M3 60h114"/>
              <path class="radar__link" d="M${blips[0].x.toFixed(1)} ${blips[0].y.toFixed(1)}L${blips[1].x.toFixed(1)} ${blips[1].y.toFixed(1)}"/></svg>
            ${blips.map(b => `<a class="radar__blip" href="${root}contact/" data-blip="${b.id}" style="left:${(b.x / 1.2).toFixed(1)}%;top:${(b.y / 1.2).toFixed(1)}%;--dl:${(b.ang / 360 * 4.8).toFixed(2)}s" aria-label="${b.name}: ${esc(b.kind)}, ${b.phone}"><i></i><b>${b.name[0]}</b></a>`).join('')}
          </div>
          <div class="radar__read" aria-live="polite">
            <p class="radar__row"><span>Local time</span><b data-sast-clock>--:--</b></p>
            <p class="radar__row"><span>Between bases</span><b>≈ ${km} km</b></p>
            <p class="radar__row radar__focus" data-radar-focus><span>Target</span><b>Hover a base</b></p>
          </div>
        </div>
      </div>
    </div>
    <div class="ftr__acts"><span class="ftr__actl">Activities</span>${games.map(g => `<a href="${root}activities/${g.id}/">${esc(g.name)}</a>`).join('')}</div>
    <div class="fw" data-week>
      <div class="fw__top"><span class="fw__l">Weekly deals · Clearwater Mall</span><span class="fw__s" data-week-status><i></i><em>This week</em></span></div>
      <div class="fw__days">${days.map((d, i) => { const on = weekly.filter(x => x.days.includes(i)); return `<div class="fw__d${on.length ? '' : ' off'}" data-day="${i}"><span>${d}</span><b>${on.length ? on.map(x => esc(x.title)).join(' + ') : 'Standard prices'}</b>${on.length ? `<small>${on.map(x => `${x.price} ${esc(x.per)}`).join(' · ')}</small>` : ''}</div>`; }).join('')}</div>
    </div>
    <div class="ftr__bar">
      <span>© ${new Date().getFullYear()} B&amp;T OPS · ${esc(site.parent)}</span>
      <span class="ftr__grid-ref">GRID REF: ${site.gridRef}</span>
      <button class="ftr__top" data-top>Back to top <span aria-hidden="true">↑</span></button>
    </div>
  </div>
  <div class="ftr__made"><a class="ftr__pill" href="${site.pixelcode}" target="_blank" rel="noopener" aria-label="Made with love by Pixel Code (opens in a new tab)"><span>Made with</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg><span>by</span><b>Pixel Code</b><span class="ftr__arr" aria-hidden="true">↗</span></a></div>
</footer>`;
}

function mbar(root) {
  return `<nav class="mbar" aria-label="Quick">
  <a href="${root}" data-mb="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5L12 4l8 6.5V20h-5.5v-6h-5v6H4z"/></svg><span>Home</span></a>
  <a href="${root}activities/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg><span>Play</span></a>
  <button type="button" class="mbar__ai" data-chat-open aria-label="Open Ask OPS"><span class="ai-disc">${aiIco}</span><span>Ask OPS</span></button>
  <button type="button" data-deploy><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 14.5l2 2 4-4"/></svg><span>Book</span></button>
  <a class="mbar__wa" href="${waLink(bases[0].whatsapp, 'Hi B&T OPS, ')}" target="_blank" rel="noopener" data-mb-wa>${icon.wa.replace('width="18" height="18" ', '')}<span>WhatsApp</span></a>
</nav>`;
}

function chat() {
  return `<button class="chatbtn comms-btn" data-chat-open aria-controls="chat" aria-expanded="false" aria-label="Open Ask OPS"><span class="ai-disc">${aiIco}</span><span>Ask OPS</span></button>
<div class="chatbubble" data-chat-bubble hidden>
  <span class="ai-disc ai-disc--sm" aria-hidden="true">${aiIco}</span>
  <button class="chatbubble__txt" data-chat-open><b>Hey, let's play!</b><span>Want me to book you a game? It takes a minute.</span></button>
  <button class="x" data-bubble-close aria-label="Dismiss">${icon.close}</button>
  <div class="chatbubble__go"><button class="chip" data-chat-open data-chat-prompt="Book for me">Book for me</button><button class="chip" data-chat-open data-chat-prompt="Today's deals">Deals</button></div>
</div>
<section class="chat" id="chat" data-chat hidden aria-label="Ask OPS">
  <header class="chat__head"><div class="chat__who"><span class="ai-disc ai-disc--sm">${aiIco}</span><b>Ask OPS</b></div>
    <div class="chat__tools">
      <button class="iconbtn chat__voice" data-chat-speak aria-pressed="false" aria-label="Read replies out loud" title="Read replies out loud">${icon.speaker}</button>
      <a class="iconbtn chat__wa" data-chat-wa href="#" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" title="WhatsApp the team">${icon.wa}</a>
      <button class="iconbtn" data-chat-clear aria-label="Start a new chat" title="New chat">${icon.refresh}</button>
      <button class="iconbtn" data-chat-close aria-label="Close chat">${icon.close}</button>
    </div></header>
  <div class="chat__log" data-chat-log data-lenis-prevent role="log" aria-live="polite"></div>
  <div class="chat__chips" data-chat-chips></div>
  <form class="chat__form" data-chat-form>
    <label class="sr" for="chat-in">Message</label>
    <textarea id="chat-in" rows="1" autocomplete="off" placeholder="Ask anything, or say “book for me”"></textarea>
    <button type="button" class="chat__mic" data-chat-mic aria-label="Speak your message" title="Speak" hidden>${icon.mic}</button>
    <button type="submit" class="chat__send" data-chat-send aria-label="Send" disabled>${icon.send}</button>
  </form>
</section>`;
}

function deployDrawer() {
  return `<div class="drawer" data-drawer hidden>
  <div class="drawer__scrim" data-drawer-close></div>
  <section class="drawer__panel" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby="deploy-t">
    <header class="drawer__head"><p class="label">Booking request</p><button class="iconbtn" data-drawer-close aria-label="Close">${icon.close}</button></header>
    <h2 id="deploy-t" class="display display--md">Book a session</h2>
    <form class="deploy" data-deploy-form>
      <fieldset><legend class="label">Venue</legend><div class="seg">${bases.map((b, i) => `<label><input type="radio" name="base" value="${b.id}" ${i ? '' : 'checked'}><span><b>${b.name}</b><small>${b.kind}</small></span></label>`).join('')}</div></fieldset>
      <fieldset><legend class="label">Activity or package</legend><select name="op" data-deploy-ops></select></fieldset>
      <fieldset class="row2"><div><legend class="label">Group size</legend><input name="squad" type="number" min="1" max="200" value="4" inputmode="numeric" aria-label="Group size"></div>
      <div><legend class="label">Preferred date</legend><input name="date" type="date" aria-label="Preferred date"></div></fieldset>
      <fieldset><legend class="label">Your name</legend><input name="name" autocomplete="name" placeholder="Name and surname" aria-label="Your name"></fieldset>
      <p class="deploy__note">Your request opens in WhatsApp, addressed to the venue you picked. The team confirms availability and the final price.</p>
      <button class="btn btn--accent btn--block" type="submit">${icon.wa} Send on WhatsApp</button>
    </form>
  </section>
</div>`;
}

const V = Date.now().toString(36); // cache-buster, new on every build
export function page({ root, path = '', title, desc, body, bodyClass = '', scripts = [], schema = [], image = 'assets/img/field.jpg' }) {
  const canonical = site.url + path;
  const baseSchema = bases.map(b => ({
    '@context': 'https://schema.org', '@type': ['SportsActivityLocation', 'LocalBusiness'], name: b.full, url: site.url,
    telephone: b.tel, email: site.email, parentOrganization: { '@type': 'Organization', name: site.parent },
    address: { '@type': 'PostalAddress', streetAddress: b.address, addressRegion: 'Gauteng', addressCountry: 'ZA' },
    geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng }, sameAs: [site.instagram],
  }));
  return `<!DOCTYPE html>
<html lang="en-ZA" class="no-js" data-theme="dark" data-accent="blaze">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${site.url}${image}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F100E">
<link rel="icon" href="${root}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${root}assets/fonts/big-shoulders-stencil-display-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}assets/fonts/jetbrains-mono-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}assets/fonts/barlow-400.woff2" as="font" type="font/woff2" crossorigin>
<script>(function(){var d=document.documentElement;d.classList.remove('no-js');d.classList.add('js');var h=new Date().getHours();d.dataset.theme=(h>=6&&h<18)?'light':'dark';try{var t=localStorage.getItem('bnt-mode');if(t==='light'||t==='dark')d.dataset.theme=t;}catch(e){}if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduced');try{if(sessionStorage.getItem('bnt-seen'))d.classList.add('seen');sessionStorage.setItem('bnt-seen','1')}catch(e){}})();</script>
<link rel="stylesheet" href="${root}assets/fonts/fonts.css">
<link rel="stylesheet" href="${root}assets/css/main.css?v=${V}">
${[...baseSchema, ...schema].map(s => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>
<body class="${bodyClass}" data-root="${root}">
<div class="loader" data-loader aria-hidden="true">
  <div class="loader__grid"></div>
  <div class="loader__stage">
    <svg class="loader__ret" viewBox="0 0 200 200" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="78" stroke-width="1.5" stroke-dasharray="8 6"/><circle cx="100" cy="100" r="52" stroke-width="2"/><path d="M100 4v40M100 156v40M4 100h40M156 100h40" stroke-width="2.5"/><path d="M40 40l14 14M160 40l-14 14M40 160l14-14M160 160l-14-14" stroke-width="1.5" opacity=".6"/></svg>
    <div class="loader__burst">${[['var(--accent)', 9, 0, 0, 1], ['#FFC83D', 17, -120, -70, .45], ['#FF4F9A', 23, 130, -40, .4], ['#3DA5FF', 29, -90, 90, .35], ['#7ED957', 31, 110, 100, .38]].map(([c, sd, x, y, sc]) => `<span style="--c:${c};--x:${x}px;--y:${y}px;--s:${sc}">${splat(sd, { drips: sc === 1 })}</span>`).join('')}</div>
    <img class="loader__logo" src="${root}assets/img/logo.png" alt="" width="872" height="260">
    <p class="loader__pct" data-loader-pct>00</p>
  </div>
  <p class="loader__line"><span>Airsoft</span><i></i><span>Paintball</span><i></i><span>Gel blasters</span></p>
  <p class="loader__stat"><span data-loader-msg>Locking on</span><span class="loader__dots"><i></i><i></i><i></i></span></p>
</div>
${header(root)}
<main id="main">
${body}
</main>
${footer(root)}
${chat()}
${mbar(root)}
${deployDrawer()}
<div class="cookie" data-cookie hidden><p>We use necessary cookies to run this site, and analytics only with your OK (POPIA). <a href="${root}privacy/">Privacy policy</a></p><div><button class="btn btn--line btn--sm" data-cookie-btn="necessary">Necessary only</button><button class="btn btn--accent btn--sm" data-cookie-btn="all">Accept all</button></div></div>
<script src="${root}assets/vendor/lenis.min.js" defer></script>
<script src="${root}assets/js/data.js?v=${V}" defer></script>
<script src="${root}assets/js/app.js?v=${V}" defer></script>
<script src="${root}assets/js/motion.js?v=${V}" defer></script>
<script src="${root}assets/js/fx.js?v=${V}" defer></script>
<script src="${root}assets/js/chat.js?v=${V}" defer></script>
${scripts.map(s => s.startsWith('module:') ? `<script type="module" src="${root}assets/js/${s.slice(7)}?v=${V}"></script>` : `<script src="${root}assets/js/${s}?v=${V}" defer></script>`).join('\n')}
</body>
</html>`;
}
