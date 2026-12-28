// Lit les flux RSS de contenu/sources-actus.txt et écrit un fichier JSON.
// Lancé toutes les heures par GitHub. Aucune dépendance.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const MAX = 12;
const NOMMEES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', hellip: '…', ndash: '–', mdash: '—', euro: '€', oelig: 'œ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ugrave: 'ù', ucirc: 'û' };
const entites = t => t.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return NOMMEES[e] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
});
export const texte = s => entites(entites((s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const balise = (x, n) => (x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')) || [])[1];

export function lireFlux(xml) {
  const blocs = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocs.map(b => {
    let d = texte(balise(b, 'description') || balise(b, 'summary'));
    if (d.length > 220) d = d.slice(0, 220).replace(/\s+\S*$/, '') + '…';
    const quand = Date.parse(texte(balise(b, 'pubDate') || balise(b, 'published') || balise(b, 'updated') || balise(b, 'dc:date')));
    return { titre: texte(balise(b, 'title')), resume: d, date: quand || null };
  }).filter(a => a.titre).slice(0, MAX);
}
export const lireSources = t => t.split(/\r?\n/).map(l => l.trim()).filter(l => l && l[0] !== '#')
  .map(l => l.split('|').map(x => x.trim())).filter(p => p.length === 3 && /^https?:/.test(p[2]))
  .map(([theme, nom, url]) => ({ theme, nom, url }));

async function telecharger(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'EcranDriveBeton/1.0 (lecteur RSS)', accept: 'application/rss+xml, application/xml, text/xml, */*' } });
  if (!r.ok) throw new Error('réponse ' + r.status);
  const octets = Buffer.from(await r.arrayBuffer());
  const code = (octets.subarray(0, 200).toString('latin1').match(/encoding=["']([\w-]+)/i) || [])[1] || 'utf-8';
  return new TextDecoder(code).decode(octets);
}

async function principal(sortie) {
  const sources = lireSources(await readFile('contenu/sources-actus.txt', 'utf8'));
  let avant = { sources: [], articles: [] };
  try { avant = JSON.parse(await readFile(sortie, 'utf8')); } catch {}
  const res = { maj: Date.now(), sources: [], articles: [] };
  for (const s of sources) {
    try {
      const a = lireFlux(await telecharger(s.url));
      if (!a.length) throw new Error('aucun article dans ce flux');
      res.sources.push({ nom: s.nom, theme: s.theme, nombre: a.length });
      res.articles.push(...a.map(x => ({ ...x, source: s.nom, theme: s.theme })));
      console.log(`OK      ${s.nom} : ${a.length}`);
    } catch (e) {
      const m = e.name === 'TimeoutError' ? 'pas de réponse' : e.message;
      res.sources.push({ nom: s.nom, theme: s.theme, nombre: 0, erreur: m });
      res.articles.push(...avant.articles.filter(x => x.source === s.nom)); // on garde les derniers articles connus
      console.log(`ERREUR  ${s.nom} : ${m}`);
    }
  }
  await writeFile(sortie, JSON.stringify(res));
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await principal(process.argv[2] || 'actus.json');
