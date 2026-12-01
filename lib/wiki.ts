import data from './wiki-data.json';

export type WikiPage = {
  slug: string;
  title: string;
  description: string;
  tipus: string;
  group: string;
  forras: string;
  hatalyos: string;
  body: string;
};

const pages = data.pages as Record<string, WikiPage>;

export const wikiIndex: string = data.index;
export const wikiBuiltAt: string = data.builtAt;

export function getPage(slug: string): WikiPage | undefined {
  return pages[slug];
}

export function listPages(): Omit<WikiPage, 'body'>[] {
  return Object.values(pages).map(({ body: _b, ...rest }) => rest);
}

// Ékezetfüggetlen, kisbetűs normalizálás a kereséshez
export function fold(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

const STOP = new Set(['a', 'az', 'es', 'egy', 'hogy', 'nem', 'is', 'van', 'kell', 'lehet', 'mit', 'mi', 'ha', 'de', 'vagy', 'meg', 'el', 'ki', 'be', 'fel', 'ra', 're', 'ban', 'ben', 'mondja', 'szerint']);

function tokens(s: string): string[] {
  return fold(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP.has(t));
}

// Egyszerű, prefix-alapú kulcsszavas keresés (a magyar ragozás miatt az első 5 karaktert is nézi)
export function searchWiki(query: string, limit = 8) {
  const q = tokens(query);
  if (!q.length) return [];
  const results: { slug: string; title: string; score: number; snippet: string }[] = [];
  for (const p of Object.values(pages)) {
    const head = fold(p.title + ' ' + p.description);
    const body = fold(p.body);
    let score = 0;
    let firstHit = -1;
    for (const t of q) {
      const stem = t.length > 6 ? t.slice(0, 5) : t;
      if (head.includes(stem)) score += 5;
      let idx = body.indexOf(stem);
      let n = 0;
      while (idx !== -1 && n < 20) {
        if (firstHit === -1) firstHit = idx;
        n++;
        idx = body.indexOf(stem, idx + stem.length);
      }
      score += Math.min(n, 10);
    }
    if (p.tipus === 'tema' || p.tipus === 'utkozes') score *= 1.3;
    if (score > 0) {
      const start = Math.max(0, firstHit - 80);
      const snippet = p.body.slice(start, start + 240).replace(/\s+/g, ' ');
      results.push({ slug: p.slug, title: p.title, score: Math.round(score * 10) / 10, snippet });
    }
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
