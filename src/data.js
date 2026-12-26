/* Startinhalte. Alles hier laesst sich in der App unter "Admin" aendern. Bilder: 'a:name' = eingebautes Bild. */
const DEFAULTS = {
  v: 1, mig: 5,
  site: {
    pin: '7878', email: '', city: 'Villingen-Schwenningen',
    // Einspieler im Tunnel: t = 3D-Wort ("/" macht eine neue Zeile), d = kleine Zeile darunter. Bei Wort 1 geht das Neon aus, bei Wort 2 pumpt es im Takt.
    intro: [
      { t: 'Licht aus', d: 'One night. No thoughts.' },
      { t: 'Bass an', d: 'No mercy. Just techno.' },
      { t: 'Schranz / Bounce / Hard Techno', d: 'Our taste, your pleasure' }
    ],
    impressum: `Angaben gemäß § 5 DDG

[Name oder Firma eintragen]
[Straße und Hausnummer]
[PLZ und Ort]

Vertreten durch: [Name]

Kontakt
E-Mail: [E-Mail-Adresse]
Telefon: [Telefonnummer]

Umsatzsteuer-ID gemäß § 27 a UStG: [falls vorhanden]

Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV: [Name, Anschrift]

Wir nehmen nicht an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teil.`,
    privacy: `Verantwortlich
[Name, Anschrift und E-Mail wie im Impressum]

Was gespeichert wird
Diese App setzt keine Tracking-Cookies und lädt keine Schriften oder Skripte von fremden Servern. Inhalte und Einstellungen liegen im Speicher deines Browsers.

Feedback
Wenn du Feedback abschickst, verarbeiten wir deine Angaben, um unsere Events zu verbessern (Art. 6 Abs. 1 lit. f DSGVO). Der Name ist freiwillig.

DJ-Bewerbung
Wenn du dich als DJ bewirbst, verarbeiten wir deine Angaben, um über ein Booking zu entscheiden (Art. 6 Abs. 1 lit. b DSGVO).

Externe Links
Tickets, Shop, Karten und Social Media öffnen Seiten anderer Anbieter. Dort gelten deren Datenschutzhinweise.

Hosting
[Hosting-Anbieter eintragen]

Deine Rechte
Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Beschwerde bei einer Aufsichtsbehörde.`,
    terms: `Tickets und Merch
Tickets und Artikel werden über externe Anbieter verkauft. Vertragspartner und Bedingungen findest du dort beim Kauf.

Hausordnung
Kein Platz für Rassismus, Sexismus, Homophobie, Transfeindlichkeit oder Gewalt. Wer andere belästigt, fliegt raus.
Waffen, Glasflaschen, Pyrotechnik und Drogen sind verboten.
Den Anweisungen von Personal und Security ist zu folgen.
Bei Verstößen gibt es Hausverbot, der Eintritt wird nicht erstattet.

[Eigene Regeln ergänzen]`
  },
  events: [
    { id: 'e-2612', title: 'SEKTOR 78', cover: 'a:poster', date: '2026-12-26', start: '20:00', end: '', venue: '', street: 'Färberstraße 57', city: '78050 Villingen-Schwenningen', map: '',
      lineup: [{ n: 'ARKI29', t: '' }, { n: 'EXOTIX', t: '' }, { n: 'MOXY56', t: '' }, { n: 'SEBI', t: '' }], genre: 'Hard Techno', age: '', price: '5 € ab 21 Uhr, davor frei',
      desc: 'Die Nacht wird laut, der Bass wird brutal!\nUnsere DJs sind ready, euch eine unvergessliche Hard-Techno-Nacht zu liefern.\n\n20:00 bis 21:00 Uhr: freier Eintritt\nAb 21:00 Uhr: 5 €, nur Abendkasse\n\nNO MERCY. JUST TECHNO.', tickets: 'abendkasse', url: '', online: true },
    { id: 'e-x1', sample: true, title: 'Schranz', cover: 'a:ex1', date: '2027-01-30', start: '22:00', end: '05:00', venue: 'Location folgt', street: '', city: 'Villingen-Schwenningen', map: '', lineup: [], genre: 'Schranz', age: '18', price: 'ab 10 €', desc: 'Beispiel-Event, damit du den Ablauf testen kannst. Im Admin bearbeiten oder löschen.', tickets: 'link', url: 'https://stagedates.com/', online: true },
    { id: 'e-x2', sample: true, title: 'Bounce', cover: 'a:ex2', date: '2027-02-27', start: '22:00', end: '05:00', venue: 'Location folgt', street: '', city: 'Singen', map: '', lineup: [], genre: 'Bounce, Hard Techno', age: '18', price: 'ab 10 €', desc: 'Beispiel-Event, damit du den Ablauf testen kannst. Im Admin bearbeiten oder löschen.', tickets: 'bald', url: '', online: true },
    { id: 'e-x3', sample: true, title: 'Hard', cover: 'a:ex3', date: '2027-04-17', start: '21:00', end: '04:00', venue: 'Location folgt', street: '', city: 'Villingen-Schwenningen', map: '', lineup: [], genre: 'Hard Techno', age: '18', price: 'ab 12 €', desc: 'Beispiel-Event, damit du den Ablauf testen kannst. Im Admin bearbeiten oder löschen.', tickets: 'link', url: 'https://stagedates.com/', online: true }
  ],
  products: [
    { id: 'p1', sample: true, model: 'tee', title: 'Herz-Shirt', cat: 'Kleidung', image: 'a:tee', price: '29,00 €', sizes: 'S, M, L, XL', desc: 'Beispiel-Artikel. Schweres schwarzes Shirt mit dem Chrom-Herz auf der Brust.', url: 'https://example.com/', sold: false, online: true },
    { id: 'p2', sample: true, model: 'hood', title: 'Logo-Hoodie', cat: 'Kleidung', image: 'a:hood', price: '55,00 €', sizes: 'S, M, L, XL', desc: 'Beispiel-Artikel. Schwarzer Hoodie mit Stachel-Logo.', url: 'https://example.com/', sold: false, online: true },
    { id: 'p5', sample: true, model: 'stickerpack', title: 'Sticker-Pack', cat: 'Sticker', image: 'a:pack', price: '6,00 €', sizes: '', desc: 'Beispiel-Artikel. Vier wetterfeste Sticker mit Herz, Logo und Sprüchen.', url: 'https://example.com/', sold: false, online: true },
    { id: 'p6', sample: true, model: 'sticker', title: 'Holo-Herz', cat: 'Sticker', image: 'a:holo', price: '3,00 €', sizes: '', desc: 'Beispiel-Artikel. Großer Sticker, der je nach Licht die Farbe wechselt.', url: 'https://example.com/', sold: false, online: true },
    { id: 'p3', sample: true, model: 'poster', title: 'Poster „No Mercy“', cat: 'Extras', image: 'a:print', price: '15,00 €', sizes: 'A2', desc: 'Beispiel-Artikel. Druck auf mattem Papier.', url: 'https://example.com/', sold: false, online: true },
    { id: 'p4', sample: true, model: 'heart', title: 'Ketten-Anhänger', cat: 'Extras', image: 'a:pend', price: '19,00 €', sizes: '', desc: 'Beispiel-Artikel. Das Herz mit Stachelkette als Anhänger.', url: '', sold: true, online: true }
  ],
  gallery: [
    { id: 'g1', image: 'a:dj1', cap: 'One night. No thoughts. Just vibes.', url: 'https://www.instagram.com/p/DhGiwLKlaSA/' },
    { id: 'g2', image: 'a:dj4', cap: 'ELEVEN × SEKTOR 78, Aftermovie von @lago.media', url: 'https://www.instagram.com/p/DhMDgBTszsa/' },
    { id: 'g3', image: 'a:dj2', cap: 'One night. No thoughts. Just vibes.', url: 'https://www.instagram.com/p/DhGiwLKlaSA/' },
    { id: 'g4', image: 'a:booth', cap: 'One night. No thoughts. Just vibes.', url: 'https://www.instagram.com/p/DhGiwLKlaSA/' },
    { id: 'g5', image: 'a:blue', cap: '', url: 'https://www.instagram.com/p/Dg8bg9ahBnT/' },
    { id: 'g6', image: 'a:dj3', cap: 'One night. No thoughts. Just vibes.', url: 'https://www.instagram.com/p/DhGiwLKlaSA/' },
    { id: 'g7', image: 'a:crowd', cap: 'She was on fire', url: 'https://www.instagram.com/p/DhD5Awnhnbt/' },
    { id: 'g8', image: 'a:bar', cap: 'One night. No thoughts. Just vibes.', url: 'https://www.instagram.com/p/DhGiwLKlaSA/' }
  ],
  socials: [
    { id: 's1', net: 'instagram', label: '@_sektor78', url: 'https://www.instagram.com/_sektor78/' }
  ],
  faq: [
    { id: 'f1', cat: 'Tickets', q: 'Wo bekomme ich Tickets?', a: 'Tippe beim Event auf „Zu den Tickets“. Du landest direkt beim Ticketanbieter. Steht dort „Abendkasse“, zahlst du einfach vor Ort.' },
    { id: 'f2', cat: 'Tickets', q: 'Gibt es eine Abendkasse?', a: 'Das steht bei jedem Event dabei. Wenn der Vorverkauf ausverkauft ist, gibt es an der Abendkasse meistens keine Karten mehr.' },
    { id: 'f3', cat: 'Tickets', q: 'Ich kann doch nicht. Bekomme ich mein Geld zurück?', a: 'Tickets sind in der Regel vom Umtausch ausgeschlossen, du kannst sie aber weitergeben. Wird ein Event abgesagt, bekommst du dein Geld über den Ticketanbieter zurück.' },
    { id: 'f4', cat: 'Einlass', q: 'Ab wie viel Jahren komme ich rein?', a: 'Ab 18, wenn beim Event nichts anderes steht. Bring einen gültigen Ausweis oder Führerschein mit. Fotos vom Ausweis reichen nicht.' },
    { id: 'f5', cat: 'Einlass', q: 'Gibt es einen Dresscode?', a: 'Nein. Schwarz geht immer, bequeme Schuhe sind wichtiger. Komm, wie du dich wohlfühlst.' },
    { id: 'f6', cat: 'Einlass', q: 'Was darf ich nicht mitbringen?', a: 'Glasflaschen, Dosen, eigene Getränke, Waffen, Pyrotechnik, Drogen, große Taschen und Profi-Kameras bleiben draußen. Am Eingang wird kontrolliert.' },
    { id: 'f7', cat: 'Einlass', q: 'Kann ich zwischendurch raus und wieder rein?', a: 'Meistens ja, mit Stempel oder Bändchen. Frag beim Rausgehen kurz an der Tür.' },
    { id: 'f8', cat: 'Vor Ort', q: 'Kann ich mit Karte zahlen?', a: 'Nimm sicherheitshalber Bargeld mit, vor allem für Abendkasse und Garderobe.' },
    { id: 'f9', cat: 'Vor Ort', q: 'Gibt es eine Garderobe?', a: 'Wenn die Location eine hat, ist sie am Eingang ausgeschildert. Wertsachen behältst du am besten bei dir.' },
    { id: 'f10', cat: 'Vor Ort', q: 'Darf ich filmen und fotografieren?', a: 'Kurze Clips sind okay, aber ohne Blitz und ohne fremde Gesichter. An manchen Abenden ist unser Foto-Team unterwegs. Wenn du nicht aufs Bild willst, sag einfach Bescheid.' },
    { id: 'f11', cat: 'Vor Ort', q: 'Wann spielt welcher DJ?', a: 'Die Zeiten stehen beim Event im Line-up, sobald sie fest sind. Komm lieber früh.' },
    { id: 'f12', cat: 'Sicherheit', q: 'Mir geht es nicht gut oder jemand belästigt mich. Was tun?', a: 'Geh sofort zur Bar, zur Tür oder zur Security. Wir helfen dir und stellen keine blöden Fragen. Im Notfall gilt immer: 112.' },
    { id: 'f13', cat: 'Sicherheit', q: 'Wie laut ist es?', a: 'Laut. Nimm Ohrstöpsel mit und mach Pausen. Trink zwischendurch Wasser.' },
    { id: 'f14', cat: 'Sicherheit', q: 'Ich habe etwas verloren.', a: 'Schreib uns auf Instagram, was fehlt und an welchem Abend du da warst. Wir schauen nach.' }
  ],
  feedback: [],
  bewerb: []
};
