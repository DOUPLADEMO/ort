// A wiki/*.md oldalakból összeállítja a futásidőben használt lib/wiki-data.json-t
// és a wiki/_index.md tartalomjegyzéket. Build előtt automatikusan fut (npm run wiki).
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const wikiDir = path.join(root, 'wiki');

const GROUPS = [
  ['meta', 'Kezdd itt: források és ütközések'],
  ['utkozes', 'Kezdd itt: források és ütközések'],
  ['tema', 'Témaoldalak (összevetett, forrásmegjelölt tények)'],
  ['ort', 'Az ÖRT működése és szolgáltatásai'],
  ['forras-kodex', 'Magyar Reklámetikai Kódex (2023) – cikkenként, szó szerint'],
  ['forras-jog', 'Jogszabályok (2026-os hatályos szöveg) – szakaszonként, szó szerint'],
];

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`Hiányzó frontmatter: ${file}`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const body = raw.slice(m[0].length).trim();
  const title = (body.match(/^# (.+)$/m) || [, meta.name])[1];
  return { slug: path.basename(file, '.md'), ...meta, title, body };
}

const files = fs.readdirSync(wikiDir).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
const pages = {};
for (const f of files) {
  const p = parse(path.join(wikiDir, f));
  if (p.name !== p.slug) throw new Error(`A name (${p.name}) nem egyezik a fájlnévvel (${p.slug})`);
  pages[p.slug] = p;
}

// linkellenőrzés
const missing = [];
for (const p of Object.values(pages)) {
  for (const [, l] of p.body.matchAll(/\[\[([^\]]+)\]\]/g)) if (!pages[l]) missing.push(`${p.slug} -> ${l}`);
}
if (missing.length) {
  console.error('Hiányzó wiki-linkek:\n' + missing.join('\n'));
  process.exit(1);
}

const groupOf = (p) =>
  p.tipus === 'forras' ? (p.slug.startsWith('kodex') ? 'forras-kodex' : 'forras-jog') : p.tipus;
const order = (a, b) => a.slug.localeCompare(b.slug, 'hu', { numeric: true });

const lines = [
  '# Tudásbázis tartalomjegyzék',
  '',
  'Minden sor: [[slug]] – mit tartalmaz. Kérdésnél először a témaoldalt és az ütközésjegyzéket olvasd, a pontos szöveghez a forrásoldalt.',
];
const seen = new Set();
for (const [g, label] of GROUPS) {
  if (seen.has(label)) continue;
  seen.add(label);
  const members = Object.values(pages)
    .filter((p) => GROUPS.filter(([, l]) => l === label).some(([gg]) => groupOf(p) === gg))
    .sort(order);
  if (!members.length) continue;
  lines.push('', `## ${label}`, '');
  for (const p of members) lines.push(`- [[${p.slug}]] – ${p.description}`);
}
const index = lines.join('\n') + '\n';
fs.writeFileSync(path.join(wikiDir, '_index.md'), index);

const out = {
  builtAt: new Date().toISOString(),
  index,
  pages: Object.fromEntries(
    Object.values(pages)
      .sort(order)
      .map((p) => [p.slug, { slug: p.slug, title: p.title, description: p.description, tipus: p.tipus, group: groupOf(p), forras: p.forras, hatalyos: p.hatalyos, body: p.body }]),
  ),
};
fs.writeFileSync(path.join(root, 'lib', 'wiki-data.json'), JSON.stringify(out));
console.log(`Wiki: ${Object.keys(pages).length} oldal, index ${index.length} karakter.`);
