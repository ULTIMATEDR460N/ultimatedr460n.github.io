// Muster, die nicht auf eine öffentliche Seite gehören. Diese Datei ist selbst öffentlich:
// Die Liste interner Wörter steht deshalb nur in lib/waechter.mjs am PC.
export const GEHEIM = [
  { art: 'Benutzerordner', re: /Users[\\/][A-Za-z0-9_.-]+/gi },
  { art: 'E-Mail-Adresse', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/g },
  { art: 'Schlüssel', re: /\b(sk_[A-Za-z0-9]{16,}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|oauth:[a-z0-9]{20,})\b/g },
  { art: 'Privater Schlüssel', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

export const DATENSCHUTZ = [
  ...GEHEIM,
  { art: 'Windows-Pfad', re: /\b[A-Za-z]:[\\/][^\s<>"']+/g },
  { art: 'Umgebungsvariable', re: /%(APPDATA|LOCALAPPDATA|USERPROFILE|TEMP)%|\bAppData\b/gi },
  { art: 'VRChat-Kennung', re: /\b(avtr|usr|wrld|file)_[0-9a-f]{8}-[0-9a-f-]{4,}/gi },
  { art: 'Commit-Kennung', re: /\b[0-9a-f]{40}\b/g },
  { art: 'Lokale Adresse', re: /\blocalhost\b|127\.0\.0\.1|\b192\.168\.\d+\.\d+|\b10\.\d+\.\d+\.\d+\b/g },
];

export const NUR_ANSEHEN = [
  { art: 'Download-Link', re: /href\s*=\s*["']?[^"'\s>]*\.(exe|msi|zip|rar|7z|apk|aab|msix|appx|dmg|deb|rpm|bat|ps1|jar|nupkg)(["'\s>?#]|$)/gi },
  { art: 'Download-Attribut', re: /<a\b[^>]*\sdownload(\s|=|>)/gi },
  { art: 'Fremdes Skript', re: /<script\b[^>]*\ssrc\s*=/gi },
  { art: 'Fremdes Stylesheet', re: /<link\b[^>]*\shref\s*=\s*["']?(https?:)?\/\//gi },
  { art: 'Fremder Inhalt', re: /@import|url\(\s*["']?(https?:)?\/\//gi },
  { art: 'Eingebettete Seite', re: /<(iframe|object|embed)\b/gi },
];

export function pruefeText(text, regeln) {
  const funde = [];
  for (const { art, re } of regeln) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) funde.push({ art, treffer: m[0].slice(0, 60) });
  }
  return funde;
}
