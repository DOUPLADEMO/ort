import Anthropic from '@anthropic-ai/sdk';
import { getPage, searchWiki, wikiIndex } from '@/lib/wiki';
import { SYSTEM_PROMPT, TOOLS } from '@/lib/prompt';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const MAX_TURNS = 8;

type ChatMessage = { role: 'user' | 'assistant'; content: string };

export async function POST(req: Request) {
  let body: { messages?: ChatMessage[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Hibás kérés.' }, { status: 400 });
  }
  const history = (body.messages || [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  if (!history.length || history[history.length - 1].role !== 'user') {
    return Response.json({ error: 'Üres kérdés.' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (ev: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(ev) + '\n'));
      const started = Date.now();
      const pagesRead: string[] = [];
      const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

      if (!process.env.ANTHROPIC_API_KEY) {
        send({ type: 'error', message: 'Hiányzik az ANTHROPIC_API_KEY környezeti változó a szerveren.' });
        controller.close();
        return;
      }
      const client = new Anthropic();

      // A rendszerprompt + tartalomjegyzék gyorsítótárazva: minden kérdésnél ugyanaz.
      const system: Anthropic.TextBlockParam[] = [
        { type: 'text', text: SYSTEM_PROMPT },
        { type: 'text', text: `<wiki_index>\n${wikiIndex}\n</wiki_index>`, cache_control: { type: 'ephemeral' } },
      ];
      const messages: Anthropic.MessageParam[] = history.map((m) => ({ role: m.role, content: m.content }));

      try {
        send({ type: 'status', text: 'Tartalomjegyzék átnézése…' });
        for (let turn = 0; turn < MAX_TURNS; turn++) {
          const res = await client.messages.create({
            model: MODEL,
            max_tokens: 2000,
            system,
            tools: TOOLS,
            messages,
          });
          usage.input += res.usage.input_tokens || 0;
          usage.output += res.usage.output_tokens || 0;
          usage.cacheRead += res.usage.cache_read_input_tokens || 0;
          usage.cacheWrite += res.usage.cache_creation_input_tokens || 0;

          const toolUses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
          if (res.stop_reason !== 'tool_use' || !toolUses.length) {
            const text = res.content
              .filter((b): b is Anthropic.TextBlock => b.type === 'text')
              .map((b) => b.text)
              .join('\n')
              .trim();
            send({
              type: 'answer',
              text: text || 'A tudásbázisban erre nincs adat.',
              pages: pagesRead,
              usage,
              model: MODEL,
              ms: Date.now() - started,
            });
            controller.close();
            return;
          }

          messages.push({ role: 'assistant', content: res.content });
          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const tu of toolUses) {
            const input = tu.input as { slugs?: string[]; query?: string };
            if (tu.name === 'read_page') {
              const slugs = (input.slugs || []).slice(0, 4);
              send({ type: 'tool', name: 'read_page', slugs });
              const parts = slugs.map((s) => {
                const p = getPage(s);
                if (!p) return `<page slug="${s}">NINCS ILYEN OLDAL. Nézd meg a tartalomjegyzéket.</page>`;
                if (!pagesRead.includes(s)) pagesRead.push(s);
                return `<page slug="${s}" forras="${p.forras}" hatalyos="${p.hatalyos}">\n${p.body}\n</page>`;
              });
              results.push({ type: 'tool_result', tool_use_id: tu.id, content: parts.join('\n\n') });
            } else if (tu.name === 'search_wiki') {
              const q = (input.query || '').slice(0, 200);
              send({ type: 'tool', name: 'search_wiki', query: q });
              const hits = searchWiki(q);
              const txt = hits.length
                ? hits.map((h) => `- [[${h.slug}]] ${h.title} (pont: ${h.score})\n  …${h.snippet}…`).join('\n')
                : 'Nincs találat.';
              results.push({ type: 'tool_result', tool_use_id: tu.id, content: txt });
            } else {
              results.push({ type: 'tool_result', tool_use_id: tu.id, content: 'Ismeretlen eszköz.', is_error: true });
            }
          }
          messages.push({ role: 'user', content: results });
        }
        send({ type: 'error', message: 'Túl sok olvasási lépés, kérlek pontosítsd a kérdést.' });
      } catch (e: unknown) {
        const msg = e instanceof Anthropic.APIError ? `${e.status ?? ''} ${e.message}` : String(e);
        send({ type: 'error', message: `A modell hívása nem sikerült: ${msg}` });
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
