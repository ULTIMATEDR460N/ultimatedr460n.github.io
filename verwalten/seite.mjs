// Die öffentliche Seite als HTML – läuft am PC (bauen.mjs) und im Browser (Verwaltung).
export const STATUS = {
  'fertig': { text: 'Fertig', klasse: 's-fertig' },
  'probe': { text: 'In der Probe', klasse: 's-probe' },
  'in-arbeit': { text: 'In Arbeit', klasse: 's-arbeit' },
  'planung': { text: 'In Planung', klasse: 's-planung' },
  'idee': { text: 'Idee', klasse: 's-idee' },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function datumDe(iso) {
  return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
}
function zeitDe(iso) {
  return new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
}

function karte(a) {
  const st = STATUS[a.status];
  const s = a.stand;
  const meta = [];
  if (s.letzte) meta.push(`<span class="zuletzt" data-zeit="${esc(s.letzte)}">Zuletzt geändert am ${datumDe(s.letzte)}</span>`);
  else meta.push('<span>Letzte Änderung unbekannt</span>');
  if (s.anzahl30 !== null && s.anzahl30 !== undefined) meta.push(`<span>${s.anzahl30 === 0 ? 'Ruhig in den letzten 30 Tagen' : `${s.anzahl30} ${s.anzahl30 === 1 ? 'Änderung' : 'Änderungen'} in 30 Tagen`}</span>`);
  if (s.version) meta.push(`<span>Version ${esc(s.version)}</span>`);
  const neu = a.neu?.length
    ? `<div class="neu"><h4>Neuester Stand</h4><ul>${a.neu.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`
    : '';
  const tags = a.tags?.length ? `<ul class="tags">${a.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  const aktiv = s.letzte && s.anzahl30 > 0 ? ' aktiv' : '';
  return `<article class="karte${aktiv}" id="${esc(a.id)}" data-app="${esc(a.id)}" data-bereich="${esc(a.bereich)}" data-status="${esc(a.status)}" data-letzte="${esc(s.letzte ?? '')}">
  <span class="nadel" aria-hidden="true"></span>
  <header><h3>${esc(a.name)}</h3><span class="status ${st.klasse}">${st.text}</span></header>
  <p class="kurz">${esc(a.kurz)}</p>
  ${neu}
  <footer><p class="meta">${meta.join('')}</p>${tags}</footer>
</article>`;
}

export function seite(k, apps, standVom) {
  const zaehle = (f) => apps.filter(f).length;
  const zahlen = [
    ['Apps', apps.length],
    ['Fertig', zaehle((a) => a.status === 'fertig')],
    ['In Arbeit', zaehle((a) => a.status === 'in-arbeit')],
    ['In 30 Tagen bewegt', zaehle((a) => a.stand.anzahl30 > 0)],
  ];
  const bereiche = k.bereiche.map((b) => {
    const drin = apps.filter((a) => a.bereich === b.id);
    if (!drin.length) return '';
    return `<section class="bereich" data-bereich="${esc(b.id)}" aria-labelledby="b-${esc(b.id)}">
  <h2 id="b-${esc(b.id)}">${esc(b.name)} <span class="anzahl">${drin.length}</span></h2>
  <div class="raster">
${drin.map(karte).join('\n')}
  </div>
</section>`;
  }).join('\n');

  const filter = [`<button type="button" class="chip" data-filter="alle" aria-pressed="true">Alle</button>`]
    .concat(k.bereiche.map((b) => `<button type="button" class="chip" data-filter="${esc(b.id)}" aria-pressed="false">${esc(b.name)}</button>`))
    .join('');
  const statusFilter = [`<button type="button" class="chip" data-status-filter="alle" aria-pressed="true">Jeder Stand</button>`]
    .concat(Object.entries(STATUS).filter(([id]) => apps.some((a) => a.status === id))
      .map(([id, s]) => `<button type="button" class="chip" data-status-filter="${id}" aria-pressed="false">${s.text}</button>`))
    .join('');

  const impressum = k.impressum ? `<p class="impressum">${esc(k.impressum)}</p>` : '';

  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${esc(k.untertitel)}">
<meta name="generator" content="galaxy-pinnwand">
<meta name="color-scheme" content="dark">
<title>${esc(k.titel)} – App-Pinnwand</title>
<style>
:root{--grund:#070814;--grund2:#0e1030;--karte:#151838;--karte2:#1b1f47;--rand:#2c3170;--text:#e9eaff;--leise:#a9acd6;--sehrleise:#7d81b3;--akzent:#9d8cff;--akzent2:#5fd4ff;
--fertig:#4ade80;--arbeit:#7dd3fc;--probe:#fbbf24;--planung:#f0abfc;--idee:#cbd5e1;color-scheme:dark}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{background:var(--grund)}
body{margin:0;min-height:100vh;color:var(--text);font:16px/1.55 "Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;
background:radial-gradient(1200px 600px at 80% -10%,#2a1d6b55,transparent 60%),radial-gradient(900px 500px at -10% 30%,#0b4a7a40,transparent 60%),var(--grund);
padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}
.sterne{position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.75;
background-image:radial-gradient(1px 1px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 130px 80px,#cfd3ff,transparent),radial-gradient(1.5px 1.5px at 260px 160px,#fff,transparent),radial-gradient(1px 1px at 330px 40px,#b9c7ff,transparent),radial-gradient(1px 1px at 400px 220px,#fff,transparent),radial-gradient(1.2px 1.2px at 60px 250px,#e2d9ff,transparent),radial-gradient(1px 1px at 190px 330px,#fff,transparent);
background-size:440px 360px}
.huelle{position:relative;z-index:1;max-width:1240px;margin:0 auto;padding-inline:clamp(16px,4vw,40px);padding-block:clamp(28px,6vw,64px) 48px}
.kopf h1{margin:0;padding-bottom:.12em;font-size:clamp(2rem,5.5vw,3.4rem);line-height:1.08;letter-spacing:-.02em;font-weight:700;
background:linear-gradient(92deg,#fff 0%,#cfc6ff 45%,var(--akzent2) 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.kopf p{margin:.6rem 0 0;color:var(--leise);font-size:clamp(1rem,2.2vw,1.15rem);max-width:62ch}
.stand{display:inline-flex;align-items:center;gap:.5rem;margin-top:1.1rem;padding:.35rem .8rem;border:1px solid var(--rand);border-radius:999px;background:#0f1236cc;color:var(--leise);font-size:.9rem}
.stand::before{content:"";width:.55rem;height:.55rem;border-radius:50%;background:var(--fertig);box-shadow:0 0 0 3px #4ade8033}
.zahlen{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:2rem 0 1.5rem;padding:0;list-style:none}
.zahlen li{background:#11143acc;border:1px solid var(--rand);border-radius:14px;padding:.8rem 1rem}
.zahlen b{display:block;font-size:1.7rem;line-height:1.1;font-variant-numeric:tabular-nums}
.zahlen span{color:var(--leise);font-size:.88rem}
.filter{display:flex;flex-direction:column;gap:.55rem;margin:0 0 1.5rem}
.filterreihe{display:flex;flex-wrap:wrap;gap:.45rem}
.chip{font:inherit;font-size:.9rem;color:var(--leise);background:#10133a;border:1px solid var(--rand);border-radius:999px;padding:.35rem .85rem;cursor:pointer}
.chip:hover{color:var(--text);border-color:#4a50a8}
.chip[aria-pressed="true"]{color:#0b0c22;background:var(--akzent);border-color:var(--akzent)}
.chip:focus-visible{outline:2px solid var(--akzent2);outline-offset:2px}
.bereich{margin-top:2.4rem}
.bereich h2{display:flex;align-items:center;gap:.6rem;margin:0 0 1rem;font-size:1.35rem;font-weight:650}
.anzahl{font-size:.8rem;font-weight:600;color:var(--leise);border:1px solid var(--rand);border-radius:999px;padding:.05rem .55rem}
.raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:22px 18px}
.karte{position:relative;display:flex;flex-direction:column;gap:.7rem;padding:1.35rem 1.2rem 1.05rem;isolation:isolate}
.karte::before{content:"";position:absolute;inset:0;z-index:-1;border:1px solid var(--rand);border-radius:16px;
background:linear-gradient(180deg,var(--karte2),var(--karte));box-shadow:0 10px 30px -18px #000,0 1px 0 #ffffff10 inset;transform:rotate(var(--kipp,0deg));transition:transform .18s ease,border-color .18s ease}
.raster .karte:nth-child(3n+1){--kipp:-.6deg}.raster .karte:nth-child(3n+2){--kipp:.45deg}.raster .karte:nth-child(4n){--kipp:-.25deg}
.karte:hover::before{transform:rotate(0);border-color:#4a50a8}
.karte:target::before{border-color:var(--akzent2)}
.nadel{position:absolute;top:-9px;left:50%;width:18px;height:18px;margin-left:-9px;border-radius:50%;
background:radial-gradient(circle at 35% 30%,#fff 0 12%,var(--nadel,var(--akzent)) 13% 60%,#00000066 61%);box-shadow:0 4px 6px -2px #000c}
.karte[data-status="fertig"]{--nadel:var(--fertig)}.karte[data-status="in-arbeit"]{--nadel:var(--arbeit)}.karte[data-status="probe"]{--nadel:var(--probe)}.karte[data-status="planung"]{--nadel:var(--planung)}
.karte header{display:flex;align-items:flex-start;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
.karte h3{margin:0;font-size:1.15rem;line-height:1.25}
.status{flex:none;font-size:.75rem;font-weight:650;letter-spacing:.02em;border-radius:999px;padding:.18rem .6rem;border:1px solid}
.s-fertig{color:var(--fertig);border-color:#4ade8066;background:#4ade8014}
.s-arbeit{color:var(--arbeit);border-color:#7dd3fc66;background:#7dd3fc14}
.s-probe{color:var(--probe);border-color:#fbbf2466;background:#fbbf2414}
.s-planung{color:var(--planung);border-color:#f0abfc66;background:#f0abfc14}
.s-idee{color:var(--idee);border-color:#cbd5e166;background:#cbd5e114}
.kurz{margin:0;color:#d6d8f5}
.neu h4{margin:0 0 .3rem;font-size:.78rem;text-transform:uppercase;letter-spacing:.08em;color:var(--sehrleise);font-weight:650}
.neu ul{margin:0;padding-left:1.1rem;color:var(--leise);font-size:.93rem}
.neu li+li{margin-top:.15rem}
.karte footer{margin-top:auto;padding-top:.7rem;border-top:1px dashed #2f3478}
.meta{margin:0;display:flex;flex-wrap:wrap;gap:.15rem .9rem;color:var(--sehrleise);font-size:.82rem}
.aktiv .zuletzt{color:var(--akzent2)}
.tags{display:flex;flex-wrap:wrap;gap:.35rem;margin:.55rem 0 0;padding:0;list-style:none}
.tags li{font-size:.75rem;color:var(--leise);background:#0d1034;border:1px solid #262a63;border-radius:6px;padding:.08rem .45rem}
.leer{color:var(--leise);margin-top:2rem}
.fuss{margin-top:3.5rem;padding-top:1.2rem;border-top:1px solid var(--rand);color:var(--sehrleise);font-size:.85rem}
.fuss p{margin:.2rem 0}
@media (max-width:520px){.karte::before{transform:none}.raster{gap:26px}}
@media (prefers-reduced-motion:reduce){.karte::before{transition:none}}
</style>
</head>
<body>
<div class="sterne" aria-hidden="true"></div>
<main class="huelle">
<header class="kopf">
  <h1>${esc(k.titel)}</h1>
  <p>${esc(k.untertitel)}</p>
  <p class="stand">Stand vom <time datetime="${esc(standVom)}" id="standVom">${zeitDe(standVom)}</time></p>
</header>
<ul class="zahlen">${zahlen.map(([t, z]) => `<li><b>${z}</b><span>${t}</span></li>`).join('')}</ul>
<nav class="filter" aria-label="Filter">
  <div class="filterreihe" role="group" aria-label="Bereich">${filter}</div>
  <div class="filterreihe" role="group" aria-label="Stand">${statusFilter}</div>
</nav>
${bereiche}
<p class="leer" id="leer" hidden>Für diese Auswahl gibt es gerade keine App.</p>
<footer class="fuss">
  <p>Nur zum Anschauen – hier gibt es keine Downloads. Der Stand wird automatisch aus der Werkstatt übernommen.</p>
  ${impressum}
</footer>
</main>
<script>
(function(){
  var bereich='alle', stand='alle';
  function setze(gruppe, attr, wert){
    document.querySelectorAll('['+attr+']').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute(attr)===wert)); });
  }
  function anwenden(){
    var sichtbar=0;
    document.querySelectorAll('.bereich').forEach(function(sek){
      var n=0;
      sek.querySelectorAll('.karte').forEach(function(k){
        var ok=(bereich==='alle'||k.dataset.bereich===bereich)&&(stand==='alle'||k.dataset.status===stand);
        k.hidden=!ok; if(ok) n++;
      });
      sek.hidden=n===0; sichtbar+=n;
    });
    document.getElementById('leer').hidden=sichtbar>0;
  }
  document.querySelectorAll('[data-filter]').forEach(function(b){ b.addEventListener('click',function(){ bereich=b.dataset.filter; setze('b','data-filter',bereich); anwenden(); }); });
  document.querySelectorAll('[data-status-filter]').forEach(function(b){ b.addEventListener('click',function(){ stand=b.dataset.statusFilter; setze('s','data-status-filter',stand); anwenden(); }); });
  var jetzt=Date.now();
  document.querySelectorAll('.zuletzt[data-zeit]').forEach(function(el){
    var t=Date.parse(el.dataset.zeit); if(isNaN(t)) return;
    var tage=Math.floor((jetzt-t)/864e5); var txt;
    if(tage<=0) txt='heute'; else if(tage===1) txt='gestern'; else if(tage<30) txt='vor '+tage+' Tagen';
    else if(tage<60) txt='vor einem Monat'; else if(tage<365) txt='vor '+Math.floor(tage/30)+' Monaten'; else txt=null;
    if(txt){ el.title=el.textContent; el.textContent='Zuletzt geändert '+txt; }
  });
})();
</script>
</body>
</html>
`;
}
