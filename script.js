{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

/* Menü */
const burger = $('.burger'), nav = $('nav');
const menue = auf => { nav.classList.toggle('auf', auf); burger.setAttribute('aria-expanded', auf); burger.setAttribute('aria-label', auf ? 'Menü schließen' : 'Menü öffnen'); };
burger.addEventListener('click', () => menue(!nav.classList.contains('auf')));
nav.addEventListener('click', e => e.target.closest('a') && menue(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('auf')) { menue(false); burger.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.kopf')) menue(false); });

/* Aktuellen Abschnitt im Menü markieren */
const links = $$('nav a'), ziele = links.map(a => $(a.getAttribute('href')));
const markiere = () => {
  let n = -1;
  ziele.forEach((z, i) => { if (z.getBoundingClientRect().top < innerHeight * .35) n = i; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = links.length - 1;
  links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
};
addEventListener('scroll', markiere, { passive: true }); addEventListener('resize', markiere); markiere();

/* Kopieren */
$$('[data-kopie]').forEach(b => b.addEventListener('click', async () => {
  const quelle = $(b.dataset.kopie), text = quelle.dataset.wert || quelle.textContent, alt = b.dataset.alt ||= b.textContent;
  try { await navigator.clipboard.writeText(text); b.textContent = 'Kopiert'; }
  catch { getSelection().selectAllChildren(quelle); b.textContent = 'Markiert, bitte kopieren'; }
  setTimeout(() => b.textContent = alt, 2500);
}));

/* Netzkarte: Knoten abschalten, Nachricht sucht neuen Weg */
const kn = Object.fromEntries($$('.kn').map(g => [g.dataset.id, { g, x: +g.dataset.x, y: +g.dataset.y, an: true }]));
const kanten = $$('.netz line').map(l => ({ l, a: l.dataset.a, b: l.dataset.b }));
const START = 'D', ZIEL = 'O', lage = $('#lage'), bote = $('#bote'), ruhig = matchMedia('(prefers-reduced-motion:reduce)');
const weit = (a, b) => Math.hypot(kn[a].x - kn[b].x, kn[a].y - kn[b].y);
const suche = () => {
  const d = { [START]: 0 }, vor = {}, offen = new Set(Object.keys(kn).filter(k => kn[k].an));
  while (offen.size) {
    const u = [...offen].reduce((p, k) => (d[k] ?? 1e9) < (d[p] ?? 1e9) ? k : p);
    if (d[u] === undefined) return null;
    if (u === ZIEL) break;
    offen.delete(u);
    for (const { a, b } of kanten) { const v = a === u ? b : b === u ? a : 0; if (v && offen.has(v)) { const n = d[u] + weit(u, v) + 2000; if (n < (d[v] ?? 1e9)) { d[v] = n; vor[v] = u; } } }
  }
  const w = [ZIEL]; while (w[0] !== START) w.unshift(vor[w[0]]);
  return w;
};
let lauf = 0;
const sende = w => {
  cancelAnimationFrame(lauf); bote.style.display = 'none';
  if (!w || ruhig.matches) return;
  bote.style.display = ''; let t0;
  const teil = w.slice(1).map((k, i) => weit(w[i], k)), ges = teil.reduce((a, b) => a + b);
  const schritt = t => {
    t0 ??= t; let s = (t - t0) * .32, i = 0;
    if (s >= ges) { bote.style.display = 'none'; return; }
    while (s > teil[i]) s -= teil[i++];
    const p = kn[w[i]], q = kn[w[i + 1]], f = s / teil[i];
    bote.setAttribute('cx', p.x + (q.x - p.x) * f); bote.setAttribute('cy', p.y + (q.y - p.y) * f);
    lauf = requestAnimationFrame(schritt);
  };
  lauf = requestAnimationFrame(schritt);
};
const zeichne = () => {
  const w = suche(), aus = Object.values(kn).filter(k => !k.an).length;
  for (const { l, a, b } of kanten) {
    const i = w ? w.indexOf(a) : -1;
    l.classList.toggle('weg', i >= 0 && (w[i + 1] === b || (i > 0 && w[i - 1] === b)));
    l.classList.toggle('tot', !kn[a].an || !kn[b].an);
  }
  for (const k in kn) { kn[k].g.classList.toggle('aus', !kn[k].an); if (kn[k].g.hasAttribute('tabindex')) kn[k].g.setAttribute('aria-pressed', !kn[k].an); }
  const n = w ? w.length - 2 : 0, z = n === 1 ? 'einen Knoten' : n + ' Knoten';
  lage.textContent = !w ? 'Zu viele Knoten sind ausgefallen: Von Bad Malente nach Röbel führt kein Weg mehr. Je dichter das Netz, desto seltener passiert das.'
    : aus ? `${aus === 1 ? 'Ein Knoten ist' : aus + ' Knoten sind'} ausgefallen. Die Nachricht erreicht Röbel trotzdem, jetzt über ${z}.`
    : `Eine Nachricht läuft von Bad Malente über ${z} nach Röbel. Tippen Sie auf einen Knoten, um ihn ausfallen zu lassen.`;
  $('#neu').hidden = !aus; sende(w);
};
for (const k in kn) {
  if (k === START || k === ZIEL) { kn[k].g.classList.add('ende'); continue; }
  const g = kn[k].g, um = () => { kn[k].an = !kn[k].an; zeichne(); };
  g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', (g.dataset.name || 'Knoten') + ' abschalten');
  g.addEventListener('click', um);
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); um(); } });
}
$('#neu').addEventListener('click', () => { for (const k in kn) kn[k].an = true; zeichne(); });
zeichne();
}
