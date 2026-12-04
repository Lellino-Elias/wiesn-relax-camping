/* Wiesn-Relax-Camping · Startseite. Kein Framework, keine fremden Anfragen. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MAIL = 'info@wiesn-relax-camping.at';
  const euro = (n) => n.toFixed(2).replace('.', ',') + ' €';
  const kurz = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));

  /* ---------- Kopf ---------- */
  const kopf = $('#kopf'), nav = $('#nav'), menue = $('.menue');
  const kopfStand = () => kopf.classList.toggle('fest', scrollY > 40);
  addEventListener('scroll', kopfStand, { passive: true }); kopfStand();
  const menueZu = () => { nav.classList.remove('offen'); menue.setAttribute('aria-expanded', 'false'); };
  menue.addEventListener('click', () => {
    const auf = !nav.classList.contains('offen');
    nav.classList.toggle('offen', auf); menue.setAttribute('aria-expanded', String(auf));
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menueZu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menueZu(); });

  /* ---------- Winteraktion: verschwindet nach dem letzten Tag von selbst ---------- */
  $$('[data-bis]').forEach((el) => {
    const ende = new Date(el.dataset.bis + 'T23:59:59');
    if (new Date() > ende) el.hidden = true;
  });

  /* ---------- Bilder dezent aufdecken ---------- */
  const auf = $$('.auf');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    auf.forEach((el) => io.observe(el));
  } else auf.forEach((el) => el.classList.add('da'));

  /* ---------- Nach dem Laden alle Bilder im Hintergrund holen ---------- */
  const vorladen = () => $$('img[loading="lazy"]').forEach((img, i) => setTimeout(() => { img.loading = 'eager'; }, i * 60));
  const wennRuhig = () => ('requestIdleCallback' in window ? requestIdleCallback(vorladen, { timeout: 1200 }) : setTimeout(vorladen, 300));
  if (document.readyState === 'complete') wennRuhig(); else addEventListener('load', wennRuhig, { once: true });

  /* ---------- Zähler (Rechner und Gruppenzettel) ---------- */
  const ausgabe = (nm) => $('output[data-wert="' + nm + '"]');
  const wert = (nm) => +ausgabe(nm).textContent;
  const setze = (nm, v) => {
    const o = ausgabe(nm);
    const mn = +o.dataset.min, mx = +o.dataset.max;
    v = Math.max(mn, Math.min(mx, v)); o.textContent = v;
    const [minus, plus] = $$('.zk', o.parentElement);
    minus.disabled = v <= mn; plus.disabled = v >= mx;
  };
  document.addEventListener('click', (e) => {
    const k = e.target.closest('.zk'); if (!k) return;
    const o = $('output', k.parentElement);
    setze(o.dataset.wert, +o.textContent + +k.dataset.d);
    if (o.closest('#rechner')) rechne(); else runde();
  });

  /* ---------- Preisrechner: Ihr Stellplatz von oben ---------- */
  const rechner = $('#rechner'), kette = $('#kette'), summe = $('#summe');
  const P = { platz: 14, erw: 8, kind: 5.5, abgabe: 2, hund: 2, zelt: 6, zeltErw: 11, zeltKind: 9 };
  const zeige = (cls, n) => $$('.z-leute > .' + cls).forEach((g) => g.classList.toggle('an', +g.dataset.i < n));
  const mz = (n, eins, viele) => (n === 1 ? '1 ' + eins : n + ' ' + viele);
  function rechne() {
    const m = rechner.dataset.modus;
    const erw = wert('erw'), kind = wert('kind'), klein = wert('klein'), hund = wert('hund'), zelt = wert('zelt');
    let teile = [];
    if (m === 'stellplatz') {
      teile = [[P.platz, 'Stellplatz'], [erw * P.erw, mz(erw, 'Erwachsener', 'Erwachsene')]];
      if (kind) teile.push([kind * P.kind, mz(kind, 'Kind', 'Kinder')]);
      teile.push([erw * P.abgabe, 'Abgabe']);
      if (hund) teile.push([hund * P.hund, mz(hund, 'Hund', 'Hunde')]);
      if (zelt) teile.push([zelt * P.zelt, mz(zelt, 'Zelt', 'Zelte')]);
    } else if (m === 'zeltwiese') {
      teile = [[erw * P.zeltErw, mz(erw, 'Erwachsener', 'Erwachsene')]];
      if (kind) teile.push([kind * P.zeltKind, mz(kind, 'Kind', 'Kinder')]);
    }
    kette.innerHTML = teile.map(([b, t]) => '<span><b>' + kurz(b) + '</b>' + t + '</span>').join('<i>+</i>');
    const neu = euro(teile.reduce((s, [b]) => s + b, 0));
    if (neu !== summe.textContent) { summe.textContent = neu; summe.classList.remove('puls'); void summe.offsetWidth; summe.classList.add('puls'); }
    zeige('t-erw', m === 'glamping' ? 0 : erw); zeige('t-kind', m === 'glamping' ? 0 : kind);
    zeige('t-klein', m === 'stellplatz' ? klein : 0); zeige('t-hund', m === 'stellplatz' ? hund : 0); zeige('t-zelt', m === 'stellplatz' ? zelt : 0);
  }
  const form = $('#anfrage-form');
  const unterkunftZuModus = () => {
    const m = rechner.dataset.modus;
    form.unterkunft.value = m === 'glamping' ? 'Couple Glamping Lodge' : m === 'zeltwiese' ? 'Zeltplatz' : 'Stellplatz';
  };
  function modus(m) {
    rechner.dataset.modus = m;
    $$('.reiter-k').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modus === m)));
    rechne();
  }

  /* ---------- Ankunfts-Wahl: die Seite merkt sich, wie Sie kommen ---------- */
  function ankunft(weg, mitRechner) {
    document.documentElement.dataset.ankunft = weg;
    $$('.weg').forEach((w) => w.classList.toggle('gewaehlt', w.dataset.weg === weg));
    if (weg === 'gruppe') { form.unterkunft.value = 'Gruppe'; return; }
    if (mitRechner) modus(weg === 'glamping' ? 'glamping' : 'stellplatz');
    unterkunftZuModus();
  }
  $$('[data-weg]').forEach((el) => el.addEventListener('click', () => ankunft(el.dataset.weg, true)));
  $$('.reiter-k').forEach((b) => b.addEventListener('click', () => { modus(b.dataset.modus); ankunft(b.dataset.modus === 'glamping' ? 'glamping' : 'stellplatz', false); }));
  $$('[data-schnell]').forEach((b) => b.addEventListener('click', () => {
    const [e, k, kl, h, z] = b.dataset.schnell.split(',').map(Number);
    setze('erw', e); setze('kind', k); setze('klein', kl); setze('hund', h); setze('zelt', z); rechne();
  }));
  ['erw', 'kind', 'klein', 'hund', 'zelt', 'gp'].forEach((n) => setze(n, wert(n)));
  rechne();

  /* Rechner übergibt seine Zahlen an die Anfrage */
  $('#rechner-anfrage').addEventListener('click', () => {
    const m = rechner.dataset.modus;
    unterkunftZuModus();
    if (m === 'glamping') return;
    form.erw.value = wert('erw');
    form.kind.value = wert('kind') + (m === 'stellplatz' ? wert('klein') : 0);
    form.hund.value = m === 'stellplatz' ? wert('hund') : 0;
    const zusatz = [];
    if (m === 'stellplatz' && wert('klein')) zusatz.push('davon ' + wert('klein') + ' Kind(er) bis 4 Jahre');
    if (m === 'stellplatz' && wert('zelt')) zusatz.push(wert('zelt') + ' Zelt(e) zusätzlich am Stellplatz');
    if (zusatz.length && !form.text.value) form.text.value = zusatz.join(', ') + '.';
  });

  /* ---------- Post: fertige E-Mail im eigenen Programm der Gäste ---------- */
  const post = (betreff, zeilen) => { location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(betreff) + '&body=' + encodeURIComponent(zeilen.join('\n')); };
  const tag = (s) => (s ? s.split('-').reverse().join('.') : 'noch offen');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form, text = f.text.value.trim();
    post('Anfrage ' + f.unterkunft.value + (f.von.value ? ' ab ' + tag(f.von.value) : ''), [
      'Guten Tag Familie Steiner,', '', 'ich möchte bei Ihnen anfragen:', '',
      'Anreise: ' + tag(f.von.value), 'Abreise: ' + tag(f.bis.value), 'Unterkunft: ' + f.unterkunft.value,
      'Erwachsene: ' + (f.erw.value || 0), 'Kinder: ' + (f.kind.value || 0), 'Hunde: ' + (f.hund.value || 0),
    ].concat(text ? ['', text] : [], ['', 'Freundliche Grüße', f.name.value.trim()]));
  });

  /* ---------- Gruppenzettel und die Zeichnung „Die Wiese für Ihre Runde“ ---------- */
  const zettel = $('#zettel');
  const chipsVon = (g) => $$('.chip[data-gruppe="' + g + '"]', zettel);
  function runde() {
    const n = wert('gp'), halb = n > 30, punkte = halb ? Math.ceil(n / 2) : n;
    document.querySelectorAll('.g-p').forEach((p) => p.classList.toggle('an', +p.dataset.i < punkte));
    document.querySelector('#runde-zahl').textContent = n + ' Personen' + (halb ? '. Jeder Punkt steht für zwei.' : '');
    const wo = chipsVon('wo').filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent);
    document.querySelectorAll('.g-wo').forEach((g) => g.classList.toggle('an', wo.includes(g.dataset.wo)));
  }
  runde();
  zettel.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    if (c.hasAttribute('data-multi')) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    else chipsVon(c.dataset.gruppe).forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    runde();
  });
  zettel.addEventListener('submit', (e) => {
    e.preventDefault();
    const wahl = (g) => chipsVon(g).filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent);
    const wo = wahl('wo'), wann = $('#gruppe-wann').value.trim();
    ankunft('gruppe', false);
    post('Gruppenanfrage Wiesn-Relax-Camping', [
      'Guten Tag Familie Steiner,', '',
      'wir sind ' + (wahl('wer')[0] || 'eine Gruppe') + ' mit etwa ' + wert('gp') + ' Personen und planen ' + (wahl('was')[0] || 'einen gemeinsamen Aufenthalt') + ' bei Ihnen.',
      'Übernachten möchten wir ' + (wo.length ? wo.join(' und ') : 'nach Absprache') + '.',
      'Wunschzeitraum: ' + (wann || 'noch offen'), '',
      'Bitte melden Sie sich mit einem Vorschlag bei uns.', '', 'Freundliche Grüße', '',
    ]);
  });
})();
