// Kartendaten prüfen, die Seitendateien bauen und zwei Stände zusammenführen (PC und Browser).
import { STATUS, seite } from './seite.mjs';

const FELDER = ['id', 'name', 'bereich', 'status', 'kurz', 'neu', 'tags'];
const OHNE_STAND = { letzte: null, anzahl30: null, version: null };

export function pruefeKarten(k) {
  if (!k || typeof k.titel !== 'string' || !Array.isArray(k.bereiche) || !Array.isArray(k.apps)) return ['karten.json hat nicht den erwarteten Aufbau'];
  const fehler = [];
  const ids = new Set();
  for (const a of k.apps) {
    const wer = a?.name || a?.id || 'Karte ohne Namen';
    if (!/^[a-z0-9-]+$/.test(a?.id ?? '')) fehler.push(`${wer}: ungültige Kennung`);
    if (ids.has(a?.id)) fehler.push(`Doppelte App-Kennung: ${a.id}`);
    ids.add(a?.id);
    if (!String(a?.name ?? '').trim()) fehler.push(`${wer}: Name fehlt`);
    if (!STATUS[a?.status]) fehler.push(`Unbekannter Status bei ${wer}: ${a?.status}`);
    if (!k.bereiche.some((b) => b.id === a?.bereich)) fehler.push(`Unbekannter Bereich bei ${wer}: ${a?.bereich}`);
    if (typeof a?.kurz !== 'string' || !a.kurz.trim()) fehler.push(`${wer}: Kurztext fehlt`);
    for (const f of ['neu', 'tags']) {
      if (a?.[f] !== undefined && !(Array.isArray(a[f]) && a[f].every((x) => typeof x === 'string'))) fehler.push(`${wer}: ${f} muss eine Liste von Texten sein`);
    }
    const fremd = Object.keys(a ?? {}).filter((f) => !FELDER.includes(f));
    if (fremd.length) fehler.push(`${wer}: unbekanntes Feld ${fremd.join(', ')}`);
  }
  return fehler;
}

export const alsText = (karten) => JSON.stringify(karten, null, 2) + '\n';

/** standVon(id) liefert {letzte, anzahl30, version}: am PC aus Git, im Browser aus dem letzten stand.json. */
export function baueDateien(karten, standVon, jetzt = new Date()) {
  const apps = karten.apps.map((a) => ({ ...a, stand: standVon(a.id) ?? OHNE_STAND }));
  const standVom = jetzt.toISOString();
  const oeffentlich = {
    standVom,
    apps: apps.map((a) => ({ id: a.id, name: a.name, status: a.status, letzte: a.stand.letzte, anzahl30: a.stand.anzahl30, version: a.stand.version })),
  };
  return {
    apps,
    standVom,
    dateien: {
      'index.html': seite(karten, apps, standVom),
      'stand.json': JSON.stringify(oeffentlich, null, 2) + '\n',
      'karten.json': alsText(karten),
    },
  };
}

const fest = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((s) => [s, v[s]])) : v));
const gleich = (a, b) => fest(a) === fest(b);

/** Dreiwege je Karte: Wer gegenüber der Basis geändert hat, gilt; bei beiden gewinnt `fern`. */
export function zusammenfuehren(basis, lokal, fern) {
  const konflikte = [];
  const waehle = (b, l, f, name) => {
    if (gleich(l, b)) return f;
    if (gleich(f, b) || gleich(l, f)) return l;
    konflikte.push(name);
    return f;
  };
  const je = (k) => new Map(k.apps.map((a) => [a.id, a]));
  const b = je(basis), l = je(lokal), f = je(fern);
  const ids = [...new Set([...f.keys(), ...l.keys()])];
  const apps = ids.map((id) => waehle(b.get(id), l.get(id), f.get(id), (f.get(id) ?? l.get(id)).name)).filter(Boolean);
  const karten = { ...fern, apps };
  for (const feld of ['titel', 'untertitel', 'bereiche', 'impressum']) {
    const wert = waehle(basis[feld], lokal[feld], fern[feld], feld);
    if (wert === undefined) delete karten[feld];
    else karten[feld] = wert;
  }
  return { karten, konflikte };
}
