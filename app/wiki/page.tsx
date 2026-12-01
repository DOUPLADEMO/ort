import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WikiList from '@/components/WikiList';
import { listPages } from '@/lib/wiki';

export default function WikiHome() {
  return (
    <>
      <Header />
      <main className="page">
        <section className="hero" style={{ paddingBottom: 8 }}>
          <h1>
            A <b>tudásbázis</b>
          </h1>
          <p>
            Ebből dolgozik az asszisztens. A forrásokat egyszer olvastuk végig: a Kódex és a jogszabályok szó szerint, cikkenként
            szerepelnek, a témaoldalak a forrásokat összevetve, minden tényt hivatkozással gyűjtik össze, az ütközésjegyzék pedig
            rögzíti, ahol két forrás mást mond.
          </p>
        </section>
        <WikiList pages={listPages()} />
      </main>
      <Footer />
    </>
  );
}
