/* Partagé par l'écran (index.html) et la régie (regie.html) */
'use strict';

/* ---------- Réglages ---------- */
const DEFAUTS = {
  centrale: 'bretteville',
  humour: 'alterner',          // alterner | blagues | anecdotes
  decalageHumour: 0,
  themesOff: [],
  infosMaison: true,
  dureeActu: 14,               // secondes
  motsMasques: 'meurtre, viol, tué, cadavre, agression, suicide, féminicide, homicide, attentat, pédo, morts, mortel, la mort, le corps, défunt, frappe, missile, raciste, disparition',
  legendePhoto: false,
  messages: [],                // {id, titre, texte, debut, fin, plein}
  equipe: [],                  // {id, prenom, type: 'anniversaire' | 'arrivee', jour, mois, annee}
  accident: '', record: 0, compteur: 'sans accident', // accident : date du dernier, vide = compteur masqué
  consigne: true, decalageConsigne: 0,
  veille: false, veilleDebut: '19:30', veilleFin: '06:30'
};
const CENTRALES = {
  bretteville: { nom: "Bretteville-l'Orgueilleuse", lat: 49.21, lon: -0.51 },
  vimoutiers: { nom: 'Vimoutiers', lat: 48.92, lon: 0.20 }
};
const CLE = 'ecran-db.reglages';
function lireReglages() {
  try { return { ...DEFAUTS, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { ...DEFAUTS }; }
}
const canal = new BroadcastChannel('ecran-db');
function enregistrer(modif) {
  const r = { ...lireReglages(), ...modif };
  localStorage.setItem(CLE, JSON.stringify(r));
  canal.postMessage({ type: 'reglages' });
  return r;
}

/* ---------- Dates ---------- */
const jourISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numeroJour = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const plusJours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);

function paques(a) {
  const g = a % 19, c = Math.floor(a / 100), e = Math.floor(a / 400), p = Math.floor((13 + 8 * c) / 25);
  const h = (19 * g + c - e - p + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + e) % 7, l = i - j;
  const m = 3 + Math.floor((l + 40) / 44);
  return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4), 12);
}
function feriesDe(a) {
  const p = paques(a), f = (m, j) => new Date(a, m - 1, j, 12);
  return [[f(1, 1), "Jour de l'an"], [plusJours(p, 1), 'Lundi de Pâques'], [f(5, 1), 'Fête du Travail'], [f(5, 8), 'Victoire de 1945'],
    [plusJours(p, 39), 'Ascension'], [plusJours(p, 50), 'Lundi de Pentecôte'], [f(7, 14), 'Fête nationale'], [f(8, 15), 'Assomption'],
    [f(11, 1), 'Toussaint'], [f(11, 11), 'Armistice de 1918'], [f(12, 25), 'Noël']];
}
function prochainFerie(d = new Date()) {
  const n = numeroJour(d);
  return [...feriesDe(d.getFullYear()), ...feriesDe(d.getFullYear() + 1)]
    .map(([q, nom]) => ({ nom, dans: numeroJour(q) - n, date: q })).filter(x => x.dans >= 0).sort((a, b) => a.dans - b.dans)[0];
}

/* ---------- Saints : un par jour, du 1er au dernier jour du mois ----------
   L'étoile marque un jour qui porte un nom de fête et non un prénom. */
const SAINTS = `
*Jour de l'an,Basile,Geneviève,Odilon,Édouard,Mélaine,Raymond,Lucien,Alix,Guillaume,Paulin,Tatiana,Yvette,Nina,Rémi,Marcel,Roseline,Prisca,Marius,Sébastien,Agnès,Vincent,Barnard,François,*Conversion de saint Paul,Paule,Angèle,Thomas,Gildas,Martine,Marcelle
Ella,*Chandeleur,Blaise,Véronique,Agathe,Gaston,Eugénie,Jacqueline,Apolline,Arnaud,*Notre-Dame de Lourdes,Félix,Béatrice,Valentin,Claude,Julienne,Alexis,Bernadette,Gabin,Aimée,Damien,Isabelle,Lazare,Modeste,Roméo,Nestor,Honorine,Romain,Auguste
Aubin,Charles,Guénolé,Casimir,Olive,Colette,Félicité,Jean,Françoise,Vivien,Rosine,Justine,Rodrigue,Mathilde,Louise,Bénédicte,Patrice,Cyrille,Joseph,Herbert,Clémence,Léa,Victorien,Catherine,Humbert,Larissa,Habib,Gontran,Gwladys,Amédée,Benjamin
Hugues,Sandrine,Richard,Isidore,Irène,Marcellin,Jean-Baptiste,Julie,Gautier,Fulbert,Stanislas,Jules,Ida,Maxime,Paterne,Benoît-Joseph,Anicet,Parfait,Emma,Odette,Anselme,Alexandre,Georges,Fidèle,Marc,Alida,Zita,Valérie,Catherine,Robert
*Fête du Travail,Boris,Philippe et Jacques,Sylvain,Judith,Prudence,Gisèle,*Victoire de 1945,Pacôme,Solange,Estelle,Achille,Rolande,Matthias,Denise,Honoré,Pascal,Éric,Yves,Bernardin,Constantin,Émile,Didier,Donatien,Sophie,Bérenger,Augustin,Germain,Aymar,Ferdinand,*Visitation
Justin,Blandine,Kévin,Clotilde,Igor,Norbert,Gilbert,Médard,Diane,Landry,Barnabé,Guy,Antoine,Élisée,Germaine,Jean-François,Hervé,Léonce,Romuald,Silvère,Rodolphe,Alban,Audrey,Jean-Baptiste,Prosper,Anthelme,Fernand,Irénée,Pierre et Paul,Martial
Thierry,Martinien,Thomas,Florent,Antoine,Mariette,Raoul,Thibault,Amandine,Ulrich,Benoît,Olivier,Henri et Joël,*Fête nationale,Donald,*Notre-Dame du Mont-Carmel,Charlotte,Frédéric,Arsène,Marina,Victor,Marie-Madeleine,Brigitte,Christine,Jacques,Anne et Joachim,Nathalie,Samson,Marthe,Juliette,Ignace
Alphonse,Julien,Lydie,Jean-Marie,Abel,*Transfiguration,Gaëtan,Dominique,Amour,Laurent,Claire,Clarisse,Hippolyte,Évrard,*Assomption,Armel,Hyacinthe,Hélène,Jean Eudes,Bernard,Christophe,Fabrice,Rose,Barthélemy,Louis,Natacha,Monique,Augustin,Sabine,Fiacre,Aristide
Gilles,Ingrid,Grégoire,Rosalie,Raïssa,Bertrand,Reine,*Nativité de Marie,Alain,Inès,Adelphe,Apollinaire,Aimé,*La Croix glorieuse,Roland,Édith,Renaud,Nadège,Émilie,Davy,Matthieu,Maurice,Constant,Thècle,Hermann,Côme et Damien,Vincent,Venceslas,Michel,Jérôme
Thérèse,Léger,Gérard,François,Fleur,Bruno,Serge,Pélagie,Denis,Ghislain,Firmin,Wilfried,Géraud,Juste,Thérèse,Edwige,Baudouin,Luc,René,Adeline,Céline,Élodie,Jean,Florentin,Crépin,Dimitri,Émeline,Jude,Narcisse,Bienvenue,Quentin
*Toussaint,*Jour des défunts,Hubert,Charles,Sylvie,Bertille,Carine,Geoffroy,Théodore,Léon,*Armistice de 1918,Christian,Brice,Sidoine,Albert,Marguerite,Élisabeth,Aude,Tanguy,Edmond,*Présentation de Marie,Cécile,Clément,Flora,Catherine,Delphine,Séverin,Jacques,Saturnin,André
Florence,Viviane,François-Xavier,Barbara,Gérald,Nicolas,Ambroise,*Immaculée Conception,Pierre,Romaric,Daniel,Corentin,Lucie,Odile,Ninon,Alice,Gaël,Gatien,Urbain,Théophile,Pierre,Françoise-Xavière,Armand,Adèle,*Noël,Étienne,Jean,*Saints Innocents,David,Roger,Sylvestre`
  .trim().split('\n').map(l => l.split(','));
function saintDe(d = new Date()) {
  const s = SAINTS[d.getMonth()][d.getDate() - 1];
  return s[0] === '*' ? { nom: s.slice(1), fete: true } : { nom: s, fete: false };
}

/* ---------- Fichiers texte du dossier contenu ---------- */
async function lireLignes(f) {
  const r = await fetch(f, { cache: 'no-cache' });
  if (!r.ok) throw new Error(f + ' : ' + r.status);
  return (await r.text()).split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== '#');
}
function humourDuJour(lignes, r, d = new Date()) {
  const blagues = lignes.filter(l => l.includes('|')).map(l => { const [q, ...c] = l.split('|'); return { type: 'blague', debut: q.trim(), chute: c.join('|').trim() }; });
  const anecdotes = lignes.filter(l => !l.includes('|')).map(l => ({ type: 'anecdote', debut: l }));
  const n = numeroJour(d) + r.decalageHumour;
  if (r.humour === 'blagues' || !anecdotes.length) return blagues[n % blagues.length];
  if (r.humour === 'anecdotes' || !blagues.length) return anecdotes[n % anecdotes.length];
  const liste = n % 2 ? blagues : anecdotes;
  return liste[Math.floor(n / 2) % liste.length];
}

/* ---------- Actualités (fabriquées par GitHub toutes les heures) ---------- */
function adresseActus() {
  const m = location.hostname.match(/^([\w-]+)\.github\.io$/i);
  if (!m) return 'actus.json';
  const depot = location.pathname.split('/')[1] || location.hostname;
  return `https://raw.githubusercontent.com/${m[1]}/${depot}/donnees/actus.json`;
}
async function lireActus() {
  const r = await fetch(adresseActus() + '?t=' + Math.floor(Date.now() / 3e5));
  if (!r.ok) throw new Error('actus : ' + r.status);
  return r.json();
}

/* ---------- Photos ----------
   Le navigateur garde un accès au dossier. Les prochaines photos sont préparées
   à l'avance : si l'accès au dossier est coupé, l'écran a de quoi tenir. */
const RESERVE = 10;
const bdd = new Promise((ok, non) => {
  const o = indexedDB.open('ecran-db', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('k');
  o.onsuccess = () => ok(o.result); o.onerror = () => non(o.error);
});
async function lire(k) { const b = await bdd; return new Promise((ok, non) => { const q = b.transaction('k').objectStore('k').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => non(q.error); }); }
async function ecrire(k, v) { const b = await bdd; return new Promise((ok, non) => { const t = b.transaction('k', 'readwrite'); t.objectStore('k').put(v, k); t.oncomplete = ok; t.onerror = () => non(t.error); }); }

async function listerPhotos(dossier, chemin = '', prof = 0, l = []) {
  for await (const e of dossier.values()) {
    if (e.name.startsWith('.')) continue;
    if (e.kind === 'directory') { if (prof < 4) await listerPhotos(e, chemin + e.name + '/', prof + 1, l); }
    else if (/\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(e.name)) l.push({ nom: chemin + e.name, h: e });
  }
  return l;
}
async function reduire(fichier) {
  const im = await createImageBitmap(fichier);
  const k = Math.min(1, 1920 / Math.max(im.width, im.height));
  const c = new OffscreenCanvas(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k)));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  im.close();
  return c.convertToBlob({ type: 'image/jpeg', quality: .88 });
}
async function accesDossier() {
  const h = await lire('dossier');
  if (!h) return 'aucun';
  try { return (await h.queryPermission({ mode: 'read' })) === 'granted' ? 'ok' : 'demander'; } catch { return 'demander'; }
}
async function choisirDossier() {
  const h = await showDirectoryPicker({ id: 'photos-ecran', mode: 'read', startIn: 'pictures' });
  await navigator.locks.request('ecran-photos', async () => { await ecrire('dossier', h); await ecrire('photos', null); });
  canal.postMessage({ type: 'photos' });
}
async function rouvrirDossier() {
  const h = await lire('dossier');
  const ok = h && (await h.requestPermission({ mode: 'read' })) === 'granted';
  if (ok) canal.postMessage({ type: 'photos' });
  return ok;
}
/* Renvoie {nom, blob} pour aujourd'hui, ou null. */
function photoDuJour({ suivante = false } = {}) {
  return navigator.locks.request('ecran-photos', async () => {
    const e = (await lire('photos')) || { jour: '', actuelle: null, reserve: [], vues: [], total: 0 };
    let liste = null;
    if (await accesDossier() === 'ok') {
      try { liste = await listerPhotos(await lire('dossier')); } catch { liste = null; }
    }
    if (liste) {
      const noms = new Set(liste.map(x => x.nom));
      e.total = liste.length; e.illisibles = e.illisibles || [];
      e.reserve = e.reserve.filter(x => noms.has(x.nom));
      e.vues = e.vues.filter(n => noms.has(n));
      if (e.actuelle && !noms.has(e.actuelle.nom)) e.actuelle = null;
      const cible = Math.min(RESERVE, Math.max(1, liste.length - 1));
      const echecs = new Set();
      while (e.reserve.length < cible) {
        const pris = new Set([...e.reserve.map(x => x.nom), ...echecs, e.actuelle?.nom]);
        let choix = liste.filter(x => !pris.has(x.nom) && !e.vues.includes(x.nom));
        if (!choix.length) { // tout a été montré : on repart pour un tour
          choix = liste.filter(x => !pris.has(x.nom));
          if (!choix.length) break;
          e.vues = [];
        }
        const c = choix[Math.floor(Math.random() * choix.length)];
        try { e.reserve.push({ nom: c.nom, blob: await reduire(await c.h.getFile()) }); }
        catch { echecs.add(c.nom); }
      }
      e.illisibles = [...echecs];
    }
    const auj = jourISO();
    if ((e.jour !== auj || !e.actuelle || suivante) && e.reserve.length) {
      if (!liste && e.actuelle) e.reserve.push(e.actuelle); // sans accès au dossier, on fait tourner la réserve
      e.actuelle = e.reserve.shift();
      e.vues.push(e.actuelle.nom);
    }
    e.jour = auj;
    await ecrire('photos', e);
    return e.actuelle;
  });
}
function legende(nom) {
  let s = nom.split('/').pop().replace(/\.\w+$/, '').replace(/[_]+/g, ' ').replace(/^\d{4}[-. ]?\d{2}[-. ]?\d{2}[-. ]*/, '').trim();
  return /^(img|dsc|dscn|pxl|p|photo|image|wa|whatsapp image)?[\s\d()-]*$/i.test(s) || /^(img|dsc|pxl)/i.test(s) ? '' : majuscule(s);
}

/* ---------- Messages ---------- */
function messagesActifs(r, d = new Date()) {
  const j = jourISO(d);
  return r.messages.filter(m => (!m.debut || m.debut <= j) && (!m.fin || m.fin >= j));
}

/* ---------- Sécurité ---------- */
function compteurSecurite(r, d = new Date()) {
  if (!r.accident) return null;
  const jours = Math.max(0, numeroJour(d) - numeroJour(new Date(r.accident + 'T12:00')));
  return { jours, suite: r.record && jours > r.record ? r.compteur + ', record battu' : r.record ? `${r.compteur}, record ${r.record}` : r.compteur };
}
function consigneDeLaSemaine(lignes, r, d = new Date()) {
  const l = lignes.map(x => x.split('|').map(y => y.trim())).filter(x => x.length > 1);
  return l.length ? l[(Math.floor((numeroJour(d) + 3) / 7) + r.decalageConsigne) % l.length] : null; // change le lundi
}

/* ---------- Équipe : anniversaires et ancienneté ---------- */
function fetesDuJour(r, d = new Date()) {
  const a = d.getFullYear(), bissextile = new Date(a, 1, 29).getMonth() === 1;
  return r.equipe.filter(p => p.mois === d.getMonth() + 1 && (p.jour === d.getDate() || (p.jour === 29 && p.mois === 2 && !bissextile && d.getDate() === 28)))
    .map(p => ({ ...p, ans: p.annee ? a - p.annee : 0 })).filter(p => p.type === 'anniversaire' || p.ans >= 0);
}
const enListe = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l.at(-1);

/* ---------- Météo (Institut météorologique de Norvège) ---------- */
async function lireMeteo(c) {
  const { lat, lon } = CENTRALES[c], cle = 'ecran-db.meteo.' + c;
  let garde = null;
  try { garde = JSON.parse(localStorage.getItem(cle)); } catch {}
  if (garde && Date.now() - garde.lu < 25 * 6e4) return garde;
  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`);
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const points = j.properties.timeseries.map(p => {
      const d = p.data, un = d.next_1_hours, six = d.next_6_hours;
      return { t: Date.parse(p.time), temp: d.instant.details.air_temperature, vent: d.instant.details.wind_speed * 3.6,
        pluie: un ? un.details.precipitation_amount : six ? six.details.precipitation_amount / 6 : 0, h: !!un,
        ciel: (un || six || d.next_12_hours)?.summary.symbol_code || 'cloudy' };
    });
    // Le service n'envoie que l'avenir : on garde les heures déjà passées de la journée
    const passees = (garde?.points || []).filter(p => p.t < points[0].t && jourISO(new Date(p.t)) === jourISO());
    garde = { lu: Date.now(), points: [...passees, ...points] };
    localStorage.setItem(cle, JSON.stringify(garde));
  } catch (e) { if (!garde || Date.now() - garde.lu > 864e5) throw e; }
  return garde;
}
/* Repères simples pour couler dehors. 0 : favorable, 1 : précautions, 2 : à éviter */
function avisCoulage(p) {
  const r = [];
  if (p.temp < 0) r.push([2, 'gel']); else if (p.temp < 5) r.push([1, 'froid']);
  if (p.temp > 35) r.push([2, 'forte chaleur']); else if (p.temp > 30) r.push([1, 'chaleur']);
  if (p.pluie >= 1) r.push([2, 'pluie']); else if (p.pluie >= .2) r.push([1, 'pluie faible']);
  if (p.vent > 60) r.push([2, 'vent fort']); else if (p.vent > 40) r.push([1, 'vent']);
  r.sort((a, b) => b[0] - a[0]);
  return { niveau: r[0]?.[0] || 0, raisons: r.map(x => x[1]) };
}
const CIELS = [[/thunder/, 'Orage', 'orage'], [/sleet/, 'Pluie et neige', 'neige'], [/heavysnow/, 'Fortes neiges', 'neige'], [/snow/, 'Neige', 'neige'], [/heavyrain/, 'Forte pluie', 'pluie'],
  [/lightrainshowers/, 'Petites averses', 'averse'], [/rainshowers/, 'Averses', 'averse'], [/lightrain/, 'Pluie faible', 'pluie'], [/rain/, 'Pluie', 'pluie'], [/fog/, 'Brouillard', 'brume'],
  [/partlycloudy/, 'Éclaircies', 'eclaircies'], [/cloudy/, 'Nuageux', 'nuage'], [/fair/, 'Peu nuageux', 'eclaircies'], [/clearsky/, 'Ciel dégagé', 'soleil']];
function cielDe(code) { const c = CIELS.find(x => x[0].test(code)) || CIELS[11]; return { mot: c[1], dessin: c[2], nuit: /_night/.test(code) }; }
function dessinCiel({ dessin, nuit }) {
  const astre = (x, y, r) => nuit ? `<path d="M${x + r * .35} ${y - r}a${r} ${r} 0 1 0 ${r * .65} ${r * 1.45}a${r * .85} ${r * .85} 0 0 1 ${-r * .65} ${-r * 1.45}z" fill="#FFD23F"/>`
    : `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD23F"/>` + [...Array(8)].map((_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `<path d="M${x + c * r * 1.35} ${y + s * r * 1.35}L${x + c * r * 1.7} ${y + s * r * 1.7}" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/>`; }).join('');
  const nuage = (y = 0) => `<path transform="translate(0 ${y})" d="M30 74a17 17 0 0 1-1-34a24 24 0 0 1 46-5a20 20 0 0 1 2 39z" fill="#fff"/>`;
  const traits = (n, c) => [...Array(n)].map((_, i) => `<path d="M${36 + i * 16} 76l-5 14" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`).join('');
  const f = {
    soleil: astre(50, 50, 24), eclaircies: astre(68, 32, 17) + nuage(8), nuage: nuage(-4),
    averse: astre(70, 26, 14) + nuage(-6) + traits(3, '#A9D2FF'), pluie: nuage(-8) + traits(3, '#A9D2FF'),
    neige: nuage(-8) + [36, 52, 68].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 90 : 80}" r="4.5" fill="#fff"/>`).join(''),
    orage: nuage(-8) + '<path d="M54 62L42 82h12l-6 16l20-23H56l6-13z" fill="#FFD23F"/>',
    brume: nuage(-14) + '<path d="M24 74h52M32 88h40" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${f[dessin]}</svg>`;
}

/* ---------- Mise en cache pour tenir sans internet ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
