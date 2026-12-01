'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function Header() {
  const path = usePathname();
  const router = useRouter();
  const logout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/login');
  };
  return (
    <>
      <header className="site-header">
        <div className="inner">
          <Link href="/" aria-label="Kezdőlap">
            <img className="logo" src="/ort-logo.png" alt="Önszabályozó Reklám Testület" />
          </Link>
          <div className="product">
            <strong>Etikai Asszisztens</strong>
            <span>Kódex 2023 · hatályos reklámjog 2026 · MVP</span>
          </div>
          <nav>
            <Link href="/" className={path === '/' ? 'active' : ''}>
              Kérdezz
            </Link>
            <Link href="/wiki" className={path.startsWith('/wiki') ? 'active' : ''}>
              Tudásbázis
            </Link>
            <button onClick={logout}>Kilépés</button>
          </nav>
        </div>
      </header>
      <div className="stripe" />
    </>
  );
}
