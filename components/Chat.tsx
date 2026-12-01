'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Markdown from './Markdown';
import SourceDrawer from './SourceDrawer';

type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number };
type Msg = {
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
  pages?: string[];
  usage?: Usage;
  ms?: number;
  model?: string;
};

const SUGGESTIONS: { tag: string; q: string; conflict?: boolean }[] = [
  { tag: 'Zöld állítás · ütközés', q: 'Írhatjuk egy mosószer reklámjába, hogy „környezetbarát”, ha van rajta egy tanúsító szervezet védjegye?', conflict: true },
  { tag: 'Alkohol', q: 'Szerepelhet egy 22 éves modell egy sörreklámban? És egy alkoholmentes sör reklámjában?' },
  { tag: 'Influenszer', q: 'Hogyan kell jelölni egy fizetett Instagram-posztot, ha az influenszer csak terméket kapott ajándékba?' },
  { tag: 'Megtévesztés', q: 'Meddig használhatjuk az „új” szót egy termék reklámjában?' },
  { tag: 'Gyermekek', q: 'Mire figyeljünk egy gyerekeknek szóló édességreklámnál, ha akciós árat is kommunikálunk?' },
  { tag: 'Közterület · 2026-os változás', q: 'Futtathatunk közterületen sokkoló képekkel dolgozó társadalmi célú plakátkampányt?', conflict: true },
  { tag: 'ÖRT', q: 'Mennyibe kerül és mennyi idő az ÖRT előzetes véleményezése, ha nem vagyunk tagok?' },
  { tag: 'Promóció', q: 'Lehet egy nyereményjáték részvételi feltétele a hírlevél-feliratkozás?' },
];

function fmtUsage(u?: Usage, ms?: number) {
  if (!u) return '';
  const total = u.input + u.output + u.cacheRead + u.cacheWrite;
  return `${total.toLocaleString('hu-HU')} token${u.cacheRead ? ` (ebből ${u.cacheRead.toLocaleString('hu-HU')} gyorsítótárból)` : ''}${ms ? ` · ${(ms / 1000).toFixed(1)} mp` : ''}`;
}

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (messages.length || steps.length) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, steps]);

  const ask = useCallback(
    async (q: string) => {
      const question = q.trim();
      if (!question || busy) return;
      const next: Msg[] = [...messages, { role: 'user', content: question }];
      setMessages(next);
      setInput('');
      setBusy(true);
      setSteps([]);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })) }),
        });
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        if (!res.body) throw new Error('Nincs válasz.');
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        let done = false;
        while (!done) {
          const r = await reader.read();
          if (r.done) break;
          buf += dec.decode(r.value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim();
            buf = buf.slice(i + 1);
            if (!line) continue;
            const ev = JSON.parse(line);
            if (ev.type === 'status') setSteps((s) => [...s, ev.text]);
            if (ev.type === 'tool')
              setSteps((s) => [
                ...s,
                ev.name === 'read_page' ? `Olvasás: ${ev.slugs.join(', ')}` : `Keresés: „${ev.query}”`,
              ]);
            if (ev.type === 'answer') {
              setMessages((m) => [...m, { role: 'assistant', content: ev.text, pages: ev.pages, usage: ev.usage, ms: ev.ms, model: ev.model }]);
              done = true;
            }
            if (ev.type === 'error') {
              setMessages((m) => [...m, { role: 'assistant', content: ev.message, error: true }]);
              done = true;
            }
          }
        }
      } catch (e) {
        setMessages((m) => [...m, { role: 'assistant', content: `Hiba történt: ${String(e)}`, error: true }]);
      } finally {
        setBusy(false);
        setSteps([]);
        taRef.current?.focus();
      }
    },
    [busy, messages],
  );

  return (
    <div className="page">
      {messages.length === 0 && (
        <section className="hero">
          <h1>
            Kérdezz a <b>Reklámetikai Kódexről</b>
          </h1>
          <p>
            A válaszok a Magyar Reklámetikai Kódexből, a reklámtörvényből, az Fttv.-ből és a médiatörvényekből, valamint az ÖRT
            szolgáltatásaiból épített tudásbázisból jönnek. Minden állítás mellett ott a forrás: kattints rá, és látod a pontos
            szöveget. Ha két forrás ellentmond egymásnak, a válasz jelzi.
          </p>
          <div className="suggestions">
            {SUGGESTIONS.map((s) => (
              <button key={s.q} className="suggestion" onClick={() => ask(s.q)} disabled={busy}>
                <small className={s.conflict ? 'conflict' : ''}>{s.tag}</small>
                {s.q}
              </button>
            ))}
          </div>
        </section>
      )}

      {messages.map((m, i) => (
        <div key={i} className={`msg ${m.role}${m.error ? ' error' : ''}`}>
          <div className="bubble">
            {m.role === 'assistant' && !m.error ? <Markdown text={m.content} onOpen={setOpen} /> : m.content}
          </div>
          {m.role === 'assistant' && !m.error && (
            <div className="meta">
              {m.pages && m.pages.length > 0 && <span>Olvasott oldalak:</span>}
              {m.pages?.map((p) => (
                <button key={p} className="pill" onClick={() => setOpen(p)}>
                  {p}
                </button>
              ))}
              <span style={{ marginLeft: 'auto' }}>
                {m.model} · {fmtUsage(m.usage, m.ms)}
              </span>
            </div>
          )}
        </div>
      ))}

      {busy && (
        <div className="msg assistant">
          <div className="progress">
            {(steps.length ? steps : ['Kérdés elküldve…']).map((s, i, arr) => (
              <div key={i}>
                {i === arr.length - 1 && <span className="dot" />}
                {s}
              </div>
            ))}
          </div>
        </div>
      )}
      <div ref={endRef} />

      <div className="composer-wrap">
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <textarea
            ref={taRef}
            rows={1}
            value={input}
            placeholder="Írd le a kérdésed vagy a reklámtervet…"
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
          />
          <button type="submit" disabled={busy || !input.trim()}>
            Küldés
          </button>
        </form>
        <div className="composer-note">
          Tájékoztató jellegű válasz, nem jogi tanács és nem ÖRT-állásfoglalás.
          {messages.length > 0 && !busy && (
            <button type="button" onClick={() => setMessages([])}>
              Új beszélgetés
            </button>
          )}
        </div>
      </div>

      <SourceDrawer slug={open} onClose={() => setOpen(null)} onOpen={setOpen} />
    </div>
  );
}
