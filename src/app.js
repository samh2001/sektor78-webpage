{
/* ================= Helfer ================= */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (p, a, b) => clamp((p - a) / (b - a)), eo = t => 1 - (1 - t) ** 3;
const uid = () => Math.random().toString(36).slice(2, 9);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pic = r => { r = String(r || ''); return r.startsWith('a:') ? ASSETS.img[r.slice(2)] || ASSETS.img.fallback : /^(data:image\/|https?:)/.test(r) ? r : ASSETS.img.fallback; };
const link = u => { u = String(u || '').trim(); if (/^https?:\/\//i.test(u)) return u; return /^[\w-]+(\.[\w-]+)+/.test(u) ? 'https://' + u : ''; };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const ico = (d, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  start: 'M12 20 3.500 11.500V7L7 3.500h2.500L12 6l2.500-2.500H17L20.500 7v4.500z', events: 'M4 6h16v14H4zM4 11h16M8 3v5M16 3v5', shop: 'M8.500 4 3 7l2 4.500 2-1V20h10v-9.500l2 1L21 7l-5.500-3-2 2.200h-3z',
  socials: 'M9 15l6-6M10 6.500 12.500 4H17l3 3v4.500L17.500 14M14 17.500 11.500 20H7l-3-3v-4.500L6.500 10', faq: 'M4 4h16v12h-8l-5 4.500V16H4zM10 7.500h4V10h-2v.8M12 13v.2', admin: 'M6 4v16M12 4v16M18 4v16M3.500 9h5M9.500 15h5M15.500 7h5',
  x: 'M5 5l14 14M19 5L5 19', up: 'M5 15l7-7 7 7', dn: 'M5 9l7 7 7-7', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', ar: 'M8 5l7 7-7 7'
};
const LOGO = `<svg viewBox="-540 -1310 ${ASSETS.logo.w + 640} 1980" fill-rule="evenodd" role="img" aria-label="SEKTOR 78">${ASSETS.logo.g.map(g => `<path d="${g.c.map(c => 'M' + c.map(p => (p[0] + g.x) + ' ' + -p[1]).join('L') + 'Z').join('')}"/>`).join('')}</svg>`;

/* ================= Datum ================= */
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], DAY = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const at = (d, t) => { const [y, m, a] = (d || '2000-01-01').split('-').map(Number), [h, i] = (t || '0:0').split(':').map(Number); return new Date(y, m - 1, a, h || 0, i || 0); };
const begin = e => at(e.date, e.start || '20:00');
const finish = e => { const x = e.end ? at(e.date, e.end) : at(e.date, '6:00'); if (x <= begin(e)) x.setDate(x.getDate() + 1); return x; };
const past = e => Date.now() > finish(e);
const p2 = n => String(n).padStart(2, '0'), dm = e => { const d = at(e.date); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.`; }, dmy = e => dm(e) + at(e.date).getFullYear(), dayName = e => DAY[at(e.date).getDay()];
const clock = t => !t ? '' : t.replace(/^0/, '').replace(':00', '') + ' Uhr';
const rel = e => { if (Date.now() >= begin(e) && !past(e)) return 'Läuft gerade'; const n = new Date(); const k = Math.round((at(e.date) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); return k === 0 ? 'Heute' : k === 1 ? 'Morgen' : `In ${k} Tagen`; };
const town = e => (e.city || '').replace(/^\d{4,5}\s+/, '');

/* ================= Speicher: IndexedDB, sonst nur Arbeitsspeicher ================= */
let S = structuredClone(DEFAULTS), durable = true;
const db = () => new Promise((ok, no) => { try { const r = indexedDB.open('sektor78', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
// Schon gespeicherte Staende auf die neuen Texte und 3D-Artikel heben, eigene Eintraege bleiben unberuehrt
const upgrade = v => { if (v.mig >= 5) return; S.mig = 5; S.site.intro = (S.site.intro || []).map(w => w.d === 'Unsere Main-Genres' ? { ...w, d: 'Our taste, your pleasure' } : w); if (!S.products.some(p => p.sample)) return; S.products = S.products.map(p => p.sample && !p.model ? { ...p, model: DEFAULTS.products.find(x => x.id === p.id)?.model || '' } : p); DEFAULTS.products.filter(p => p.model.startsWith('sticker') && !S.products.some(x => x.id === p.id)).forEach(p => S.products.push(structuredClone(p))); };
const load = async () => { try { const d = await db(); const v = await new Promise((ok, no) => { const q = d.transaction('kv').objectStore('kv').get('state'); q.onsuccess = () => ok(q.result); q.onerror = no; }); if (v && v.v === 1) S = { ...structuredClone(DEFAULTS), ...v, site: { ...DEFAULTS.site, ...v.site } }; if (v?.v === 1) upgrade(v); } catch { durable = false; } };
const save = async () => { drawPublic(); try { const d = await db(); await new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(S, 'state'); t.oncomplete = ok; t.onerror = t.onabort = no; }); durable = true; } catch { durable = false; } };

/* ================= Meldung ================= */
let tt; const toast = (msg, act, fn) => { const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ''}`; if (act) $('button', t).onclick = () => { t.classList.remove('on'); fn(); }; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), act ? 6000 : 2600); };

/* ================= Tabs + Wischen ================= */
const TABS = [['start', 'Start'], ['events', 'Events'], ['shop', 'Shop'], ['socials', 'Socials'], ['faq', 'FAQ'], ['admin', 'Admin']];
const pager = $('#pager'), ind = $('#ind'); let cur = -1;
$('#tabs').insertAdjacentHTML('beforeend', TABS.map(([k, n]) => `<button data-tab="${k}">${ico(I[k])}${n}</button>`).join(''));
const setCur = i => {
  if (i === cur) return; cur = i; $$('#tabs button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $$('.page').forEach((p, k) => p.inert = k !== i); try { history.replaceState(history.state, '', '#' + TABS[i][0]); } catch { }
  if (i === 0) wake();
};
const go = (k, top) => { const i = TABS.findIndex(t => t[0] === k); if (i < 0) return; const pg = $('#p-' + k); if (i === cur && top !== false) pg.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); pg.inert = false; const far = Math.abs(i - cur) > 1; if (far && !calm) { pager.style.scrollSnapType = 'none'; pager.scrollLeft = (i + (i > cur ? -1 : 1)) * pager.clientWidth; pager.style.scrollSnapType = ''; } pager.scrollTo({ left: i * pager.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
pager.addEventListener('scroll', () => { const x = pager.scrollLeft / pager.clientWidth; ind.style.transform = `translateX(${x * 100}%)`; setCur(clamp(Math.round(x), 0, 5)); if (x < 1) wake(); }, { passive: true });

/* ================= Schieber von A nach B ================= */
const slide = ({ href, act, text, sub, tag = '' }) => `<${href ? `a href="${esc(href)}" target="_blank" rel="noopener"` : `button type="button" data-act="${act}"`} class="slide" draggable="false" style="width:100%" ${tag}><span class="fill"></span><span class="txt"><span class="sk shine">${esc(text)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="cd cdx"></span></${href ? 'a' : 'button'}>`;
const setS = (s, x, m) => { s.style.setProperty('--x', x + 'px'); s.style.setProperty('--r', x / 26 + 'rad'); s.style.setProperty('--f', .12 + .88 * x / m); };
let dr = null; const room = s => s.clientWidth - 64;
document.addEventListener('dragstart', e => { if (e.target.closest?.('.slide,img')) e.preventDefault(); });
document.addEventListener('pointerdown', e => { const s = e.target.closest('.slide'); if (!s || e.button) return; s.classList.remove('go', 'back'); dr = { s, x0: e.clientX, m: room(s), x: 0, id: e.pointerId }; });
document.addEventListener('pointermove', e => { if (!dr || e.pointerId !== dr.id) return; const d = e.clientX - dr.x0; if (!dr.on && Math.abs(d) > 6) { dr.on = true; try { dr.s.setPointerCapture(dr.id); } catch { } } if (dr.on) setS(dr.s, dr.x = clamp(d, 0, dr.m), dr.m); });
const endDrag = e => { if (!dr || e.pointerId !== dr.id) return; const { s, on, x, m } = dr; dr = null; if (!on) return; s.dataset.drag = 1; setTimeout(() => delete s.dataset.drag, 60); if (e.type === 'pointerup' && x > m * .7) { s.dataset.ok = 1; s.click(); } else { s.classList.add('back'); setS(s, 0, m); } };
document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
document.addEventListener('click', e => { const s = e.target.closest('.slide'); if (!s) return; if (s.dataset.drag && !s.dataset.ok) { e.preventDefault(); e.stopImmediatePropagation(); return; } delete s.dataset.ok; s.classList.add('go'); setS(s, room(s), room(s)); setTimeout(() => { s.classList.add('back'); setS(s, 0, room(s)); }, 1500); }, true);

/* ================= Blaetter ================= */
const stack = [];
function sheet(html, { foot = '', label = '', from, onclose, guard } = {}) {
  const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label); el.tabIndex = -1;
  el.innerHTML = `<div class="bg"></div><div class="sc">${html}</div>${foot ? `<div class="foot">${foot}</div>` : ''}<button class="close" aria-label="Schließen">${ico(I.x)}</button>`;
  const o = { el, onclose, guard, back: document.activeElement, from }; stack.push(o); $('#sheets').append(el); pager.inert = $('#tabs').inert = true; if (stack[1]) stack.at(-2).el.inert = true;
  try { history.pushState({ s: stack.length }, ''); o.pushed = true; } catch { }
  $('.close', el).onclick = () => close(); el.focus({ preventScroll: true });
  if (!calm) {
    const ez = 'cubic-bezier(.2,.85,.2,1)', big = $('.big', el); $('.bg', el).animate({ opacity: [0, 1] }, { duration: 260 });
    if (from && big) { const a = from.getBoundingClientRect(), b = big.getBoundingClientRect(); big.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 520, easing: ez }); $('.sc', el).style.overflow = 'visible'; setTimeout(() => $('.sc', el).style.overflow = '', 520); $$('.det,.foot', el).forEach(n => n.animate([{ transform: 'translateY(140px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: ez, delay: 60, fill: 'backwards' })); }
    else $$('.sc,.foot', el).forEach(n => n.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 480, easing: ez }));
  }
  return o;
}
function close(force) { const o = stack.at(-1); if (!o) return; if (!force && o.guard && !o.guard()) return; o.force = true; if (o.pushed) { history.back(); setTimeout(() => stack.includes(o) && drop(o), 160); } else drop(o); }
function drop(o) {
  if (!stack.includes(o)) return; stack.splice(stack.indexOf(o), 1); o.onclose?.(); if (stack.length) stack.at(-1).el.inert = false; else pager.inert = $('#tabs').inert = false;
  const done = () => o.el.remove(); o.back?.focus?.({ preventScroll: true }); wake(); if (calm) return done();
  o.el.style.pointerEvents = 'none'; $$('.sc,.foot,.close', o.el).forEach(n => n.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' })); $('.bg', o.el).animate({ opacity: [1, 0] }, { duration: 320, fill: 'forwards' }).onfinish = done;
}
addEventListener('popstate', () => { const o = stack.at(-1); if (!o) return; if (!o.force && o.guard && !o.guard()) { try { history.pushState({ s: 1 }, ''); } catch { } return; } drop(o); });
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

/* ================= Oeffentliche Seiten ================= */
const live = () => S.events.filter(e => e.online && e.date).sort((a, b) => begin(a) - begin(b)), next = () => live().filter(e => !past(e));
const starEvent = () => next()[0] || live().at(-1);
const mapUrl = e => link(e.map) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([/folgt/i.test(e.venue || '') ? '' : e.venue, e.street, e.city].filter(Boolean).join(', '));
const TK = { link: 'Tickets online', abendkasse: 'Abendkasse', bald: 'Vorverkauf bald', ausverkauft: 'Ausverkauft', abgesagt: 'Abgesagt' };
const legal = [['impressum', 'Impressum'], ['privacy', 'Datenschutz'], ['terms', 'AGB und Hausordnung']];
const footer = () => `<footer>${LOGO}<nav aria-label="Rechtliches">${legal.map(([k, n]) => `<button data-legal="${k}">${n}</button>`).join('')}</nav></footer>`;
const top = (img, t, pos) => `<header class="top"><img src="${pic(img)}" alt="" style="--op:${pos || '50% 40%'}"><h1 class="sk"><span class="cr gl">${t}</span></h1></header>`;
const cover = (e, c = 'cov') => `<img class="${c}" src="${esc(pic(e.cover))}" alt="Cover ${esc(e.title)}" decoding="async">`;
const fit = () => $$('.top h1').forEach(h => { const s = $('span', h), w = Math.min(h.clientWidth - 40, 900); if (w < 50) return; s.style.fontSize = '100px'; const z = Math.min(100 * w / s.offsetWidth, 150); s.style.fontSize = z + 'px'; });

const tags = e => `<span class="tags">${past(e) ? '' : `<span class="tag ${e.tickets === 'link' ? 'on' : ''}">${TK[e.tickets] || ''}</span>`}${e.sample ? '<span class="tag ex">Beispiel</span>' : ''}</span>`;
const evRow = e => `<button class="ev" data-ev="${e.id}">${cover(e)}<span><span class="sk cr d">${dm(e)}</span><b>${esc(e.title)}</b><span class="m">${dayName(e)}${e.start ? ', ' + clock(e.start) : ''}<br>${esc(town(e))}</span>${tags(e)}</span></button>`;
const mood = () => { const e = starEvent(); return e ? e.id + rel(e) + past(e) + next().length : ''; }; let shown = '';
function drawStart() {
  shown = mood();
  const a = starEvent(), W = S.site.intro || [];
  $('#hero').innerHTML = `<button class="btn red" data-tab="events">Unsere Events</button><span style="height:44px"></span><svg class="pf" viewBox="0 0 22 36" aria-hidden="true">${[...Array(18)].map((_, k) => `<g style="--v:${k * 30}ms">${['M11 0V34', 'M11 34L2 25', 'M11 34L20 25'].map((d, n) => `<path class="${n ? 's' : ''}" pathLength="1" d="${d}"/>`).join('')}</g>`).join('')}</svg>`;
  $('#say').innerHTML = W.map(w => { const l = w.t.split('/').map(x => x.trim()); return `<div><h2 class="sk cr" style="--n:${Math.max(6, ...l.map(x => x.length))}">${l.map(esc).join('<br>')}</h2><p>${esc(w.d)}</p></div>`; }).join('');
  const names = (a?.lineup || []).filter(x => x.n).map(x => x.n).slice(0, 8), show = names.length ? names : a ? [a.title] : [];
  $('#luh').textContent = !a ? 'Bald mehr' : past(a) ? 'Letztes Event' : 'Nächstes Event';
  $('#lineup').innerHTML = a ? `${names.length ? `<h2 class="sk cr gl nm">${esc(a.title)}</h2>` : ''}<ul class="${show.length === 1 ? 'one' : ''}">${show.map(x => `<li><span class="sk cr">${esc(x)}</span><i class="laser"></i></li>`).join('')}</ul><span class="sk cr when">${dmy(a)}</span>${names.length ? '' : `<p>${past(a) ? '' : rel(a) + (rel(a) === 'Läuft gerade' || !a.start ? '' : ' ab ' + clock(a.start)) + ', '}${esc(town(a))}${a.sample ? ' (Beispiel)' : ''}</p>`}<button class="btn red" data-ev="${a.id}">Details anzeigen</button><i class="cue"></i>` : `<p>Neue Termine kommen bald.</p><button class="btn red" data-tab="socials">Folgen</button>`;
  st?.setWords(W.map(w => w.t));
  const g = S.gallery, h = Math.ceil(g.length / 2), im = (x, i) => `<button data-view="${i}" aria-label="Bild ${i + 1} öffnen"><img src="${esc(pic(x.image))}" alt="${esc(x.cap)}" decoding="async"></button>`;
  const ev = next().slice(0, 3), pr = S.products.filter(p => p.online).slice(0, 6);
  $('#rest').innerHTML = `
  <section class="sec"><div class="wrap head"><h2 class="sk cr gl">Events</h2></div>
   <div class="wrap n3">${ev.map(evRow).join('') || '<div class="empty"><p>Gerade ist nichts geplant. Folg uns, dann verpasst du nichts.</p></div>'}<button class="btn red" data-tab="events">Alle Raves ansehen</button></div></section>
  ${g.length ? `<section class="sec"><div class="wrap head"><h2 class="sk cr gl">Bilder</h2></div><div class="stripw"><div class="strip a">${g.slice(0, h).map((x, i) => im(x, i)).join('')}</div></div><div class="stripw"><div class="strip b">${g.slice(h).map((x, i) => im(x, i + h)).join('')}</div></div></section>` : ''}
  ${pr.length ? `<section class="sec"><div class="wrap head"><h2 class="sk cr gl">Shop</h2><button class="more" data-tab="shop">Alles ansehen</button></div><ul class="x goods">${pr.map(p => `<li>${prod(p)}</li>`).join('')}</ul></section>` : ''}
  ${footer()}`;
  overlay(true); scan3();
}

let evTab = 0;
function drawEvents() {
  const all = evTab ? live().filter(past).reverse() : next(), groups = {};
  all.forEach(e => (groups[e.date.slice(0, 7)] ||= []).push(e)); const keys = Object.keys(groups);
  let ms = keys; if (!evTab && keys.length) { ms = []; let [y, m] = keys[0].split('-').map(Number); for (let i = 0; i < 18; i++) { const k = `${y}-${p2(m)}`; ms.push(k); if (k === keys.at(-1)) break; if (++m > 12) { m = 1; y++; } } if (ms.at(-1) !== keys.at(-1)) ms = keys; }
  $('#p-events').innerHTML = `${top('a:booth', 'Events', '50% 45%')}
  <div class="wrap" style="padding-top:18px"><div class="seg" style="--i:${evTab}"><i></i><button data-evt="0" aria-pressed="${!evTab}">Kommend</button><button data-evt="1" aria-pressed="${!!evTab}">Vergangen</button></div></div>
  ${keys.length ? `<div class="months"><div class="x">${ms.map(k => `<button data-mon="${k}" ${groups[k] ? '' : 'disabled'}><span class="sk">${MON[k.slice(5) - 1].slice(0, 3)}</span><small>${k.slice(0, 4)}</small></button>`).join('')}<i></i></div></div>` : ''}
  <div class="wrap">${keys.map(k => `<section class="mon" id="m-${k}" data-k="${k}"><h2 class="sk">${MON[k.slice(5) - 1]} ${k.slice(0, 4)}</h2>${groups[k].map(evRow).join('')}</section>`).join('') || `<div class="empty"><p>${evTab ? 'Hier landen Events, sobald sie vorbei sind.' : 'Gerade ist nichts geplant. Folg uns, dann verpasst du nichts.'}</p>${evTab ? '' : '<button class="btn" data-tab="socials">Zu den Socials</button>'}</div>`}</div>
  <section class="wrap djs"><h2 class="sk">Du willst bei uns auflegen?</h2><button class="btn" data-bewerb>Hier bewerben</button></section>${footer()}`;
  const b = $$('#p-events [data-mon]'), bar = $('#p-events .months i'); if (!b.length) return fit();
  const mark = k => { const i = ms.indexOf(k); b.forEach((x, j) => j === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); bar.style.transform = `translateX(${i * 84}px)`; const w = $('.months .x'); w.scrollTo({ left: i * 84 - w.clientWidth / 2 + 62, behavior: calm ? 'auto' : 'smooth' }); };
  mark(keys[0]); let lock = 0; const io = new IntersectionObserver(es => { if (Date.now() < lock) return; const v = es.filter(x => x.isIntersecting)[0]; if (v) mark(v.target.dataset.k); }, { root: $('#p-events'), rootMargin: '-22% 0px -68% 0px' }); $$('.mon').forEach(m => io.observe(m));
  b.forEach(x => x.onclick = () => { lock = Date.now() + 900; mark(x.dataset.mon); $('#m-' + x.dataset.mon).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }); fit();
}
const paras = t => esc(t).split(/\n{2,}/).map(p => `<p>${p}</p>`).join('');
function openEvent(id, from) {
  const e = S.events.find(x => x.id === id); if (!e) return; const acts = (e.lineup || []).filter(a => a.n), o = past(e), u = link(e.url);
  const plate = t => `<span class="btn dk" style="width:100%;height:60px">${t}</span>`;
  const foot = o ? plate('Event vorbei') : e.tickets === 'link' ? (u ? slide({ href: u, text: 'Tickets kaufen', sub: 'Weiter zu ' + host(u) }) : plate('Tickets folgen')) : e.tickets === 'abendkasse' ? slide({ href: mapUrl(e), text: 'Route öffnen', sub: 'Tickets nur an der Abendkasse' }) : plate(TK[e.tickets] || 'Infos folgen');
  const row = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '', adr = [e.venue, e.street, e.city].filter(Boolean).map(esc).join('<br>');
  const zeit = !o && e.tickets !== 'abgesagt'; let uhr;
  const sh = sheet(`<h2 class="sk cr gl en">${esc(e.title)}</h2><div class="big evb"><div class="p3"><div class="p3i"><i></i><i></i><i></i><i></i><span>${cover(e, '')}</span></div></div></div><div class="det">
   <dl class="facts">${row('Wann', `${dayName(e)}, ${dmy(e)}${e.start ? `<br>ab ${clock(e.start)}${e.end ? ' bis ' + clock(e.end) : ''}` : ''}`)}${row('Wo', adr && (e.street || link(e.map) ? `<a href="${esc(mapUrl(e))}" target="_blank" rel="noopener">${adr}</a>` : adr))}${row('Eintritt', esc(e.price))}${row('Musik', esc(e.genre))}${row('Alter', e.age && `ab ${esc(e.age)}`)}</dl>
   ${acts.length ? `<ul class="acts">${acts.map((a, i) => `${i ? '<i class="laser"></i>' : ''}<li><span class="sk cr">${esc(a.n)}</span>${a.t ? `<small>${esc(clock(a.t))}</small>` : ''}</li>`).join('')}</ul>` : ''}
   <div class="txt" style="margin-top:22px">${paras(e.desc || '')}</div>${zeit ? '<div class="cnt" role="timer" aria-live="off"></div>' : ''}</div>`, { foot, label: e.title, from, onclose: () => clearInterval(uhr) });
  const el = sh.el; oneLine($('.en', el), el.clientWidth - 140, 40);
  { // Poster mit dem Finger ein paar Grad kippen, danach federt es zurueck
    const w = $('.evb', el), t = $('.p3', el); let id = null, x = 0, y = 0; const set = (a, b) => { t.style.transform = a || b ? `rotateY(${a}deg) rotateX(${b}deg)` : ''; };
    w.addEventListener('pointerdown', v => { id = v.pointerId; x = v.clientX; y = v.clientY; t.style.transition = 'none'; });
    w.addEventListener('pointermove', v => { if (v.pointerId !== id) return; if (Math.abs(v.clientX - x) > 6) try { w.setPointerCapture(id); } catch { } set(clamp((v.clientX - x) * .16, -13, 13), clamp((y - v.clientY) * .1, -8, 8)); });
    const end = v => { if (v.pointerId !== id) return; id = null; t.style.transition = ''; set(0, 0); }; w.addEventListener('pointerup', end); w.addEventListener('pointercancel', end);
  }
  if (zeit) {
    const c = $('.cnt', el); let da = false;
    const tick = () => {
      const k = Math.max(0, Math.floor((begin(e) - Date.now()) / 1000));
      if (!k) { clearInterval(uhr); c.className = 'cnt an'; c.textContent = past(e) ? 'Vorbei' : 'Läuft gerade'; return; }
      if (!da) { da = true; c.innerHTML = ['Tage', 'Std', 'Min', 'Sek'].map(n => `<span><b class="sk"></b><small>${n}</small></span>`).join(''); }
      const v = [Math.floor(k / 86400), Math.floor(k / 3600) % 24, Math.floor(k / 60) % 60, k % 60];
      $$('b', c).forEach((b, i) => { const t = p2(v[i]); if (b.textContent !== t) b.textContent = t; });
    };
    uhr = setInterval(tick, 1000); tick();
  }
}

/* ================= Als DJ bewerben ================= */
const BF = [['name', 'DJ-Name', 'text', 1, 'Dein Künstlername'], ['ort', 'Woher kommst du?', 'text', 0, 'Stadt'], ['genre', 'Was legst du auf?', 'genre'], ['set', 'Link zu einem Set', 'url', 1, 'soundcloud.com/dein-set'], ['insta', 'Instagram', 'text', 0, '@deinname'], ['mail', 'E-Mail', 'email', 1, 'du@beispiel.de'], ['tel', 'Handynummer', 'tel', 0, 'Freiwillig'], ['text', 'Erzähl kurz was über dich', 'area', 0, 'Wo hast du schon aufgelegt? Wann hast du Zeit?']];
const bText = d => BF.filter(f => d[f[0]]).map(f => `${f[1].replace('?', '')}: ${d[f[0]]}`).join('\n');
function openBewerb() {
  let dirty = false, done = false; const gen = new Set();
  const fld = ([k, l, t, req, ph]) => t === 'genre' ? `<div class="f"><span id="bw-g">${l}</span><div class="chips" role="group" aria-labelledby="bw-g">${['Schranz', 'Bounce', 'Hard Techno', 'Was anderes'].map(g => `<button type="button" data-g="${g}" aria-pressed="false">${g}</button>`).join('')}</div></div>`
    : `<label class="f"><span>${l}${req ? ' *' : ''}</span>${t === 'area' ? `<textarea id="bw-${k}" maxlength="800" placeholder="${ph}"></textarea>` : `<input id="bw-${k}" type="${t === 'url' ? 'text' : t}" ${t === 'url' ? 'inputmode="url"' : ''} ${['url', 'email'].includes(t) ? 'autocapitalize="off"' : ''} maxlength="200" placeholder="${ph}">`}<small class="err" data-be="${k}" role="alert"></small></label>`;
  const o = sheet(`<form class="ed form" novalidate><h2 class="sk cr gl">Leg bei uns auf</h2><p class="lead">Schick uns dein bestes Set. Felder mit * brauchen wir.</p>${BF.map(fld).join('')}</form>`, { label: 'Als DJ bewerben', foot: '<button class="btn red" data-bw style="width:100%;height:58px">Abschicken</button>', guard: () => { if (!dirty || done) return true; toast('Noch nicht abgeschickt.', 'Verwerfen', () => { dirty = false; close(true); }); return false; } });
  const el = o.el, val = k => $('#bw-' + k, el).value.trim();
  $('form', el).addEventListener('submit', e => { e.preventDefault(); send(); });
  el.addEventListener('input', e => { dirty = true; const m = $(`[data-be="${e.target.id.slice(3)}"]`, el); if (m) m.textContent = ''; });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) { const g = b.dataset.g; dirty = true; gen.has(g) ? gen.delete(g) : gen.add(g); b.setAttribute('aria-pressed', gen.has(g)); } if ('bw' in b.dataset) send(); if ('zu' in b.dataset) close(); });
  function send() {
    if (done) return; let bad; const d = { id: uid(), at: Date.now(), genre: [...gen].join(', ') }; BF.forEach(([k, , t]) => { if (t !== 'genre') d[k] = val(k); });
    BF.forEach(([k, l, t, req]) => { if (t === 'genre') return; const m = req && !d[k] ? l + ' fehlt noch.' : t === 'url' && d[k] && !link(d[k]) ? 'Das ist kein gültiger Link.' : t === 'email' && !/^\S+@\S+\.\S+$/.test(d[k]) ? 'Die E-Mail-Adresse stimmt nicht.' : ''; $(`[data-be="${k}"]`, el).textContent = m; if (m) bad ||= $('#bw-' + k, el); });
    if (bad) { bad.focus({ preventScroll: true }); return bad.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
    done = true; S.bewerb.push(d); save(); drawAdmin(); const to = S.site.email;
    $('.sc', el).innerHTML = `<div class="empty" style="padding:34vh var(--pad) 0"><h2 class="sk cr gl" style="font-size:min(8vw,34px)">${to ? 'Fast fertig!' : 'Gespeichert'}</h2><p>${to ? 'Schick uns jetzt noch die fertige Mail, dann haben wir alles.' : 'Testversion: Die Bewerbung liegt nur auf diesem Gerät, im Admin unter „DJs“. Zum Verschicken fehlt dort noch die Kontakt-E-Mail.'}</p></div>`;
    $('.foot', el).innerHTML = to ? `<a class="btn red" style="width:100%;height:58px" href="mailto:${encodeURIComponent(to).replace(/%40/g, '@')}?subject=${encodeURIComponent('DJ-Bewerbung: ' + d.name)}&body=${encodeURIComponent(bText(d))}">Mail öffnen</a>` : '<button class="btn" data-zu style="width:100%;height:58px">Fertig</button>'; $('.sc', el).scrollTop = 0;
  }
}
let cat = 'Alles';
const view3 = (p, big, dreh) => p.model ? `<span class="v3" data-v3="${p.id}" ${dreh ? 'data-dreh' : ''}><img src="${esc(pic(p.image))}" alt="${esc(p.title)}" decoding="async"><canvas aria-hidden="true"></canvas></span>` : `<img src="${esc(pic(p.image))}" alt="${esc(p.title)}" decoding="async" ${big ? 'style="aspect-ratio:9/10"' : ''}>`;
// 3D erst bauen, wenn wirklich ein Artikel zu sehen ist
let s3 = null, s3off = false;
const wantShop = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { wantShop.disconnect(); boot3(); } });
async function boot3() { if (s3 || s3off) return; try { await Promise.all([document.fonts.load('20px Sektor'), document.fonts.load('20px SektorS')]); s3 = createShop3D({ logo: ASSETS.logo, heartSrc: ASSETS.img.heart, fromStage: () => st?.pendant(), calm }); scan3(); } catch (e) { console.warn('Shop ohne 3D', e); s3off = true; } }
const scan3 = (root = document, big) => { $$('[data-v3]', root).forEach(el => { if (el.dataset.ok) return; if (!s3) { if (!s3off) wantShop.observe(el); return; } const p = S.products.find(x => x.id === el.dataset.v3); if (!p) return; el.dataset.ok = 1; s3.add(el, { model: p.model, motif: p.motif ? pic(p.motif) : '' }, big); }); };
const prod = (p, hit) => `<button class="pr ${hit ? 'hit' : ''}" data-pr="${p.id}">${view3(p, false, false)}<b>${esc(p.title)}</b>${p.sold ? '<span class="m">Ausverkauft</span>' : `<span class="sk">${esc(p.price)}</span>`}${p.sample ? '<span class="tag ex">Beispiel</span>' : ''}</button>`;
function drawShop() {
  const all = S.products.filter(p => p.online), cats = ['Alles', ...new Set(all.map(p => p.cat).filter(Boolean))]; if (!cats.includes(cat)) cat = 'Alles';
  $('#p-shop').innerHTML = `${top('a:dj3', 'Shop', '40% 40%')}<div class="wrap" style="padding-top:18px">${cats.length > 2 ? `<div class="seg" style="--n:${cats.length};--i:${cats.indexOf(cat)}"><i></i>${cats.map(c => `<button data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('')}</div>` : ''}
  ${all.length ? `<div class="grid">${all.filter(p => cat === 'Alles' || p.cat === cat).map((p, i) => prod(p, i === 0 && !!p.model)).join('')}</div>` : '<div class="empty"><p>Der Shop ist gerade leer. Neuer Merch kommt.</p></div>'}</div>${footer()}`; fit(); scan3();
}
function openProd(id, from) {
  const p = S.products.find(x => x.id === id); if (!p) return; const u = link(p.url), sz = (p.sizes || '').split(',').map(s => s.trim()).filter(Boolean);
  const o = sheet(`<div class="big">${view3(p, true, true)}${p.model ? '<span class="dreh">Zieh zum Drehen</span>' : ''}</div><div class="det"><h2 class="sk cr gl">${esc(p.title)}</h2><p class="sk" style="font-size:26px;margin-bottom:20px">${esc(p.price)}</p>${sz.length ? `<div class="sizes" style="margin-bottom:22px" aria-label="Größen">${sz.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}<div class="txt">${paras(p.desc || '')}</div></div>`,
    { label: p.title, from, foot: p.sold ? '<span class="btn dk" style="width:100%;height:60px">Ausverkauft</span>' : u ? slide({ href: u, text: 'Zum Shop', sub: 'Weiter zu ' + host(u) }) : '<span class="btn dk" style="width:100%;height:60px">Bald im Shop</span>', onclose: () => setTimeout(() => s3?.wake(), 400) }); boot3(); scan3(o.el, true);
}

const NET = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', soundcloud: 'SoundCloud', spotify: 'Spotify', whatsapp: 'WhatsApp', telegram: 'Telegram', facebook: 'Facebook', web: 'Website' };
function drawSocials() {
  const l = S.socials.filter(s => link(s.url));
  $('#p-socials').innerHTML = `${top('a:crowd', 'Socials', '60% 50%')}<div class="wrap"><div class="soc">${l.map(s => `<a href="${esc(link(s.url))}" target="_blank" rel="noopener">${ico(ASSETS.icons[s.net] || ASSETS.icons.web)}<span><b>${NET[s.net] || 'Link'}</b><span>${esc(s.label || host(link(s.url)))}</span></span>${ico(I.ar, 'ar')}</a>`).join('') || '<p class="note">Links kommen bald.</p>'}
  ${S.site.email ? `<a href="mailto:${esc(S.site.email)}">${ico(ASSETS.icons.web)}<span><b>Booking und Kontakt</b><span>${esc(S.site.email)}</span></span>${ico(I.ar, 'ar')}</a>` : ''}</div>
  ${S.gallery.length ? `<h2 class="sk sub">Von Instagram</h2><div class="gal">${S.gallery.map((g, i) => `<button data-view="${i}" aria-label="Bild ${i + 1} öffnen"><img src="${esc(pic(g.image))}" alt="${esc(g.cap)}" decoding="async"></button>`).join('')}</div>` : ''}</div>${footer()}`; fit();
}
function openView(i) {
  const o = sheet(`<ul class="x view">${S.gallery.map(g => `<li><img src="${esc(pic(g.image))}" alt="${esc(g.cap)}">${g.cap ? `<p>${esc(g.cap)}</p>` : ''}${link(g.url) ? `<a href="${esc(link(g.url))}" target="_blank" rel="noopener">Auf Instagram ansehen</a>` : ''}</li>`).join('')}</ul>`, { label: 'Bilder' });
  const v = $('.view', o.el); v.scrollLeft = i * v.clientWidth; o.el.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) v.scrollBy({ left: d * v.clientWidth, behavior: 'smooth' }); });
}

let fqTab = 0, sent = false;
const rng = (id, n) => `<label class="rng"><span>${n}</span><output class="sk" for="${id}">7</output><input type="range" id="${id}" min="0" max="10" value="7" style="--v:70%"></label>`;
function drawFaq() {
  const cats = [...new Set(S.faq.map(f => f.cat || 'Allgemein'))];
  const ev = live().filter(e => !e.sample).reverse();
  $('#p-faq').innerHTML = `${top('a:dj2', 'FAQ', '55% 30%')}<div class="wrap" style="padding-top:18px"><div class="seg" style="--i:${fqTab}"><i></i><button data-fq="0" aria-pressed="${!fqTab}">Fragen</button><button data-fq="1" aria-pressed="${!!fqTab}">Feedback</button></div>
  <div class="fq" ${fqTab ? 'hidden' : ''}>${cats.map(c => `<h2 class="sk">${esc(c)}</h2>${S.faq.filter(f => (f.cat || 'Allgemein') === c).map(f => `<details name="faq"><summary>${esc(f.q)}<i class="cdx"></i></summary><p>${esc(f.a)}</p></details>`).join('')}`).join('')}</div>
  <div ${fqTab ? '' : 'hidden'}>${sent ? `<div class="empty"><h2 class="sk cr gl" style="font-size:34px">Danke!</h2><p>Dein Feedback ist angekommen.</p><button class="btn" data-again>Noch eins schreiben</button></div>` : `<form class="form" id="fb"><label class="f"><span>Um welchen Abend geht es?</span><select id="fb-ev"><option value="">Allgemein</option>${ev.map(e => `<option>${esc(e.title)}, ${dmy(e)}</option>`).join('')}</select></label>
   ${rng('fb-s', 'Sound')}${rng('fb-l', 'Licht')}${rng('fb-c', 'Stimmung')}<label class="f"><span>Was war gut, was nicht?</span><textarea id="fb-t" maxlength="2000"></textarea></label><label class="f"><span>Dein Name (freiwillig)</span><input id="fb-n" autocomplete="nickname" maxlength="60"></label>${slide({ act: 'fb', text: 'Abschicken' })}</form>`}</div></div>${footer()}`; fit();
}
function drawPublic() { drawStart(); drawEvents(); drawShop(); drawSocials(); drawFaq(); }

/* ================= Admin ================= */
let open = false, aTab = 'events'; try { open = sessionStorage.getItem('s78') === '1'; } catch { }
const AT = [['events', 'Events'], ['products', 'Shop'], ['gallery', 'Bilder'], ['faq', 'FAQ'], ['socials', 'Socials'], ['feedback', 'Feedback'], ['bewerb', 'DJs'], ['site', 'Seite']];
const SCH = {
  events: { n: 'Event', neu: { title: '', cover: '', date: '', start: '22:00', end: '05:00', venue: '', street: '', city: '', map: '', lineup: [], genre: 'Hard Techno', age: '18', price: '', desc: '', tickets: 'link', url: '', online: true }, f: [
    ['title', 'Titel', 'text', { req: 1 }], ['cover', 'Cover, Hochformat 4:5', 'image'], ['date', 'Datum', 'date', { req: 1 }], [['start', 'Beginn', 'time'], ['end', 'Ende', 'time']],
    ['venue', 'Location', 'text', { ph: 'Name vom Club' }], ['street', 'Straße', 'text'], ['city', 'PLZ und Ort', 'text'], ['map', 'Karten-Link', 'url', { hint: 'Kannst du leer lassen. Dann sucht die Karte nach der Adresse.' }],
    ['tickets', 'Tickets', 'select', { o: { link: 'Online kaufen', abendkasse: 'Nur Abendkasse', bald: 'Vorverkauf startet bald', ausverkauft: 'Ausverkauft', abgesagt: 'Abgesagt' } }], ['url', 'Ticket-Link', 'url', { ph: 'https://stagedates.com/…', hint: 'Der Knopf „Tickets kaufen“ öffnet diese Seite.', when: d => d.tickets === 'link' }],
    ['price', 'Eintritt', 'text', { ph: 'z. B. VVK 10 €, AK 15 €' }], ['lineup', 'Line-up', 'lineup'], [['genre', 'Musik', 'text'], ['age', 'Mindestalter', 'text']], ['desc', 'Beschreibung', 'area'], ['online', 'In der App sichtbar', 'toggle']] },
  products: { n: 'Artikel', neu: { title: '', cat: '', image: '', model: '', motif: '', price: '', sizes: '', desc: '', url: '', sold: false, online: true }, f: [
    ['title', 'Name', 'text', { req: 1 }], ['model', '3D-Modell', 'select', { o: { '': 'Keins, nur Bild', tee: 'T-Shirt', hood: 'Hoodie', sticker: 'Sticker', stickerpack: 'Sticker-Pack', poster: 'Poster', heart: 'Herz-Anhänger' }, hint: 'Der Artikel dreht sich dann im Shop.' }], ['motif', 'Motiv auf dem 3D-Modell', 'image', { when: d => d.model && d.model !== 'heart', hint: 'Am besten PNG ohne Hintergrund. Leer lassen für das Herz.' }], ['image', 'Bild (falls das Handy kein 3D kann)', 'image'], [['price', 'Preis', 'text', { ph: '29,00 €' }], ['cat', 'Kategorie', 'text', { ph: 'Kleidung' }]], ['sizes', 'Größen', 'text', { ph: 'S, M, L, XL' }], ['url', 'Link zum Shop', 'url', { hint: 'Der Knopf „Zum Shop“ öffnet diese Seite.' }], ['desc', 'Beschreibung', 'area'], ['sold', 'Ausverkauft', 'toggle'], ['online', 'In der App sichtbar', 'toggle']] },
  gallery: { n: 'Bild', neu: { image: '', cap: '', url: '' }, f: [['image', 'Bild', 'image', { req: 1 }], ['cap', 'Bildtext', 'text'], ['url', 'Link zum Beitrag', 'url']] },
  faq: { n: 'Frage', neu: { q: '', a: '', cat: 'Vor Ort' }, f: [['q', 'Frage', 'text', { req: 1 }], ['a', 'Antwort', 'area', { req: 1 }], ['cat', 'Thema', 'text']] },
  socials: { n: 'Link', neu: { net: 'tiktok', label: '', url: '' }, f: [['net', 'Plattform', 'select', { o: NET }], ['url', 'Link', 'url', { req: 1, ph: 'https://…' }], ['label', 'Anzeigename', 'text', { ph: '@name' }]] }
};
function drawAdmin() {
  const P = $('#p-admin'), y = P.scrollTop;
  if (!open) { P.innerHTML = `<form class="adm lock" id="login"><h1 class="sk cr gl">Admin</h1><p>Hier verwaltest du Events, Shop, Bilder und Texte.</p><label class="f"><span>PIN</span><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><p class="note" id="pinmsg" role="alert">${S.site.pin === '7878' ? 'Start-PIN: 7878. Ändern kannst du sie unter „Seite“.' : ''}</p>${slide({ act: 'login', text: 'Entsperren' })}</form>`; return; }
  const L = S[aTab], line = (it, i) => {
    const mv = ['products', 'gallery', 'faq', 'socials'].includes(aTab) ? `<button class="ic" data-mv="${i},-1" aria-label="Nach oben" ${i ? '' : 'disabled style="opacity:.25"'}>${ico(I.up)}</button><button class="ic" data-mv="${i},1" aria-label="Nach unten" ${i < L.length - 1 ? '' : 'disabled style="opacity:.25"'}>${ico(I.dn)}</button>` : `<button class="sw" role="switch" aria-checked="${!!it.online}" aria-label="Sichtbar" data-on="${it.id}"></button>`;
    const im = it.cover ?? it.image, t = it.title ?? it.q ?? (it.net ? NET[it.net] : it.cap || 'Bild ' + (i + 1));
    const sub = aTab === 'events' ? `${dmy(it)}, ${esc(town(it) || 'Ort fehlt')}<br>${past(it) ? 'Vorbei' : TK[it.tickets]}${it.sample ? ', Beispiel' : ''}` : aTab === 'products' ? `${esc(it.price)}${it.sample ? ', Beispiel' : ''}${it.online ? '' : ', versteckt'}` : aTab === 'faq' ? esc(it.cat) : aTab === 'socials' ? esc(it.label || it.url) : esc(host(link(it.url)));
    return `<div class="li ${im == null ? 'nop' : ''}">${im == null ? '' : `<img src="${esc(pic(im))}" alt="">`}<button class="t" data-ed="${it.id}"><b>${esc(t)}</b><small>${sub}</small></button><span class="icg">${mv}</span></div>`;
  };
  const list = aTab === 'events' ? [...L].sort((a, b) => begin(b) - begin(a)) : L, ex = ['events', 'products'].includes(aTab) && L.some(x => x.sample);
  let body;
  if (aTab === 'feedback') { const avg = k => L.length ? (L.reduce((a, f) => a + f[k], 0) / L.length).toFixed(1).replace('.', ',') : '–'; body = L.length ? `<div class="stat">${[['Einträge', L.length], ['Sound', avg('s')], ['Licht', avg('l')], ['Stimmung', avg('c')]].map(([n, v]) => `<div><b class="sk">${v}</b><span>${n}</span></div>`).join('')}</div>${[...L].reverse().map(f => `<div class="li nop"><div><b>${esc(f.t || 'Ohne Text')}</b><small>${esc(f.n || 'Anonym')}, ${new Date(f.at).toLocaleDateString('de-DE')}${f.ev ? ', ' + esc(f.ev) : ''}<br>Sound ${f.s}, Licht ${f.l}, Stimmung ${f.c}</small></div><button class="ic" data-fbdel="${f.id}" aria-label="Löschen">${ico(I.del)}</button></div>`).join('')}` : '<div class="empty"><p>Noch kein Feedback. Schick dir über den FAQ-Tab selbst eins zum Testen.</p></div>'; }
  else if (aTab === 'bewerb') body = [...L].reverse().map(f => { const ig = f.insta.replace(/^@/, ''), igu = link(f.insta) || (/^[\w.]+$/.test(ig) ? 'https://www.instagram.com/' + ig + '/' : ''); return `<div class="li nop"><div><b>${esc(f.name)}</b><small>${[f.ort, f.genre, new Date(f.at).toLocaleDateString('de-DE')].filter(Boolean).map(esc).join(', ')}</small>${f.text ? `<p class="bt">${esc(f.text)}</p>` : ''}<span class="bl"><a href="${esc(link(f.set))}" target="_blank" rel="noopener">Set anhören</a>${igu ? `<a href="${esc(igu)}" target="_blank" rel="noopener">Instagram</a>` : ''}<a href="mailto:${esc(f.mail)}">Mail</a>${f.tel ? `<a href="tel:${esc(f.tel.replace(/[^+\d]/g, ''))}">Anrufen</a>` : ''}</span></div><button class="ic" data-bwdel="${f.id}" aria-label="Löschen">${ico(I.del)}</button></div>`; }).join('') || '<div class="empty"><p>Noch keine Bewerbungen. Der Knopf dafür ist im Events-Tab ganz unten.</p></div>';
  else if (aTab === 'site') body = `<form class="form" id="site"><label class="f"><span>Kontakt-E-Mail</span><input id="st-email" type="email" value="${esc(S.site.email)}"><small>Erscheint auf der Socials-Seite. DJ-Bewerbungen gehen auch an diese Adresse.</small></label>${[0, 1, 2].map(i => `<label class="f"><span>Einspieler ${i + 1}: Wort</span><input id="st-w${i}" maxlength="40" value="${esc(S.site.intro[i]?.t || '')}">${i === 2 ? '<small>Mit / fängst du eine neue Zeile an.</small>' : ''}</label><label class="f"><span>Einspieler ${i + 1}: Zeile darunter</span><input id="st-d${i}" maxlength="60" value="${esc(S.site.intro[i]?.d || '')}"></label>`).join('')}<label class="f"><span>Admin-PIN</span><input id="st-pin" inputmode="numeric" maxlength="8" value="${esc(S.site.pin)}"></label>${legal.map(([k, n]) => `<label class="f"><span>${n}</span><textarea id="st-${k}" rows="9">${esc(S.site[k])}</textarea></label>`).join('')}<button type="button" class="btn red" data-site>Speichern</button></form>
   <h2 class="sk sub">Sicherung</h2><p class="note" style="margin:10px 0 14px">Kopier den Inhalt der ganzen App und füge ihn auf einem anderen Gerät wieder ein.</p><div class="two"><button class="btn dk sm" data-exp>Kopieren</button><button class="btn dk sm" data-imp>Einfügen</button></div><button class="more" data-reset style="margin-top:14px">Alles auf Anfang zurücksetzen</button>`;
  else body = `<div class="abar"><button class="btn red sm" data-new>${aTab === 'faq' ? 'Neue Frage' : aTab === 'socials' ? 'Neuer Link' : aTab === 'gallery' ? 'Neues Bild' : aTab === 'products' ? 'Neuer Artikel' : 'Neues Event'}</button>${ex ? '<button class="more" data-ex>Beispiele löschen</button>' : ''}</div>${list.map(line).join('') || '<div class="empty"><p>Noch leer. Leg oben los.</p></div>'}`;
  P.innerHTML = `<div class="adm"><h1 class="sk cr gl">Admin</h1><p class="lead">Tippe auf einen Eintrag, um ihn zu ändern.</p><div class="x atabs">${AT.map(([k, n]) => `<button data-at="${k}" ${k === aTab ? 'aria-current="true"' : ''}>${n}${['feedback', 'bewerb'].includes(k) && S[k].length ? ' (' + S[k].length + ')' : ''}</button>`).join('')}<i></i></div>${body}
   <p class="info">${durable ? '<b>Testversion:</b> Änderungen bleiben auf diesem Gerät gespeichert. Besucher auf anderen Handys sehen sie erst, wenn die App mit einer Datenbank online ist.' : '<b>Achtung:</b> In dieser Vorschau kann nichts dauerhaft gespeichert werden. Nach dem Neuladen ist alles wie am Anfang.'}</p><button class="more" data-out>Abmelden</button></div>`;
  P.scrollTop = y; const a = $('.atabs [aria-current]'), bar = $('.atabs i'); bar.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`; const w = $('.atabs'); w.scrollLeft = a.offsetLeft - w.clientWidth / 2 + a.offsetWidth / 2;
}
const shrink = file => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let d = c.toDataURL('image/webp', .84); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .85); ok(d); }; im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.src = u; });
function edit(id) {
  const kind = aTab, sc = SCH[kind], old = S[kind].find(x => x.id === id), d = old ? structuredClone(old) : { id: uid(), ...structuredClone(sc.neu) }; let dirty = false;
  const fld = ([k, l, t, o = {}]) => {
    const v = d[k] ?? '', a = `id="e-${k}" data-k="${k}" placeholder="${esc(o.ph || '')}"`, h = o.hint ? `<small>${esc(o.hint)}</small>` : '';
    if (t === 'toggle') return `<div class="swr"><span style="font-weight:600;color:#fff" id="l-${k}">${l}</span><button type="button" class="sw" role="switch" aria-labelledby="l-${k}" aria-checked="${!!v}" data-tg="${k}"></button></div>`;
    if (t === 'image') return `<div class="f" data-w="${k}"><span>${l}</span><div class="up"><span class="pv">${v ? `<img src="${esc(pic(v))}" alt="">` : '<span class="ph" style="display:block"></span>'}</span><label class="btn dk sm">Bild auswählen<input type="file" accept="image/*" data-img="${k}" aria-label="${l}"></label></div>${h}<small class="err" data-e="${k}" role="alert"></small></div>`;
    if (t === 'lineup') return `<div class="f"><span>${l}</span><div class="rows" id="rows"></div><button type="button" class="btn dk sm" data-add>DJ hinzufügen</button></div>`;
    if (t === 'select') return `<label class="f" data-w="${k}"><span>${l}</span><select ${a}>${Object.entries(o.o).map(([x, n]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${n}</option>`).join('')}</select>${h}</label>`;
    if (t === 'area') return `<label class="f"><span>${l}</span><textarea ${a}>${esc(v)}</textarea><small class="err" data-e="${k}" role="alert"></small>${h}</label>`;
    return `<label class="f" data-w="${k}"><span>${l}</span><input type="${t === 'url' ? 'text' : t}" ${t === 'url' ? 'inputmode="url" autocapitalize="off"' : ''} ${a} value="${esc(v)}">${h}<small class="err" data-e="${k}" role="alert"></small></label>`;
  };
  const flat = sc.f.flatMap(f => Array.isArray(f[0]) ? f : [f]);
  const o = sheet(`<form class="ed form"><h2 class="sk cr gl">${old ? sc.n + ' ändern' : aTab === 'faq' ? 'Neue Frage' : aTab === 'socials' ? 'Neuer Link' : aTab === 'products' ? 'Neuer Artikel' : (aTab === 'events' || aTab === 'gallery' ? 'Neues ' : '') + sc.n}</h2>${sc.f.map(f => Array.isArray(f[0]) ? `<div class="two">${f.map(fld).join('')}</div>` : fld(f)).join('')}${old ? `<button type="button" class="more" data-del style="justify-self:start">${sc.n} löschen</button>` : ''}</form>`,
    { label: sc.n, foot: '<button class="btn red" data-save style="width:100%;height:58px">Speichern</button>', guard: () => { if (!dirty) return true; toast('Noch nicht gespeichert.', 'Verwerfen', () => { dirty = false; close(true); }); return false; } });
  const el = o.el, rows = $('#rows', el);
  const drawRows = () => rows && (rows.innerHTML = d.lineup.map((a, i) => `<div><input data-l="${i},n" value="${esc(a.n)}" placeholder="Name" aria-label="DJ ${i + 1}"><input data-l="${i},t" type="time" value="${esc(a.t)}" aria-label="Uhrzeit"><button type="button" class="ic" data-rm="${i}" aria-label="Entfernen">${ico(I.x)}</button></div>`).join(''));
  const when = () => flat.forEach(([k, , , q]) => { if (q?.when) $(`[data-w="${k}"]`, el).hidden = !q.when(d); }); drawRows(); when();
  el.addEventListener('input', e => { const t = e.target; dirty = true; if (t.dataset.k) { const m = $(`[data-e="${t.dataset.k}"]`, el); if (m) m.textContent = ''; d[t.dataset.k] = t.value; when(); } if (t.dataset.l) { const [i, f] = t.dataset.l.split(','); d.lineup[i][f] = t.value; } });
  el.addEventListener('change', async e => { const k = e.target.dataset.img, f = e.target.files?.[0]; if (!k || !f) return; try { d[k] = await shrink(f); dirty = true; $('.pv', e.target.closest('.up')).innerHTML = `<img src="${d[k]}" alt="">`; $(`[data-e="${k}"]`, el).textContent = ''; } catch { $(`[data-e="${k}"]`, el).textContent = 'Das Bild lässt sich nicht öffnen. Nimm JPG, PNG oder WebP.'; } });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tg) { dirty = true; d[b.dataset.tg] = !d[b.dataset.tg]; b.setAttribute('aria-checked', d[b.dataset.tg]); }
    if ('add' in b.dataset) { d.lineup.push({ n: '', t: '' }); dirty = true; drawRows(); $(`[data-l="${d.lineup.length - 1},n"]`, el).focus(); }
    if (b.dataset.rm) { d.lineup.splice(+b.dataset.rm, 1); dirty = true; drawRows(); }
    if ('del' in b.dataset) { dirty = false; close(true); remove(kind, id); }
    if ('save' in b.dataset) store();
  });
  function store() {
    let bad; $$('.err', el).forEach(x => x.textContent = '');
    flat.forEach(([k, l, t, q]) => { const m = q?.req && !String(d[k] || '').trim() ? l + ' fehlt noch.' : t === 'url' && d[k] && !link(d[k]) ? 'Das ist kein gültiger Link.' : ''; if (m) { const x = $(`[data-e="${k}"]`, el); if (x) { x.textContent = m; x.style.color = '#ff8a7a'; bad ||= x; } } });
    if (bad) return bad.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (d.lineup) d.lineup = d.lineup.filter(a => a.n.trim()); delete d.sample;
    const i = S[kind].findIndex(x => x.id === d.id); i < 0 ? (kind === 'gallery' ? S[kind].unshift(d) : S[kind].push(d)) : S[kind][i] = d; dirty = false; save().then(drawAdmin); drawAdmin(); close(true); toast('Gespeichert');
  }
}
function remove(kind, id) { const i = S[kind].findIndex(x => x.id === id); if (i < 0) return; const [it] = S[kind].splice(i, 1); save(); drawAdmin(); toast('Gelöscht', 'Rückgängig', () => { S[kind].splice(i, 0, it); save(); drawAdmin(); }); }

/* ================= Klicks ================= */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.tab) return go(D.tab);
  if (D.ev) return openEvent(D.ev, $('.cov', b)); if (D.pr) return openProd(D.pr, $('.v3,img', b)); if (D.view) return openView(+D.view);
  if (D.legal) return sheet(`<div class="ed"><h2 class="sk cr gl" style="margin-bottom:22px">${legal.find(l => l[0] === D.legal)[1]}</h2><div class="txt">${paras(S.site[D.legal])}</div></div>`, { label: D.legal });
  const keep = (id, fn) => { const p = $(id), y = p.scrollTop; fn(); p.scrollTop = y; };
  const move = (i) => { b.parentElement.style.setProperty('--i', i); $$('button', b.parentElement).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  if (D.evt) { evTab = +D.evt; move(evTab); return setTimeout(() => keep('#p-events', drawEvents), calm ? 0 : 260); }
  if (D.cat) { cat = D.cat; move($$('button', b.parentElement).indexOf(b)); return setTimeout(() => keep('#p-shop', drawShop), calm ? 0 : 260); }
  if (D.fq) { fqTab = +D.fq; move(fqTab); const [f, g] = $$('#p-faq .wrap > div:not(.seg)'); f.hidden = !!fqTab; g.hidden = !fqTab; if (!calm) (fqTab ? g : f).animate([{ transform: `translateX(${fqTab ? 60 : -60}%)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.85,.2,1)' }); return; }
  if ('again' in D) { sent = false; return keep('#p-faq', drawFaq); }
  if (D.act === 'fb') { S.feedback.push({ id: uid(), at: Date.now(), ev: $('#fb-ev').value, s: +$('#fb-s').value, l: +$('#fb-l').value, c: +$('#fb-c').value, t: $('#fb-t').value.trim(), n: $('#fb-n').value.trim() }); sent = true; return setTimeout(() => { save(); drawAdmin(); }, 520); }
  if (D.act === 'login') return setTimeout(login, 420);
  if (D.at) { aTab = D.at; $('#p-admin').scrollTop = 0; return drawAdmin(); }
  if (D.ed) return edit(D.ed); if ('new' in D) return edit();
  if (D.on) { const it = S[aTab].find(x => x.id === D.on); it.online = !it.online; b.setAttribute('aria-checked', it.online); toast(it.online ? 'Sichtbar' : 'Versteckt'); return save(); }
  if (D.mv) { const [i, k] = D.mv.split(',').map(Number), L = S[aTab]; [L[i], L[i + k]] = [L[i + k], L[i]]; save(); return drawAdmin(); }
  if ('ex' in D) { const L = S[aTab]; S[aTab] = L.filter(x => !x.sample); save(); drawAdmin(); const k = aTab; return toast('Beispiele gelöscht', 'Rückgängig', () => { S[k] = L; save(); drawAdmin(); }); }
  if (D.fbdel) return remove('feedback', D.fbdel); if (D.bwdel) return remove('bewerb', D.bwdel); if ('bewerb' in D) return openBewerb();
  if ('out' in D) { open = false; try { sessionStorage.removeItem('s78'); } catch { } $('#p-admin').scrollTop = 0; return drawAdmin(); }
  if ('site' in D) return saveSite();
  if ('exp' in D) { const t = JSON.stringify(S); return navigator.clipboard?.writeText(t).then(() => toast('Kopiert'), () => ioSheet(t)) ?? ioSheet(t); }
  if ('imp' in D) return ioSheet('');
  if ('reset' in D) { const o = S; S = structuredClone(DEFAULTS); save(); drawAdmin(); return toast('Zurückgesetzt', 'Rückgängig', () => { S = o; save(); drawAdmin(); }); }
});
function ioSheet(t) { const o = sheet(`<div class="ed form"><h2 class="sk cr gl">Sicherung</h2><label class="f"><span>${t ? 'Markieren und kopieren' : 'Gesicherten Inhalt hier einfügen'}</span><textarea id="io" rows="12">${esc(t)}</textarea></label><p class="note" id="iom" role="alert"></p></div>`, { label: 'Sicherung', foot: t ? '' : '<button class="btn red" id="iob" style="width:100%;height:58px">Übernehmen</button>' }); if (!t) $('#iob', o.el).onclick = () => { try { const v = JSON.parse($('#io').value); if (v.v !== 1 || !Array.isArray(v.events)) throw 0; S = { ...structuredClone(DEFAULTS), ...v }; save(); drawAdmin(); close(true); toast('Übernommen'); } catch { $('#iom').textContent = 'Das ist keine Sicherung aus dieser App.'; } }; }
const login = () => { const v = $('#pin').value; if (v === S.site.pin) { open = true; try { sessionStorage.setItem('s78', '1'); } catch { } drawAdmin(); $('.adm').animate?.([{ transform: 'translateX(40%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: calm ? 0 : 420, easing: 'cubic-bezier(.2,.85,.2,1)' }); } else { $('#pinmsg').textContent = v ? 'Die PIN stimmt nicht.' : 'Gib zuerst die PIN ein.'; $('#pinmsg').style.color = '#ff8a7a'; } };
const saveSite = () => { ['email', 'pin', ...legal.map(l => l[0])].forEach(k => S.site[k] = $('#st-' + k).value.trim()); if (!S.site.pin) S.site.pin = '7878'; S.site.intro = [0, 1, 2].map(i => ({ t: $('#st-w' + i).value.trim(), d: $('#st-d' + i).value.trim() })); save(); toast('Gespeichert'); };
document.addEventListener('submit', e => e.preventDefault()); // Formulare laufen nur ueber Knoepfe, das klappt auch in eingeschraenkten Vorschauen
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; if (e.target.id === 'pin') { e.preventDefault(); login(); } else if (e.target.matches?.('.ed input:not([type=file])')) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('input', e => { if (e.target.type === 'range') { e.target.style.setProperty('--v', e.target.value * 10 + '%'); e.target.parentElement.querySelector('output').textContent = e.target.value; } });
const typing = e => e.target.matches?.('input:not([type=range],[type=checkbox],[type=file]),textarea'); addEventListener('focusin', e => typing(e) && document.body.classList.add('kb')); addEventListener('focusout', () => document.body.classList.remove('kb'));

/* ================= 3D-Fahrt ================= */
const pg = $('#p-start'), story = $('.story'), cv = $('.stage canvas'); let st = null, P = 0, t0 = 0, last = 0, running = false, intro = calm ? 1 : 0, slow = 0, n = 0, lastO = -1;
let sH = 1, vH = 1, O = null; // gemerkte Masse und Elemente
const STOPS = [0, 1.11, 1.57, 2.03, STAGE_END]; // Standbilder, wenn das Handy "Bewegung reduzieren" eingestellt hat
// Namen so gross wie moeglich, aber nie breiter als der Bildschirm
const oneLine = (el, W, max) => { if (!el || !W) return; el.style.whiteSpace = 'nowrap'; el.style.fontSize = '100px'; const r = document.createRange(); r.selectNodeContents(el); const k = r.getBoundingClientRect().width / (el.getBoundingClientRect().width / el.offsetWidth || 1), z = Math.min(max, 100 * W / Math.max(1, k)); el.style.fontSize = Math.max(18, z) + 'px'; if (z < 18) el.style.whiteSpace = 'normal'; }; // Eventname in einer Zeile, nur sehr lange Namen brechen um
const fitLu = () => { oneLine($('#lineup .nm'), .8 * pg.clientWidth, Math.min(40, pg.clientHeight * .05)); const sp = $$('#lineup li span'), n = sp.length, max = n > 1 ? Math.min(.84, 3.4 / n) : (sp[0]?.textContent.length || 0) > 10 ? 1 : 1.8, W = .88 * pg.clientWidth; const one = n === 1; sp.forEach(x => { x.parentNode.style.setProperty('--k', 1); if (one) x.style.width = 'min-content'; }); const w = sp.map(x => x.offsetWidth); sp.forEach((x, i) => { x.style.width = ''; x.parentNode.style.setProperty('--k', Math.min(max, W / Math.max(1, w[i])).toFixed(3)); }); };
const measure = () => { fitLu(); sH = story.offsetHeight; vH = pg.clientHeight; const L = $('#lineup'); O = { W: pg.clientWidth, hero: $('#hero'), motto: $('.motto'), say: $$('#say>div'), L, top: $('.lutop'), li: $$('li', L), end: [$('.when', L), ...$$('p,.btn,.cue', L)] }; };
const target = () => clamp(pg.scrollTop / Math.max(1, sH - vH)) * STAGE_END;
const calmP = () => STOPS.reduce((a, b) => Math.abs(b - P) < Math.abs(a - P) ? b : a);
function overlay(force) {
  const p = calm ? calmP() : P; if (!force && Math.abs(p - lastO) < 1e-4 && intro === 1) return; lastO = p; if (force || !O) measure();
  const put = (el, o, tr) => { if (!el) return; el.style.opacity = o; el.style.visibility = o < .01 ? 'hidden' : 'visible'; if (tr != null) el.style.transform = tr; };
  const o = oldP(p), W = O.W, h = (1 - seg(o, .05, .5)) * seg(intro, .7, 1); put(O.hero, h, `translateY(${(1 - h) * 40}px)`); put(O.motto, h, `translateX(${(h - 1) * 60}px)`);
  if (!st) { const im = $('.still'), lg = $('.stage .lg'); if (im) im.style.opacity = 1 - .72 * seg(p, .2, .6); if (lg) lg.style.opacity = 1 - seg(p, .2, .5); }
  O.say.forEach((el, i) => { const k = seg(p, ...WORD_T[i]), a = eo(seg(k, .14, .4)), z = seg(k, .7, .86); put(el, k > 0 && k < 1 ? seg(k, .16, .34) * (1 - z) : 0, `translate3d(-50%,${(a - 1) * 20 + z * z * 90}px,0) scale(${.25 + .75 * a + z * .3})`); });
  put(O.L, seg(o, 3.1, 3.3)); put(O.top, seg(o, 3.2, 3.6)); O.top.style.transform = `scaleX(${.6 + .4 * eo(seg(o, 3.2, 3.8))})`;
  O.li.forEach((li, i) => { const g = i * Math.min(.08, .32 / O.li.length), t = eo(seg(o, 3.15 + g, 3.6 + g)); li.style.transform = `translate3d(${(1 - t) * (i % 2 ? 1 : -1) * W}px,0,0)`; });
  O.end.forEach(x => put(x, seg(o, 3.55, 3.85)));
}
const seen = () => !document.hidden && !stack.length && pager.scrollLeft < pager.clientWidth * .98 && pg.scrollTop < sH;
function wake() { if (!running && st && seen()) { running = true; last = 0; requestAnimationFrame(frame); } }
function frame(now) {
  if (!seen()) { running = false; return; } requestAnimationFrame(frame);
  const dt = last ? now - last : 16; last = now; t0 += Math.min(dt, 50) / 1000; if (intro < 1) intro = Math.min(1, intro + Math.min(dt, 50) / 2100);
  { const m = Math.min(dt, 60) * .00065; P += clamp((target() - P) * (1 - Math.exp(-dt / 130)), -m, m); } // weich folgen, auch bei schnellen Wischern nie rasen
  if (Math.abs(target() - P) < 5e-4) P = target();
  st.render(calm ? calmP() : P, t0, intro, calm); overlay();
  if (intro === 1 && dt < 200) { slow += dt; if (++n === 40) { if (slow / n > 21.500 && st.dpr > 1) st.setDpr(Math.max(1, st.dpr * .8)); slow = n = 0; } } // zu langsam? Aufloesung runter
}
const size = () => { const s = $('.stage'); st?.resize(s.clientWidth, s.clientHeight); fit(); if (cur >= 0) pager.scrollLeft = cur * pager.clientWidth; overlay(true); };
async function start3d() {
  try {
    await document.fonts.load('20px Sektor'); st = createStage(cv, { logo: ASSETS.logo, glyphs: ASSETS.glyphs, hand: Uint8Array.from(atob(ASSETS.hand), c => c.charCodeAt(0)).buffer }); st.setWords(S.site.intro.map(w => w.t)); size();
    [2.9, 2.03, 1.57, 1.11, .6].forEach(p => st.render(p, 0, 1)); st.render(0, 0, intro);  // Shader vorab bauen, damit nichts ruckelt
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); st = null; still(); });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') st?.look(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); });
    // Neigung: nur Bewegungen zaehlen. Die aktuelle Haltung wird schnell zur neuen Mitte, damit nichts versetzt stehen bleibt
    let b0 = null, g0 = 0, t0 = 0, ruhe; addEventListener('deviceorientation', e => {
      if (e.gamma == null || e.beta == null) return; const n = performance.now(), k = 1 - Math.exp(-(n - t0) / 3500); t0 = n;
      if (b0 == null || Math.abs(e.gamma - g0) > 50 || Math.abs(e.beta - b0) > 50) { b0 = e.beta; g0 = e.gamma; } else { b0 += (e.beta - b0) * k; g0 += (e.gamma - g0) * k; }
      st?.look(clamp((e.gamma - g0) / 30, -1, 1), clamp((b0 - e.beta) / 30, -1, 1)); clearTimeout(ruhe); ruhe = setTimeout(() => { b0 = null; st?.look(0, 0); }, 500);
    });
  } catch (err) { console.warn('3D nicht verfügbar', err); st = null; still(); }
}
const still = () => { cv.hidden = true; $('.stage').classList.add('flat'); if (!$('.still')) cv.insertAdjacentHTML('afterend', `<img class="still" src="${ASSETS.img.fallback}" alt="">`); intro = 1; pg.addEventListener('scroll', () => { P = target(); overlay(); }, { passive: true }); $('.motto').insertAdjacentHTML('afterend', `<div style="top:14%;padding:0 24px" class="lg">${LOGO.replace('<svg', '<svg fill="url(#chr)"')}</div>`); overlay(true); };
// Beim naechsten Event ist erst mal Schluss: Alles darunter (#rest) geht auf, sobald die Seite dort still steht. So rutscht kein Wisch vorbei.
let finger = false, ht = 0; const auf = v => pg.classList.toggle('auf', v), settle = () => { if (finger || pg.scrollTop < sH - vH - 2) return; if (st && !calm && running && P < STAGE_END - .12) return later(); auf(true); }, later = () => { clearTimeout(ht); ht = setTimeout(settle, 140); };
pg.addEventListener('scroll', () => { wake(); if (pg.scrollTop < sH - vH * 1.5) auf(false); later(); }, { passive: true });
pg.addEventListener('touchstart', () => { settle(); finger = true; }, { passive: true });
for (const t of ['touchend', 'touchcancel']) pg.addEventListener(t, e => { finger = e.touches.length > 0; later(); }, { passive: true });
$('#rest').addEventListener('focusin', () => auf(true)); // Tastatur und Vorlesehilfen kommen immer hin
 document.addEventListener('visibilitychange', wake);
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(size, 120); });

/* ================= Los ================= */
(async () => {
  await load(); drawPublic(); drawAdmin(); const h = TABS.findIndex(t => '#' + t[0] === location.hash); pager.scrollLeft = Math.max(0, h) * pager.clientWidth; setCur(Math.max(0, h)); ind.style.transform = `translateX(${Math.max(0, h) * 100}%)`;
  document.fonts.ready.then(() => { fit(); measure(); }); if (h > 0) await new Promise(ok => { const t = setTimeout(ok, 2500); pager.addEventListener('scroll', () => { if (pager.scrollLeft < pager.clientWidth * .9) { clearTimeout(t); ok(); } }); }); await start3d(); wake(); setInterval(() => { if (!stack.length && !dr && mood() !== shown) drawPublic(); }, 6e4);
})();
}
