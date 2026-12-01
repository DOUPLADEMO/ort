'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

type P = { slug: string; title: string; description: string; tipus: string; group: string };

const GROUPS: [string, string][] = [
  ['utkozes', 'Ütközésjegyzék'],
  ['tema', 'Témaoldalak'],
  ['ort', 'Az ÖRT működése'],
  ['forras-kodex', 'Magyar Reklámetikai Kódex (2023), cikkenként'],
  ['forras-jog', 'Jogszabályok (2026-os hatályos szöveg)'],
  ['meta', 'Források és verziók'],
];

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function WikiList({ pages }: { pages: P[] }) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const f = fold(q.trim());
    return f ? pages.filter((p) => fold(p.title + ' ' + p.description + ' ' + p.slug).includes(f)) : pages;
  }, [q, pages]);
  return (
    <div className="wiki-list">
      <input className="wiki-search" placeholder="Szűrés (pl. alkohol, influenszer, 22. cikk)…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div style={{ fontSize: 13, color: 'var(--slate-2)' }}>{filtered.length} oldal</div>
      {GROUPS.map(([g, label]) => {
        const items = filtered.filter((p) => p.group === g);
        if (!items.length) return null;
        return (
          <section key={g}>
            <h2>{label}</h2>
            {items.map((p) => (
              <Link key={p.slug} href={`/wiki/${p.slug}`} className="item">
                <b>{p.title}</b>
                <p>{p.description}</p>
              </Link>
            ))}
          </section>
        );
      })}
    </div>
  );
}
