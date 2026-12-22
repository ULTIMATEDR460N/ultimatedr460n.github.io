// Oberfläche der Pinnwand-Verwaltung. Karteninhalte gehen nur über value/textContent in die Seite.
import { github, GithubFehler } from './github.mjs';
import { baueDateien, pruefeKarten, zusammenfuehren } from './karten.mjs';
import { STATUS } from './seite.mjs';
import { DATENSCHUTZ, NUR_ANSEHEN, pruefeText } from './regeln.mjs';

const $ = (id) => document.getElementById(id);
const SCHLUESSEL = 'pinnwand.schluessel', ENTWURF = 'pinnwand.entwurf', DESIGN = 'pinnwand.design';
const DESIGNS = ['galaxie', 'nordlicht', 'polarnacht', 'amethyst', 'sunset', 'supernova', 'ocean', 'smaragd', 'sakura', 'vulkan', 'neon', 'graphit', 'mitternacht', 'schwarz', 'silberschwarz', 'goldschwarz', 'clean', 'mondlicht', 'sunrise', 'rose', 'gletscher', 'fruehling', 'minze', 'silberweiss', 'goldweiss'];

let api = null, online = null, entwurf = null, gewaehlt = null, beschaeftigt = false;
const kopie = (x) => JSON.parse(JSON.stringify(x));

function ampel(licht, art, text) {
  $('ampel').dataset.light = licht;
  $('status').className = `gx-status ${art}`;
  $('status').textContent = `● ${text}`;
}
function melde(text, fehler = false) {
  $('meldung').hidden = !text;
  $('meldung').className = `meldung${fehler ? ' bad' : ''}`;
  $('meldung').textContent = text;
  if (text) $('meldung').scrollIntoView({ block: 'nearest' });
}
function frage(text) {
  $('fragetext').textContent = text;
  const d = $('frage');
  d.showModal();
  return new Promise((ok) => {
    const ende = (antwort) => { d.onclose = null; d.close(); ok(antwort); };
    $('ja').onclick = () => ende(true);
    $('nein').onclick = () => ende(false);
    // Das Schließen-Signal der vorigen Rückfrage kann verspätet eintreffen: Solange diese offen ist, zählt es nicht.
    d.onclose = () => { if (!d.open) ok(false); };
  });
}

function aenderungen() {
  const alt = new Map(online.karten.apps.map((a) => [a.id, a]));
  const neu = entwurf.apps.filter((a) => !alt.has(a.id)).map((a) => `Neu: ${a.name}`);
  const geaendert = entwurf.apps.filter((a) => alt.has(a.id) && JSON.stringify(a) !== JSON.stringify(alt.get(a.id))).map((a) => `Geändert: ${a.name}`);
  const weg = online.karten.apps.filter((a) => !entwurf.apps.some((b) => b.id === a.id)).map((a) => `Entfernt: ${a.name}`);
  return [...neu, ...geaendert, ...weg];
}

function merke() {
  if (aenderungen().length) localStorage.setItem(ENTWURF, JSON.stringify({ basis: online.karten, karten: entwurf }));
  else localStorage.removeItem(ENTWURF);
}

function zeigeLeiste() {
  const n = aenderungen().length;
  $('anzahl').textContent = n ? `${n} ${n === 1 ? 'Änderung' : 'Änderungen'} offen` : 'Alles veröffentlicht';
  $('veroeffentlichen').disabled = !n || beschaeftigt;
  $('verwerfen').disabled = !n || beschaeftigt;
}

function zeigeListe() {
  const such = $('suche').value.trim().toLowerCase();
  $('projekte').replaceChildren(...entwurf.apps.filter((a) => a.name.toLowerCase().includes(such)).map((a) => {
    const li = document.createElement('li'), b = document.createElement('button');
    const punkt = document.createElement('i'), name = document.createElement('span'), st = document.createElement('small');
    b.type = 'button';
    b.setAttribute('aria-current', String(a.id === gewaehlt));
    punkt.dataset.status = a.status;
    name.textContent = a.name || '(ohne Namen)';
    st.textContent = STATUS[a.status]?.text ?? a.status;
    b.append(punkt, name, st);
    b.onclick = () => waehle(a.id);
    li.append(b);
    return li;
  }));
  zeigeLeiste();
}

const karte = () => entwurf.apps.find((a) => a.id === gewaehlt);

function waehle(id) {
  gewaehlt = id;
  const a = karte();
  $('detail').hidden = !a;
  $('arbeit').classList.toggle('offen', !!a);
  if (a) {
    $('f-name').value = a.name;
    $('f-status').value = a.status;
    $('f-bereich').value = a.bereich;
    $('f-kurz').value = a.kurz;
    $('f-neu').value = (a.neu ?? []).join('\n');
    $('f-tags').value = (a.tags ?? []).join(', ');
  }
  zeigeListe();
}

const liste = (text, trenner) => text.split(trenner).map((s) => s.trim()).filter(Boolean);
const FELDER = {
  'f-name': (a, v) => { a.name = v; }, 'f-status': (a, v) => { a.status = v; }, 'f-bereich': (a, v) => { a.bereich = v; },
  'f-kurz': (a, v) => { a.kurz = v; }, 'f-neu': (a, v) => { a.neu = liste(v, '\n'); }, 'f-tags': (a, v) => { a.tags = liste(v, ','); },
};

function zeige() {
  $('f-status').replaceChildren(...Object.entries(STATUS).map(([id, s]) => new Option(s.text, id)));
  $('f-bereich').replaceChildren(...entwurf.bereiche.map((b) => new Option(b.name, b.id)));
  $('anmeldung').hidden = true;
  $('arbeit').hidden = false;
  $('leiste').hidden = false;
  waehle(entwurf.apps.some((a) => a.id === gewaehlt) ? gewaehlt : null);
}

function anmeldung() {
  api = online = entwurf = gewaehlt = null;
  $('anmeldung').hidden = false;
  $('arbeit').hidden = true;
  $('leiste').hidden = true;
  ampel('red', 'bad', 'OFFLINE');
}

function fehler(e) {
  const bekannt = e instanceof GithubFehler;
  ampel('red', 'bad', 'FEHLER');
  melde(bekannt ? e.message : `Unerwarteter Fehler: ${e.message}`, true);
}

/** Holt den Stand von GitHub. Offene Änderungen bleiben erhalten und gehen beim Zusammenführen vor. */
async function lade() {
  ampel('redyellow', 'warn', 'VERBINDE …');
  const neu = await api.lade();
  let offen = null;
  try { offen = JSON.parse(localStorage.getItem(ENTWURF)); } catch { localStorage.removeItem(ENTWURF); }
  online = neu;
  let konflikte = [];
  if (offen) {
    const z = zusammenfuehren(offen.basis, neu.karten, offen.karten);
    entwurf = z.karten;
    konflikte = z.konflikte;
  } else entwurf = kopie(neu.karten);
  merke();
  zeige();
  ampel('green', 'ok', 'ONLINE');
  return konflikte;
}

async function verbinde(schluessel) {
  api = github(schluessel);
  try {
    melde('');
    await lade();
    localStorage.setItem(SCHLUESSEL, schluessel);
    $('schluessel').value = '';
  } catch (e) {
    if (e.code === 'schluessel') { localStorage.removeItem(SCHLUESSEL); anmeldung(); }
    else if (!online) $('anmeldung').hidden = false;
    fehler(e);
  }
}

function pruefeAlles(dateien) {
  const f = pruefeKarten(entwurf);
  for (const a of entwurf.apps) {
    const fund = pruefeText(JSON.stringify(a), DATENSCHUTZ)[0];
    if (fund) f.push(`${a.name}: ${fund.art} gehört nicht auf eine öffentliche Seite (${fund.treffer})`);
  }
  if (dateien && !f.length) {
    const fund = pruefeText(dateien['index.html'], [...DATENSCHUTZ, ...NUR_ANSEHEN])[0];
    if (fund) f.push(`Seite: ${fund.art} (${fund.treffer})`);
  }
  return f;
}

async function veroeffentliche() {
  let f = pruefeAlles();
  const stand = new Map(online.stand.apps.map((a) => [a.id, { letzte: a.letzte, anzahl30: a.anzahl30, version: a.version }]));
  const bau = f.length ? null : baueDateien(entwurf, (id) => stand.get(id));
  if (bau) f = pruefeAlles(bau.dateien);
  if (f.length) return melde(`Nicht veröffentlicht:\n${f.join('\n')}`, true);
  if (!await frage(`Veröffentlichen?\n\n${aenderungen().join('\n')}`)) return;

  beschaeftigt = true;
  zeigeLeiste();
  ampel('redyellow', 'warn', 'SPEICHERE …');
  try {
    const kopf = await api.veroeffentliche(online.kopf, bau.dateien);
    // Als veröffentlicht gilt nur, was hochgeladen wurde; währenddessen Getipptes bleibt offen.
    online = { kopf, karten: JSON.parse(bau.dateien['karten.json']), stand: JSON.parse(bau.dateien['stand.json']) };
    merke();
    ampel('green', 'ok', 'ONLINE');
    melde('Veröffentlicht. Die Seite zeigt den neuen Stand in ein bis zwei Minuten.');
  } catch (e) {
    if (e.code !== 'veraltet') return fehler(e);
    const konflikte = await lade();
    melde(`${e.message} Nichts wurde überschrieben. Deine Änderungen sind noch da – bitte prüfen und noch einmal veröffentlichen.${konflikte.length ? `\nAn beiden Stellen geändert (deine Fassung steht bereit): ${konflikte.join(', ')}` : ''}`, true);
  } finally {
    beschaeftigt = false;
    if (entwurf) zeigeLeiste();
  }
}

for (const [id, setze] of Object.entries(FELDER)) {
  $(id).addEventListener('input', () => {
    const a = karte();
    if (!a) return;
    setze(a, $(id).value);
    merke();
    zeigeListe();
  });
}
$('suche').oninput = zeigeListe;
$('zurueck').onclick = () => waehle(null);
$('neu').onclick = () => {
  // Zeit und Zufall: Handy und PC dürfen nie dieselbe Kennung vergeben, sonst verschluckt eine die andere.
  const id = `projekt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  entwurf.apps.push({ id, name: 'Neues Projekt', bereich: entwurf.bereiche[0].id, status: 'idee', kurz: '', neu: [], tags: [] });
  $('suche').value = '';
  merke();
  waehle(id);
  $('f-name').select();
};
$('entfernen').onclick = async () => {
  const a = karte();
  if (!await frage(`„${a.name}“ von der Pinnwand entfernen? Sie verschwindet erst beim Veröffentlichen.`)) return;
  entwurf.apps = entwurf.apps.filter((x) => x.id !== a.id);
  merke();
  waehle(null);
};
$('veroeffentlichen').onclick = () => veroeffentliche().catch(fehler);
$('verwerfen').onclick = async () => {
  if (!await frage('Alle offenen Änderungen verwerfen?')) return;
  entwurf = kopie(online.karten);
  merke();
  melde('');
  zeige();
};
const neuLaden = () => lade().then((k) => melde(k.length ? `An beiden Stellen geändert (deine Fassung steht bereit): ${k.join(', ')}` : '')).catch(fehler);
$('neuladen').onclick = neuLaden;
$('abmelden').onclick = async () => {
  if (!await frage('Zugangsschlüssel und offene Änderungen von diesem Gerät löschen?')) return;
  localStorage.removeItem(SCHLUESSEL);
  localStorage.removeItem(ENTWURF);
  melde('');
  anmeldung();
};
$('verbinden').onclick = () => { const s = $('schluessel').value.trim(); if (s) verbinde(s); };
$('schluessel').onkeydown = (e) => { if (e.key === 'Enter') $('verbinden').click(); };
window.addEventListener('offline', () => ampel('red', 'bad', 'OFFLINE'));
window.addEventListener('online', () => { if (api) neuLaden(); });

$('design').replaceChildren(...DESIGNS.map((d) => new Option(d[0].toUpperCase() + d.slice(1), d)));
const waehleDesign = (d) => { document.documentElement.dataset.theme = d; $('design').value = d; localStorage.setItem(DESIGN, d); };
waehleDesign(DESIGNS.includes(localStorage.getItem(DESIGN)) ? localStorage.getItem(DESIGN) : 'galaxie');
$('design').onchange = () => waehleDesign($('design').value);

(function tick() {
  const d = new Date();
  $('uhr').textContent = d.toLocaleTimeString('de-DE');
  setTimeout(tick, 1005 - d.getMilliseconds());
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const gespeichert = localStorage.getItem(SCHLUESSEL);
if (gespeichert) verbinde(gespeichert);
else anmeldung();
