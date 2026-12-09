/* B&T OPS — OPS COMMANDER. Local guided assistant that answers only from window.BNT.
   To connect a language model, set window.BNT_AI_ENDPOINT to a server URL that accepts
   POST { message, history, context } and returns { reply } (plain text). Keys stay on that server. */
(function () {
  'use strict';
  const D = window.BNT, App = window.BNTApp || {};
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const chat = $('[data-chat]'); if (!chat) return;
  const log = $('[data-chat-log]', chat), form = $('[data-chat-form]', chat), input = $('textarea', form), chips = $('[data-chat-chips]', chat);
  const send = $('[data-chat-send]', chat), mic = $('[data-chat-mic]', chat), spk = $('[data-chat-speak]', chat), waBtn = $('[data-chat-wa]', chat);
  const openers = $$('[data-chat-open]'), bubble = $('[data-chat-bubble]');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let history = [], plan = null, bk = null, speak = false;
  const base = () => (App.base ? App.base() : D.bases[0]);
  const wa = (b, text) => `https://wa.me/${b.whatsapp}?text=${encodeURIComponent(text)}`;

  function open(prompt) {
    chat.hidden = false; document.body.classList.add('chat-open'); openers.forEach(b => b.setAttribute('aria-expanded', 'true')); if (bubble) bubble.hidden = true;
    App.sound && App.sound('squelch'); App.lenis && App.lenis.stop();
    if (!log.children.length) greet();
    if (prompt) handle(prompt); else setTimeout(() => input.focus(), 60);
    try { sessionStorage.setItem('bnt-chat-seen', '1'); } catch (e) { }
  }
  function close() { chat.hidden = true; document.body.classList.remove('chat-open'); openers.forEach(b => b.setAttribute('aria-expanded', 'false')); App.lenis && App.lenis.start(); ($('.comms-btn')||document.body).focus(); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-chat-open]'); if (b) { e.preventDefault(); open(b.dataset.chatPrompt); } });
  $('[data-chat-close]', chat).addEventListener('click', close);
  chat.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  $('[data-chat-clear]', chat).addEventListener('click', () => { log.innerHTML = ''; history = []; plan = null; bk = null; greet(); });
  const setWa = () => { const b = base(); waBtn.href = wa(b, `Hi B&T OPS ${b.name}! `); };
  setWa(); waBtn.addEventListener('click', setWa);

  /* ---------- message box: grows with the text, Enter sends, Shift+Enter is a new line ---------- */
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; send.disabled = !input.value.trim(); };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });

  /* ---------- voice: speak your message, and have replies read out ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    mic.hidden = false;
    let rec = null;
    mic.addEventListener('click', () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'en-ZA'; rec.interimResults = true; rec.maxAlternatives = 1;
      chat.classList.add('is-listening'); mic.setAttribute('aria-pressed', 'true'); input.placeholder = 'Listening…';
      rec.onresult = e => { input.value = [...e.results].map(r => r[0].transcript).join(''); grow(); if (e.results[e.results.length - 1].isFinal) { rec.stop(); setTimeout(() => form.requestSubmit(), 250); } };
      rec.onend = rec.onerror = () => { rec = null; chat.classList.remove('is-listening'); mic.setAttribute('aria-pressed', 'false'); input.placeholder = 'Ask anything, or say “book for me”'; };
      rec.start();
    });
  }
  if ('speechSynthesis' in window) {
    spk.addEventListener('click', () => { speak = !speak; spk.setAttribute('aria-pressed', String(speak)); if (!speak) speechSynthesis.cancel(); else talk('Voice replies on.'); });
  } else spk.hidden = true;
  function talk(text) {
    if (!speak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/B&T/g, 'B and T').replace(/\bR(\d)/g, '$1 rand ').slice(0, 400));
    const v = speechSynthesis.getVoices().find(v => /en-(ZA|GB)/.test(v.lang)) || speechSynthesis.getVoices().find(v => v.lang.startsWith('en'));
    if (v) u.voice = v; u.rate = 1.04; speechSynthesis.speak(u);
  }
  const bClose = $('[data-bubble-close]'); bClose && bClose.addEventListener('click', () => bubble.hidden = true);
  let seen = false; try { seen = !!sessionStorage.getItem('bnt-chat-seen'); } catch (e) { }
  if (!seen && bubble) setTimeout(() => { if (chat.hidden && !document.body.classList.contains('menu-open') && !document.querySelector('[data-game]')) { bubble.hidden = false; App.sound && App.sound('ping'); } }, 6000);

  function say(html, who = 'bot') {
    const m = document.createElement('div'); m.className = 'msg msg--' + who;
    m.innerHTML = who === 'bot' ? `<div class="msg__body">${html}</div><span class="msg__time">${new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}</span>` : `<div class="msg__body">${esc(html)}</div>`;
    log.appendChild(m); log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
    if (who === 'bot') talk(m.querySelector('.msg__body').textContent);
    history.push({ who, text: m.textContent });
  }
  function setChips(list) { chips.innerHTML = list.map(c => `<button class="chip" type="button">${esc(c)}</button>`).join(''); }
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) handle(b.textContent); });
  const defaultChips = ['Book for me', 'Prices', "Today's deals", 'Where are you?', 'Is it safe for kids?'];
  function greet() { say(`Hey, let's play! 👋 I can book a game for you, or answer questions about activities, prices, deals and directions. Type, tap or talk.`); setChips(defaultChips); }

  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ''; grow(); handle(v); });

  async function handle(text) {
    say(text, 'me');
    chat.classList.add('is-typing');
    let reply = null;
    if (window.BNT_AI_ENDPOINT) {
      try {
        const r = await fetch(window.BNT_AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history, context: { base: base().id, data: D } }) });
        if (r.ok) { const j = await r.json(); if (j.reply) reply = esc(j.reply).replace(/\n/g, '<br>'); }
      } catch (e) { }
    }
    setTimeout(() => { chat.classList.remove('is-typing'); if (reply) say(reply); else answer(text); }, 450 + Math.random() * 400);
  }

  const has = (t, ...w) => w.some(x => t.includes(x));
  const gameIn = t => D.games.find(g => t.includes(g.name.toLowerCase()) || t.includes(g.id.replace(/-/g, ' ')) || (g.id === 'young-guns' && has(t, 'gel', 'young gun')) || (g.id === 'laser-tag' && has(t, 'laser', 'shock')) || (g.id === 'ninja-room' && has(t, 'ninja', 'star', 'knife', 'knives')) || (g.id === 'axe-throwing' && t.includes('axe')) || (g.id === 'haunted-house' && has(t, 'haunted', 'glow')) || (g.id === 'green-light-red-light' && has(t, 'red light', 'green light', 'squid')) || (g.id === 'pew-pew' && has(t, 'range', 'pew')) || (g.id === 'cqb' && has(t, 'cqb', 'airsoft', 'close quarter')));
  const priceCard = g => `<b>${esc(g.name)}</b> (${g.bases.map(id => D.bases.find(b => b.id === id).name).join(' / ')})<ul>${g.price.map(p => `<li>${esc(p[0])}: <b>${esc(p[1])}</b></li>`).join('')}</ul>${g.conflict ? '<small>Prices are being confirmed with the venue.</small>' : ''}`;
  const handoff = (summary) => { const b = base(); return `<div class="msg-actions"><a class="btn btn--ghost" href="${wa(b, `Hi B&T OPS ${b.name}! ${summary}`)}" target="_blank" rel="noopener">TALK TO THE TEAM</a></div>`; };

  function answer(raw) {
    const t = raw.toLowerCase();
    if (bk && bk.step === 'done') bk = null;
    if (bk) return bookStep(t, raw);
    if (plan && plan.step) return planStep(t, raw);
    if (has(t, 'book for me', 'book me', 'make a booking', 'book a', 'i want to book', 'can you book', 'book now', 'reserve')) return startBook(gameIn(t));

    if (has(t, 'modify', 'mod ', 'upgrade', 'fps', 'hop-up', 'hop up', 'spring', 'real gun', 'take home', 'outside the venue', 'hurt', 'without mask', 'no mask')) {
      say(`I can't help with that one. For everyone's safety, equipment stays as issued and is only used inside the venue under staff supervision, with masks on. Ask the team on the day about the rules of each game.`);
      return setChips(defaultChips);
    }
    if (has(t, 'sawubona', 'yebo', 'ngiyabonga', 'dumela', 'ke kopa', 'goeie', 'dankie', 'asseblief', 'hoeveel')) {
      say(`Ek help graag / Ngiyajabula ukusiza. Full Afrikaans, isiZulu and Sesotho replies switch on when the live AI is connected. For now I'll answer in English, or the team can help you in your language on WhatsApp.${handoff('I would like help in my language.')}`);
      return;
    }
    if (has(t, 'birthday', 'party', 'plan', 'bachelor', 'team build', 'school', 'corporate', 'group')) {
      plan = { step: 'who', who: has(t, 'bachelor') ? 'Bachelors' : has(t, 'team', 'corporate') ? 'Team building' : has(t, 'school') ? 'School outing' : has(t, 'birthday', 'party') ? 'Birthday' : null };
      if (plan.who) { plan.step = 'size'; say(`${plan.who}, nice. How many people are coming?`); return setChips(['6', '10', '12', '20', '30']); }
      say('Who is deploying?'); return setChips(['Kids birthday', 'Adult birthday', 'Bachelors', 'Team building', 'School outing', 'Just for fun']);
    }
    if (has(t, 'special', 'deal', 'today', 'discount', 'promo')) {
      const dayIdx = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }, s = App.sast ? App.sast() : { weekday: 'Mon', hour: '12', minute: '00' };
      const d = dayIdx[s.weekday], now = s.hour + ':' + s.minute;
      const act = D.specials.filter(x => x.days.length < 7 && x.days.includes(d) && (!x.from || now >= x.from));
      const always = D.specials.filter(x => x.days.length === 7);
      say(`${act.length ? `<b>Active today:</b><ul>${act.map(x => `<li>${esc(x.title)} (${D.bases.find(b => b.id === x.base).name}): ${x.price} ${esc(x.per)}. ${esc(x.detail)}</li>`).join('')}</ul>` : 'No day-specific special is running right now.'}<b>Always on:</b><ul>${always.map(x => `<li>${esc(x.title)}: ${x.was ? `<s>${x.was}</s> ` : ''}${x.price} ${esc(x.per)}</li>`).join('')}</ul>`);
      return setChips(['Book now', 'Prices']);
    }
    const g = gameIn(t);
    if (g) { say(`${priceCard(g)}<p>${esc(g.pitch)}</p>`); return setChips([`Book ${g.name}`, 'Prices', "Today's deals"]); }
    if (has(t, 'price', 'cost', 'how much', 'rate', 'package')) {
      say(`Here's the armoury, per game:<ul>${D.games.map(x => `<li>${esc(x.name)}: <b>${x.from ? 'from R' + x.from : 'on request'}</b></li>`).join('')}</ul><b>Packages:</b><ul>${D.packages.map(p => `<li>${esc(p.name)}: ${p.was ? `<s>${p.was}</s> ` : ''}<b>${p.price}</b> ${esc(p.per)} (${p.time})</li>`).join('')}</ul>Ask me about any game for the full price list.`);
      return setChips(['CQB', 'Young Guns', 'Paintball', 'Package 1', 'Adrenaline Rush']);
    }
    const p = D.packages.find(x => t.includes(x.name.toLowerCase()) || t.includes(x.id.replace(/-/g, ' ')));
    if (p) { say(`<b>${esc(p.name)}</b>: ${p.was ? `<s>${p.was}</s> ` : ''}<b>${p.price}</b> ${esc(p.per)}, ${p.time}<ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${p.perk ? esc(p.perk) : ''}<div class="msg-actions"><button class="btn btn--primary" data-deploy data-deploy-op="${p.id}">DEPLOY</button></div>`); return; }
    if (has(t, 'where', 'address', 'direction', 'location', 'map', 'find you')) {
      say(D.bases.map(b => `<b>${esc(b.full)}</b><br>${esc(b.address)}<br><small>${esc(b.landmark)}</small><br><a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.mapQuery)}" target="_blank" rel="noopener">Directions</a> · <a href="tel:${b.tel}">${b.phone}</a>`).join('<br><br>'));
      return setChips(['Opening hours', 'Book now', 'Prices']);
    }
    if (has(t, 'hour', 'open', 'close', 'time')) { say(`Opening hours aren't published yet, so I won't guess. Call or WhatsApp the base before you come: Boksburg ${D.bases[0].phone}, Clearwater ${D.bases[1].phone}.${handoff('What are your opening hours?')}`); return; }
    if (has(t, 'safe', 'kid', 'child', 'age', 'young', 'old')) { say(`Young Guns gel blasting is made for kids from <b>4 years old</b>: water-based gel pellets, ±250 shots for R50. Every activity runs under staff supervision with safety equipment, and the team briefs every player on gear, rules and safety first. Age limits for the other games are being confirmed with the venue, so check with the team for your group.${handoff('What are the age limits for each activity?')}`); return setChips(['Young Guns', 'Prices']); }
    if (has(t, 'wear', 'shoes', 'clothes', 'bring')) { say(`Wear clothes you can move in. The exact dress code is being confirmed with the venue, so ask the team when you book.${handoff('What should we wear?')}`); return; }
    if (has(t, 'book', 'slot')) return startBook(gameIn(t));
    if (has(t, 'locker')) { const l = D.extras.find(x => x.id === 'locker'); say(`Lockers: ${l.price} ${l.per}.`); return; }
    if (has(t, 'human', 'person', 'team', 'call', 'whatsapp', 'contact', 'phone', 'email')) { say(`Here's the team:<br>Boksburg: <a href="tel:${D.bases[0].tel}">${D.bases[0].phone}</a><br>Clearwater: <a href="tel:${D.bases[1].tel}">${D.bases[1].phone}</a><br>Email: <a href="mailto:${D.site.email}">${D.site.email}</a>${handoff('I have a question: ' + raw)}`); return; }
    if (/\b(hi|hello|hey|howzit|morning)\b/.test(t)) { say('Comms check: loud and clear. What can I help you plan?'); return setChips(defaultChips); }
    say(`I don't have that information, and I won't guess. The team can answer it on WhatsApp.${handoff(raw)}`);
    setChips(defaultChips);
  }

  // ---------- booking in the chat: activity → venue → group → day → time → name → send ----------
  const fmtDay = d => d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
  function startBook(g) {
    bk = { step: 'act' };
    if (g) { bk.op = g; return nextBook(); }
    say(`Let's get you booked. What do you want to play?`);
    setChips(D.games.map(x => x.name).concat(D.packages.filter(p => ['package-1', 'package-2', 'adrenaline-rush'].includes(p.id)).map(p => p.name)));
  }
  function nextBook() {
    if (!bk.op) { bk.step = 'act'; say('What do you want to play?'); return setChips(D.games.map(x => x.name)); }
    if (!bk.base) {
      const ids = bk.op.bases || [bk.op.base];
      if (ids.length === 1) bk.base = D.bases.find(b => b.id === ids[0]);
      else { bk.step = 'base'; say(`${esc(bk.op.name)}, nice choice. Which venue?`); return setChips(ids.map(id => { const b = D.bases.find(x => x.id === id); return `${b.name} (${b.kind.toLowerCase()})`; })); }
    }
    if (!bk.size) { bk.step = 'size'; say(`${esc(bk.op.name)} at ${esc(bk.base.name)}. How many players?`); return setChips(['1', '2', '4', '6', '10', '15+']); }
    if (!bk.day) {
      bk.step = 'day'; const d = new Date(), days = [0, 1, 2, 3, 4, 5].map(i => { const x = new Date(d); x.setDate(d.getDate() + i); return x; });
      say('Which day suits you?<div class="msg-actions"><input type="date" class="chat__date" data-chat-date aria-label="Pick a date"></div>');
      return setChips(['Today', 'Tomorrow', ...days.slice(2).map(fmtDay)]);
    }
    if (!bk.time) { bk.step = 'time'; say('Roughly what time?'); return setChips(['Morning', 'Midday', 'Afternoon', 'Evening', 'Any time']); }
    if (!bk.name) { bk.step = 'name'; say('Last one: what name should the booking be under?<br><small>Only used for this booking request.</small>'); return setChips([]); }
    return confirmBook();
  }
  function bookStep(t, raw) {
    const num = parseInt(t.replace(/\D+/g, ' ').trim().split(' ')[0], 10);
    if (has(t, 'cancel', 'stop', 'never mind', 'nevermind')) { bk = null; say('No problem, booking cancelled. Anything else?'); return setChips(defaultChips); }
    if (bk.step === 'act') { const g = gameIn(t) || D.games.find(x => t.includes(x.name.toLowerCase())) || D.packages.find(x => t.includes(x.name.toLowerCase())); if (!g) { say("I didn't catch the activity. Tap one below."); return; } bk.op = g; }
    else if (bk.step === 'base') { bk.base = D.bases.find(b => t.includes(b.name.toLowerCase()) || t.includes(b.id)) || (has(t, 'out', 'boks') ? D.bases[0] : has(t, 'in', 'clear', 'mall') ? D.bases[1] : null); if (!bk.base) { say('Boksburg or Clearwater?'); return; } }
    else if (bk.step === 'size') { if (!num) { say('How many players? A number is fine.'); return; } bk.size = t.includes('+') ? num + '+' : num; }
    else if (bk.step === 'day') {
      const d = new Date();
      if (t.includes('today')) bk.day = fmtDay(d);
      else if (t.includes('tomorrow')) { d.setDate(d.getDate() + 1); bk.day = fmtDay(d); }
      else bk.day = raw.trim();
    }
    else if (bk.step === 'time') bk.time = raw.trim();
    else if (bk.step === 'name') { if (raw.trim().length < 2) { say('What name should we use?'); return; } bk.name = raw.trim().slice(0, 60); }
    nextBook();
  }
  function confirmBook() {
    const b = bk.base, est = bk.op.unit ? (typeof bk.size === 'number' ? `R${bk.op.unit * bk.size}` : '') : bk.op.from ? `from R${bk.op.from} per player` : '';
    const lines = `BOOKING REQUEST\nActivity: ${bk.op.name}\nVenue: ${b.name}\nPlayers: ${bk.size}\nDay: ${bk.day}\nTime: ${bk.time}\nName: ${bk.name}`;
    say(`Here's your booking. Send it and the ${esc(b.name)} team confirms the slot and final price on WhatsApp.<div class="brief">${esc(lines).replace(/\n/g, '<br>')}${est ? `<br>Estimate: ${est}` : ''}</div><div class="msg-actions"><a class="btn btn--accent" data-book-send href="${wa(b, lines)}" target="_blank" rel="noopener">${document.querySelector('.chat__wa').innerHTML} Send booking</a><button class="btn btn--ghost" type="button" data-book-edit>Change something</button></div>`);
    setChips(['Prices', "Today's deals", 'Where are you?']);
    bk = { done: true, ...bk, step: 'done' };
  }
  log.addEventListener('change', e => { if (e.target.matches('[data-chat-date]') && e.target.value && bk && bk.step === 'day') { const d = new Date(e.target.value + 'T12:00'); handle(fmtDay(d)); } });
  log.addEventListener('click', e => {
    if (e.target.closest('[data-book-send]')) { bk = null; setTimeout(() => say(`Sent to WhatsApp. Once you hit send there, the team will confirm. See you on the field! 🎯`), 600); }
    if (e.target.closest('[data-book-edit]') && bk) { const keep = bk.op; bk = { step: 'act', op: keep }; nextBook(); }
  });

  // ---------- Mission brief planner ----------
  function planStep(t, raw) {
    const num = parseInt(t.replace(/\D+/g, ' ').trim().split(' ')[0], 10);
    if (plan.step === 'who') { plan.who = raw.replace(/[^\w\s]/g, '').trim(); plan.step = 'size'; say('How many people are coming?'); return setChips(['6', '10', '12', '20', '30']); }
    if (plan.step === 'size') { if (!num) { say('How many players? A number is fine.'); return; } plan.size = num; plan.step = 'age'; say('How old is the youngest player?'); return setChips(['4', '6', '8', '10', '13', '18+']); }
    if (plan.step === 'age') { if (!num && !t.includes('18')) { say('How old is the youngest player? A number is fine.'); return; } plan.age = num || 18; plan.step = 'base'; say('Which venue?'); return setChips(['Boksburg (outdoor)', 'Clearwater (indoor)']); }
    if (plan.step === 'base') { plan.base = t.includes('box') || t.includes('boks') || t.includes('out') ? 'boksburg' : 'clearwater'; plan.step = null; return brief(); }
  }
  function brief() {
    const b = D.bases.find(x => x.id === plan.base), n = plan.size;
    let pick, total, note = '';
    if (plan.base === 'boksburg') {
      pick = D.packages.find(p => p.id === 'adrenaline-rush');
      if (plan.age < 13) note = 'Age limits for the Adrenaline Rush activities are still being confirmed, so check with the team for younger players. ';
      total = pick.unit * n;
    } else if (plan.age < 10) {
      pick = D.packages.find(p => p.id === 'gel-package'); total = pick.unit * n;
      note = `For kids, the Young Gun Package (R495, "book for 10, pay for 9") is also an option once the venue confirms if it's per child or per group. `;
    } else {
      pick = n >= 10 || plan.who.toLowerCase().includes('bachelor') ? D.packages.find(p => p.id === 'package-2') : D.packages.find(p => p.id === 'package-1');
      total = pick.unit * n;
    }
    const room = plan.who.toLowerCase().includes('birthday') || plan.who.toLowerCase().includes('kids') ? D.extras.find(x => x.id === 'party-room') : null;
    if (room) total += room.unit * Math.ceil(n / 12);
    const perk = pick.perk && n >= 10 && pick.perk.includes('10+') ? `<br>★ ${esc(pick.perk)}` : '';
    const lines = `GROUP PLAN: ${plan.who.toUpperCase()}\nVenue: ${b.name}\nGroup: ${n} (youngest ${plan.age})\nPackage: ${pick.name} (${pick.price} ${pick.per})${room ? `\nExtra: Party room x${Math.ceil(n / 12)} (${room.price} / ${room.per})` : ''}\nEstimated total: R${total}`;
    say(`Here's a suggested plan for your group.<div class="brief">${esc(lines).replace(/\n/g, '<br>')}${perk}</div><p>${note}Estimate only, from published prices. The team confirms the final total and availability.</p><div class="msg-actions"><button class="btn btn--primary" data-deploy data-deploy-op="${pick.id}">Book this</button><a class="btn btn--ghost" href="${wa(b, lines)}" target="_blank" rel="noopener">Send on WhatsApp</a></div>`);
    plan = null; setChips(defaultChips);
  }
})();
