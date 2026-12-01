'use client';

import { useEffect, useState } from 'react';
import Markdown from './Markdown';
import { wikiLinks } from '@/lib/wikilinks';

type Page = { slug: string; title: string; forras: string; hatalyos: string; tipus: string; body: string };

const TIPUS: Record<string, string> = { forras: 'Forrásszöveg', tema: 'Témaoldal', utkozes: 'Ütközésjegyzék', ort: 'ÖRT', meta: 'Források' };

export default function SourceDrawer({ slug, onClose, onOpen }: { slug: string | null; onClose: () => void; onOpen: (s: string) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setPage(null);
    setError('');
    fetch(`/api/wiki/${slug}`)
      .then(async (r) => (r.ok ? setPage(await r.json()) : setError('Az oldal nem található.')))
      .catch(() => setError('Az oldal nem tölthető be.'));
  }, [slug]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  if (!slug) return null;
  const body = page ? wikiLinks(page.body.replace(/^# .+\n/, '')) : '';
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Forrás">
        <header>
          <div className="t">
            <b>{page?.title || slug}</b>
            {page && (
              <span>
                <span className={`badge ${page.tipus}`}>{TIPUS[page.tipus] || page.tipus}</span>
                {page.forras} · {page.hatalyos}
              </span>
            )}
          </div>
          <a href={`/wiki/${slug}`} target="_blank" rel="noreferrer" style={{ fontSize: 13, alignSelf: 'center' }}>
            Új lapon
          </a>
          <button onClick={onClose} aria-label="Bezárás">
            ×
          </button>
        </header>
        <div className="body">
          {error && <p>{error}</p>}
          {!page && !error && <p style={{ color: 'var(--slate-2)' }}>Betöltés…</p>}
          {page && <Markdown className="doc" text={body} onOpen={onOpen} />}
        </div>
      </aside>
    </>
  );
}
