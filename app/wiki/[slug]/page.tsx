import { notFound } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Markdown from '@/components/Markdown';
import { wikiLinks } from '@/lib/wikilinks';
import { getPage, listPages } from '@/lib/wiki';

const TIPUS: Record<string, string> = { forras: 'Forrásszöveg', tema: 'Témaoldal', utkozes: 'Ütközésjegyzék', ort: 'ÖRT', meta: 'Források' };

export function generateStaticParams() {
  return listPages().map((p) => ({ slug: p.slug }));
}

export default async function WikiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getPage(slug);
  if (!p) notFound();
  return (
    <>
      <Header />
      <main className="page">
        <p style={{ margin: '8px 0 0', fontSize: 14 }}>
          <Link href="/wiki">← Tudásbázis</Link>
        </p>
        <div style={{ marginTop: 12 }}>
          <span className={`badge ${p.tipus}`}>{TIPUS[p.tipus] || p.tipus}</span>
          <span style={{ fontSize: 13, color: 'var(--slate-2)' }}>
            {p.forras} · {p.hatalyos}
          </span>
        </div>
        <Markdown className="doc" mode="link" text={wikiLinks(p.body)} />
      </main>
      <Footer />
    </>
  );
}
