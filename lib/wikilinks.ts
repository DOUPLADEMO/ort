// [[slug]] -> [slug](wiki:slug), hogy a wiki-oldalak belső linkjei is kattinthatók legyenek
export function wikiLinks(md: string): string {
  return md.replace(/\[\[([a-z0-9-]+)\]\]/g, (_m, s) => `[${s}](wiki:${s})`);
}
