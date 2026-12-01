# ÖRT Etikai Asszisztens – MVP

Jelszóval védett webes asszisztens, amely a Magyar Reklámetikai Kódexről és a reklámjogról válaszol, **minden állításhoz forrást csatolva**. A válaszokat Claude Haiku 5.5 adja, de nem a nyers dokumentumokból keres, hanem egy előre felépített, forrásmegjelölt tudás-wikiből olvas.

A felépítés az Anthropic [knowledge-wiki mintáját](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) követi:

1. **A dokumentumokat egyszer olvassuk el.** A Kódex és a jogszabályok szó szerint, cikkenként/szakaszonként kerülnek a wikibe (`wiki/kodex-*.md`, `wiki/grt-*.md`, `wiki/fttv-*.md` …).
2. **A tényeket kigyűjtjük és összevetjük.** A témaoldalak (`wiki/tema-*.md`) a források összevetett tényeit tartalmazzák, mindegyiket pontos hivatkozással (pl. `[Kódex 18. cikk (20)]`).
3. **Az ütközéseket rögzítjük, nem döntjük el.** Ahol két forrás mást mond (pl. a Kódex 2023-as zöldállítás-szabálya és a 2026. szeptember 27-től hatályos Fttv.), az a `wiki/utkozesek.md` oldalra kerül, mindkét oldallal és dátummal.
4. **A kis modell csak olvas.** Kérdésnél a Haiku a tartalomjegyzékből kiválasztja a 2–5 releváns oldalt, elolvassa őket, és hivatkozásokkal válaszol. Ha nincs adat, kimondja.

## Mi van benne

| Forrás | Időállapot |
|---|---|
| Magyar Reklámetikai Kódex (30 cikk + III. rész fogalmai) | 2023. június 30-tól |
| Grt. – reklámtörvény (teljes) | 2026. október 24-től hatályos szöveg |
| Fttv. – tisztességtelen kereskedelmi gyakorlat (teljes, feketelistával) | 2026. október 1-jétől hatályos szöveg |
| Mttv. – médiatörvény (9–10. §, 23–34. §) | 2026. november 20-tól |
| Smtv. – médiaalkotmány (20. §) | 2026. október 1-jétől |
| ÖRT honlap: működés, előzetes véleményezés, panasz, monitoring, EASA, influenszer-képzés | 2026. december 1. |

Összesen 68 wiki-oldal: 32 Kódex-oldal (30 cikk, előszó, III. rész fogalmai), 15 jogszabályoldal, 13 témaoldal, ütközésjegyzék (14 tétel), 6 ÖRT-oldal, forrásjegyzék.

**Szándékosan nincs benne:** az ÖRT tagoknak szóló elvi állásfoglalásai és az etikai bizottsági határozatok (csak tagoknak elérhetők; ezek feltöltése javít a legtöbbet), valamint az előzetes véleményezések bizalmas anyagai.

## Telepítés (Vercel, ajánlott)

1. Töltsd fel a repót GitHubra.
2. [vercel.com](https://vercel.com) → *Add New Project* → válaszd ki a repót. A Next.js-t magától felismeri.
3. *Environment Variables*:
   - `ANTHROPIC_API_KEY` – a [console.anthropic.com](https://console.anthropic.com) kulcsa
   - `APP_PASSWORD` – a belépési jelszó
   - `AUTH_SECRET` – tetszőleges hosszú véletlen szöveg (pl. `openssl rand -hex 32`)
   - opcionális: `ANTHROPIC_MODEL` (alapértelmezés: `claude-haiku-5-5`)
4. *Deploy*. Kész.

A jelszót és a kulcsot soha ne írd a repóba. Jelszócsere után az összes korábbi belépés érvénytelen lesz.

## Helyi futtatás

```bash
npm install
cp .env.example .env.local   # töltsd ki
npm run dev                  # http://localhost:3000
```

Node 20 vagy újabb kell.

## Hogyan működik egy kérdés

```
kérdés ─► Haiku + tartalomjegyzék (gyorsítótárazva)
            │
            ├─ read_page(["tema-alkohol","kodex-18"])   ─► wiki oldalak szövege
            ├─ search_wiki("…")  (ha a tartalomjegyzék nem elég)
            │
            └─► válasz hivatkozásokkal: [Kódex 18. cikk (20)](wiki:kodex-18)
                 a felületen kattintható forrás-címke, ami megnyitja a pontos szöveget
```

- `app/api/chat/route.ts` – az eszközhívási kör (legfeljebb 8 lépés), NDJSON-folyamként küldi a lépéseket és a választ.
- `lib/prompt.ts` – a válaszoló utasításai (forrásolás, ütközések, „nincs adat” szabály).
- `lib/wiki.ts` – oldalbetöltés és ékezetfüggetlen keresés.
- `middleware.ts`, `lib/auth.ts` – egyjelszavas zár minden oldalon és API-n.
- A felület mutatja, mely oldalakat olvasta a modell, és hány tokenbe került a válasz.

## A tudásbázis frissítése

Ha változik a Kódex vagy egy jogszabály:

```bash
# Kódex új PDF-ből
pip install pymupdf
python3 scripts/ingest/kodex_extract.py uj_kodex.pdf > /tmp/kodex.txt
python3 scripts/ingest/kodex_split.py /tmp/kodex.txt sources/kodex.json

# Jogszabály: a Netjogtár oldalát mentsd le HTML-ként, majd
python3 scripts/ingest/jogtar.py mentett_oldal.html > sources/grt.txt

# forrásoldalak újragenerálása + hivatkozás-ellenőrzés
python3 scripts/ingest/build_source_pages.py
python3 scripts/ingest/check_citations.py
```

Ezután a témaoldalakat (`wiki/tema-*.md`) és az ütközésjegyzéket (`wiki/utkozesek.md`) kell átnézni: ez az a lépés, ahol a forrásokat összevetjük. A `check_citations.py` jelzi, ha egy témaoldal olyan cikkre vagy bekezdésre hivatkozik, ami már nem létezik. Új oldal hozzáadása: egy új `.md` fájl a `wiki/` mappában frontmatterrel (`name`, `description`, `tipus`, `forras`, `hatalyos`); a tartalomjegyzék buildkor magától frissül.

ÖRT tagi állásfoglalások hozzáadása: oldalanként egy `wiki/allasfoglalas-*.md`, `tipus: ort`, és a releváns témaoldalról link.

## Korlátok (MVP)

- Tájékoztató eszköz, nem jogi tanács és nem ÖRT-állásfoglalás; ezt a felület is jelzi.
- Csak a fenti forrásokat ismeri. Más jogszabályra (pl. Gyvt., GDPR, élelmiszerjog, gyógyszerreklám) épülő kérdésnél azt mondja, hogy nincs adat.
- A beszélgetések nem tárolódnak; a felhasználók között nincs elkülönítés (egy közös jelszó).
- Pontosságmérés élesítés előtt: érdemes az ÖRT jogászától 20–30 valódi tagi kérdést megoldókulccsal kérni, és azon mérni.
