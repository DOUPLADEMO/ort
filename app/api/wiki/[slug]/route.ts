import { getPage } from '@/lib/wiki';

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const p = getPage(slug);
  if (!p) return Response.json({ error: 'Nincs ilyen oldal.' }, { status: 404 });
  return Response.json(p);
}
