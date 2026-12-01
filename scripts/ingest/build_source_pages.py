#!/usr/bin/env python3
"""
Forrásoldalak generálása a wikibe.

A tudás-wiki két rétegből áll:
  1. forrásoldalak (ez a script írja): a Kódex cikkei és a jogszabályok szakaszai
     szó szerint, bekezdésszámokkal, hatályossági adatokkal. Ezek a "bizonyítékok".
  2. témaoldalak és ütközésjegyzék (kézzel / ügynökkel írt, wiki/tema-*.md, wiki/utkozesek.md):
     a források egyszer elolvasott, összevetett, forrásmegjelölt tényei.

Futtatás a repo gyökeréből:
    python3 scripts/ingest/build_source_pages.py

A sources/ mappában lévő, már megtisztított szövegekből dolgozik. Új Kódex-verziónál:
    python3 scripts/ingest/kodex_extract.py uj_kodex.pdf > /tmp/k.txt
    python3 scripts/ingest/kodex_split.py /tmp/k.txt sources/kodex.json
Új jogszabályállapotnál (Netjogtár HTML mentése után):
    python3 scripts/ingest/jogtar.py mentett.html > sources/grt.txt
"""
import json, re, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'sources')
WIKI = os.path.join(ROOT, 'wiki')
TODAY = '2026-12-01'

KODEX_META = {
    'forras': 'Magyar Reklámetikai Kódex (jóváhagyva 2023. április 4., hatályos 2023. június 30-tól)',
    'url': 'https://www.ort.hu/wp-content/uploads/2024/11/magyar_reklametikai_kodex_online_2024.pdf',
}

# Kódex-cikk -> kapcsolódó témaoldalak és jogszabályoldalak
KODEX_LINKS = {
    1: ['tema-felelosseg-es-eljaras'], 2: ['tema-megtevesztes-arak-promocio', 'fttv-01-05'],
    3: ['tema-abrazolas-es-ertekek', 'grt-07-17'], 4: ['tema-influenszer-es-azonosithatosag', 'smtv-20', 'fttv-melleklet'],
    5: [], 6: ['fttv-06-07'], 7: [], 8: ['tema-adatvedelem-dm-oba', 'grt-01-06'],
    9: ['tema-felelosseg-es-eljaras', 'grt-23-27'], 10: ['tema-megtevesztes-arak-promocio', 'fttv-06-07', 'fttv-melleklet'],
    11: ['mttv-32-34'], 12: ['tema-gyermekek', 'grt-07-17', 'mttv-09-10', 'fttv-melleklet'],
    13: ['tema-megtevesztes-arak-promocio', 'fttv-melleklet'], 14: ['tema-elelmiszer-egeszseg-kozmetikum'],
    15: ['tema-elelmiszer-egeszseg-kozmetikum'], 16: ['tema-elelmiszer-egeszseg-kozmetikum'],
    17: ['tema-elelmiszer-egeszseg-kozmetikum'], 18: ['tema-alkohol', 'grt-18'], 19: ['tema-jarmu'],
    20: ['tema-szerencsejatek', 'grt-21-22'], 21: ['tema-szerencsejatek'], 22: ['tema-zold-allitasok', 'fttv-melleklet', 'utkozesek'],
    23: ['tema-megtevesztes-arak-promocio'], 24: ['kodex-iii-definiciok', 'tema-digitalis-reklam'],
    25: ['tema-influenszer-es-azonosithatosag', 'tema-digitalis-reklam'], 26: ['tema-digitalis-reklam', 'tema-megtevesztes-arak-promocio'],
    27: ['tema-influenszer-es-azonosithatosag'], 28: ['tema-adatvedelem-dm-oba', 'grt-01-06'],
    29: ['tema-gyermekek', 'tema-digitalis-reklam'], 30: ['tema-adatvedelem-dm-oba'],
}

LAWS = {
    'grt': {
        'file': 'grt.txt', 'nev': 'Grt.', 'teljes': '2008. évi XLVIII. törvény a gazdasági reklámtevékenység alapvető feltételeiről és egyes korlátairól (Grt., „reklámtörvény”)',
        'url': 'https://net.jogtar.hu/jogszabaly?docid=a0800048.tv',
        'pages': [
            ('grt-01-06', '1–6. §', 'Hatály, fogalmak, reklámozói adatszolgáltatás, reklámközvetítés, közvetlen üzletszerzés (DM) hozzájárulás', r'^1\. §', r'^7\. §', ['tema-adatvedelem-dm-oba', 'tema-felelosseg-es-eljaras']),
            ('grt-07-17', '7–17. §', 'Általános reklámtilalmak: erőszak, környezet, gyermekek (8. §), szexualitás, tudatosan nem észlelhető reklám, fegyver, veszélyes eb, szerv, terhességmegszakítás', r'^7\. §', r'^18\. §', ['tema-gyermekek', 'tema-abrazolas-es-ertekek', 'tema-tiltott-es-korlatozott-termekek']),
            ('grt-18', '18. §', 'Alkoholtartalmú ital reklámjának tilalmai és közzétételi korlátai', r'^18\. §', r'^19\. §', ['tema-alkohol']),
            ('grt-19-20', '19–20. §', 'Dohánytermék reklámjának és szponzorálásának tilalma (e-cigaretta és kapcsolódó termékek is)', r'^19\. §', r'^21\. §', ['tema-tiltott-es-korlatozott-termekek']),
            ('grt-21-22', '21–22. §', 'Szerencsejáték reklámjának korlátai; temetkezési szolgáltatás reklámja', r'^21\. §', r'^Felelősségi szabályok', ['tema-szerencsejatek', 'tema-tiltott-es-korlatozott-termekek']),
            ('grt-23-27', '23–27. §', 'Felelősség (reklámozó, reklámszolgáltató, közzétevő), eljáró hatóságok, elévülés', r'^Felelősségi szabályok', r'^39\. §', ['tema-felelosseg-es-eljaras']),
        ],
    },
    'fttv': {
        'file': 'fttv.txt', 'nev': 'Fttv.', 'teljes': '2008. évi XLVII. törvény a fogyasztókkal szembeni tisztességtelen kereskedelmi gyakorlat tilalmáról (Fttv.)',
        'url': 'https://net.jogtar.hu/jogszabaly?docid=a0800047.tv',
        'pages': [
            ('fttv-01-05', '1–5. §', 'Hatály, fogalmak (köztük a környezetbarát állítás, fenntarthatósági címke, tanúsítási rendszer 2026-os fogalmai), a tisztességtelenség általános tilalma, a fogyasztói mérce', r'^1\. §', r'^6\. §', ['tema-zold-allitasok', 'tema-megtevesztes-arak-promocio']),
            ('fttv-06-07', '6–7. §', 'Megtévesztő kereskedelmi gyakorlat és megtévesztő mulasztás (jövőbeli környezeti teljesítményre vonatkozó állítás is)', r'^6\. §', r'^8\. §', ['tema-megtevesztes-arak-promocio', 'tema-zold-allitasok']),
            ('fttv-08', '8. §', 'Agresszív kereskedelmi gyakorlat', r'^8\. §', r'^9\. §', ['tema-megtevesztes-arak-promocio']),
            ('fttv-09-28', '9–28. §', 'Felelősség, eljáró hatóságok (fogyasztóvédelmi hatóság, GVH, MNB), eljárási szabályok, szankciók', r'^9\. §', r'^Melléklet a 2008', ['tema-felelosseg-es-eljaras']),
            ('fttv-melleklet', 'Melléklet', 'Feketelista: minden körülmények között tisztességtelen kereskedelmi gyakorlatok (1–47. pont)', r'^Melléklet a 2008', None, ['tema-megtevesztes-arak-promocio', 'tema-zold-allitasok', 'tema-influenszer-es-azonosithatosag', 'tema-gyermekek']),
        ],
    },
    'mttv': {
        'file': 'mttv.txt', 'nev': 'Mttv.', 'teljes': '2010. évi CLXXXV. törvény a médiaszolgáltatásokról és a tömegkommunikációról (Mttv., „médiatörvény”) – kivonat',
        'url': 'https://net.jogtar.hu/jogszabaly?docid=a1000185.tv',
        'pages': [
            ('mttv-09-10', '9–10. §', 'Kiskorúak védelme a médiaszolgáltatásban: korhatár-kategóriák és közzétételi idősávok', r'^9\. §', r'^23\. §', ['tema-gyermekek']),
            ('mttv-23-31', '23–31. §', 'Kereskedelmi közlemények a médiaszolgáltatásban, támogatás (szponzorálás), termékmegjelenítés', r'^23\. §', r'^32\. §', ['tema-influenszer-es-azonosithatosag']),
            ('mttv-32-34', '32–34. §', 'Politikai reklám, közérdekű közlemény, társadalmi célú reklám; reklám elkülönítése és elhelyezése a lineáris médiaszolgáltatásban', r'^32\. §', None, []),
        ],
    },
    'smtv': {
        'file': 'smtv.txt', 'nev': 'Smtv.', 'teljes': '2010. évi CIV. törvény a sajtószabadságról és a médiatartalmak alapvető szabályairól (Smtv., „médiaalkotmány”) – kivonat',
        'url': 'https://net.jogtar.hu/jogszabaly?docid=a1000104.tv',
        'pages': [
            ('smtv-20', '20. §', 'Kereskedelmi közlemény felismerhetősége, burkolt és tudatosan nem észlelhető kereskedelmi közlemény tilalma, támogatás', r'^20\. §', r'^20/A\. §', ['tema-influenszer-es-azonosithatosag']),
        ],
    },
}


def fm(d):
    out = ['---']
    for k, v in d.items():
        if isinstance(v, list):
            out.append(f'{k}: [{", ".join(v)}]')
        else:
            out.append(f'{k}: {v}')
    out.append('---')
    return '\n'.join(out)


def write(slug, frontmatter, body):
    with open(os.path.join(WIKI, slug + '.md'), 'w') as f:
        f.write(fm(frontmatter) + '\n\n' + body.strip() + '\n')


def kodex_pages():
    arts = json.load(open(os.path.join(SRC, 'kodex.json')))
    section3 = ''
    for a in arts:
        paras = []
        for n, t in a['paras']:
            t = re.sub(r'\s*0[23]\. A reklámozás különös szabályai\s*$', '', t)
            m = re.search(r'\s*03\. Digitális térben közzétett reklám\s*', t)
            if m:
                section3 = t[m.end():]
                t = t[:m.start()]
            t = t.replace('­', '').strip()
            paras.append((n, t))
        a['paras'] = paras
    resz = lambda n: 'I. Általános szabályok' if n <= 9 else ('II. A reklámozás különös szabályai' if n <= 23 else 'III. Digitális térben közzétett reklám')
    for a in arts:
        n = a['num']; slug = f'kodex-{n:02d}'
        links = KODEX_LINKS.get(n, [])
        body = [f"# Magyar Reklámetikai Kódex – {n}. cikk: {a['title']}", '',
                f"Rész: {resz(n)}. Forrás: {KODEX_META['forras']}. Hivatkozás: „Kódex {n}. cikk (bekezdés)”.", '']
        intro = (a.get('intro') or '').replace('\u00ad', '').strip()
        if intro.startswith(a['title']):
            intro = intro[len(a['title']):].strip()
        a['intro'] = intro
        if a.get('intro'):
            body += ['## Bevezető rendelkezés / fogalommeghatározás', '', a['intro'].replace('­', ''), '']
        body += ['## A cikk szövege', '']
        for p, t in a['paras']:
            body.append(f'**({p})** {t} *[Kódex {n}. cikk ({p})]*')
            body.append('')
        if links:
            body += ['## Kapcsolódó oldalak', ''] + [f'- [[{l}]]' for l in links]
        write(slug, {
            'name': slug,
            'description': f"A Kódex {n}. cikke ({a['title']}) szó szerint, bekezdésenként.",
            'tipus': 'forras', 'forras': 'Magyar Reklámetikai Kódex 2023', 'hatalyos': '2023-06-30',
        }, '\n'.join(body))
    # III. rész fogalmai
    s3 = re.sub(r'\s*•\s*', '\n- ', section3)
    write('kodex-iii-definiciok', {
        'name': 'kodex-iii-definiciok', 'description': 'A Kódex III. részének (digitális reklám) fogalommeghatározásai: digitális és online reklám, egyénileg célzott kommunikáció, OBA, first/second/third party adat, különleges adat, kifejezett hozzájárulás.',
        'tipus': 'forras', 'forras': 'Magyar Reklámetikai Kódex 2023', 'hatalyos': '2023-06-30',
    }, '# Kódex III. rész – Digitális térben közzétett reklám: fogalmak\n\nForrás: ' + KODEX_META['forras'] + '. Hivatkozás: „Kódex III. rész, Definíciók”.\n\n' + s3 + '\n\n## Kapcsolódó oldalak\n\n- [[kodex-24]]\n- [[kodex-30]]\n- [[tema-digitalis-reklam]]\n- [[tema-adatvedelem-dm-oba]]')
    return arts


def kodex_preface():
    write('kodex-eloszo', {
        'name': 'kodex-eloszo', 'description': 'A Kódex előszava: célja, története (1981), viszonya a jogszabályokhoz (részletesebb, olykor szigorúbb), verziója és hatálybalépése.',
        'tipus': 'forras', 'forras': 'Magyar Reklámetikai Kódex 2023', 'hatalyos': '2023-06-30',
    }, """# Magyar Reklámetikai Kódex – Előszó és verzióadatok

- [stated] A Kódex a Magyarországon reklámtevékenységet folytatók szakmai-etikai normagyűjteménye; az Országgyűlés a Grt. és az Fttv. preambulumában is elismerte a szakmai önszabályozást. [Kódex, Előszó]
- Az első Magyar Reklámetikai Kódexet a Magyar Reklámszövetség 1981-ben hozta létre, a Nemzetközi Kereskedelmi Kamara (ICC) kódexe alapján. [Kódex, Előszó]
- Az átdolgozás alapja többek között az ICC Reklám- és Marketingkommunikáció Kódexének 2018. évi kiadása. [Kódex, Előszó]
- A Kódex általában nem tér ki a jogszabályi előírásokra, azokat ismertnek tekinti; természeténél fogva a jognál részletesebb, olykor szigorúbb. [Kódex, Előszó]
- A Kódexet a reklámszakma szervezetei 2023. április 4-én hagyták jóvá, hatályos 2023. június 30-tól. [Kódex, Előszó]
- Az ÖRT a Kódex elkészítésében, módosításában a Magyar Reklámszövetséggel közösen vezető szerepet játszik. [ÖRT honlap, ort.hu/ort]

## Ami ebből a tudásbázis használatára következik

- A Kódex 2023-as, a tudásbázisban szereplő jogszabályszövegek 2026 őszi állapotúak. Ahol a jog azóta változott, az ütközés a [[utkozesek]] oldalon szerepel.
- Ha a Kódex és a jogszabály eltér, a jogszabálynak minden esetben meg kell felelni [Kódex 2. cikk (2)]; a Kódex ennél többet is elvárhat.

## Kapcsolódó oldalak

- [[kodex-01]]
- [[kodex-02]]
- [[utkozesek]]
- [[forrasok]]
""".replace('- [stated] ', '- '))


def law_pages():
    out = []
    for key, L in LAWS.items():
        lines = open(os.path.join(SRC, L['file'])).read().split('\n')
        hat = lines[0].replace('Hatály:', '').strip(' ()')
        body_lines = lines[1:]
        for slug, cim, leiras, start, end, links in L['pages']:
            i = next(k for k, l in enumerate(body_lines) if re.match(start, l))
            j = len(body_lines)
            if end:
                j = next((k for k, l in enumerate(body_lines) if k > i and re.match(end, l)), len(body_lines))
            chunk = [l for l in body_lines[i:j] if l.strip()]
            text = []
            cur_sec = None
            for l in chunk:
                m = re.match(r'^(\d+/?[A-Z]?)\. §', l)
                if m:
                    cur_sec = m.group(1)
                    text.append('')
                    text.append(f"### {L['nev']} {cur_sec}. §")
                    text.append('')
                if not re.match(r'^(\d+/?[A-Z]?\. §|\(\d+[a-z]?\)|[a-z]{1,2}\) |\d+\. )', l) and len(l) < 90 and not l.endswith(('.', ',', ';', ':')):
                    text.append(f'*{l}*')
                else:
                    text.append(l + '  ')
            body = [f"# {L['nev']} {cim} – {leiras}", '',
                    f"Forrás: {L['teljes']}. Hatályos szöveg ({hat} időállapot), Nemzeti Jogszabálytár / Netjogtár: {L['url']}. Hivatkozás: „{L['nev']} X. § (bekezdés) pont”.", '']
            body += text
            if links:
                body += ['', '## Kapcsolódó oldalak', ''] + [f'- [[{x}]]' for x in links]
            write(slug, {'name': slug, 'description': f"{L['nev']} {cim}: {leiras}. Szó szerinti szöveg, {hat} időállapot.",
                         'tipus': 'forras', 'forras': L['nev'], 'hatalyos': hat}, '\n'.join(body))
            out.append(slug)
    return out


if __name__ == '__main__':
    os.makedirs(WIKI, exist_ok=True)
    kodex_preface()
    kodex_pages()
    print('jogszabályoldalak:', law_pages())
