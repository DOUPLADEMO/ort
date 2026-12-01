import { wikiBuiltAt } from '@/lib/wiki';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="inner">
        <span>Önszabályozó Reklám Testület · Reklám. Tisztán.</span>
        <span>Tudásbázis frissítve: {new Date(wikiBuiltAt).toLocaleDateString('hu-HU')} · MVP, belső használatra</span>
      </div>
    </footer>
  );
}
