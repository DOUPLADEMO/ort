#!/usr/bin/env python3
"""Ellenőrzi, hogy a wiki minden hivatkozása létező forrásszakaszra mutat, és minden [[link]] célja létezik."""
import json, re, os, glob, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
arts = {a['num']: {p for p, _ in a['paras']} for a in json.load(open(f'{ROOT}/sources/kodex.json'))}
def law_secs(fn):
    d = {}; cur = None
    for l in open(f'{ROOT}/sources/{fn}').read().split('\n')[1:]:
        m = re.match(r'^(\d+/?[A-Z]?)\. §', l)
        if m: cur = m.group(1); d[cur] = set()
        if l.startswith('Melléklet'): cur = 'M'; d['M'] = set()
        if cur:
            for b in re.findall(r'(?:^|§ )\((\d+[a-z]?)\)', l): d[cur].add(b)
            if cur == 'M':
                m2 = re.match(r'^(\d+)\. ', l)
                if m2: d['M'].add(m2.group(1))
    return d
laws = {'Grt.': law_secs('grt.txt'), 'Fttv.': law_secs('fttv.txt'), 'Mttv.': law_secs('mttv.txt'), 'Smtv.': law_secs('smtv.txt')}
slugs = {os.path.basename(f)[:-3] for f in glob.glob(f'{ROOT}/wiki/*.md')}
errs = 0
def expand(s):
    out = []
    for part in re.split(r',\s*', s):
        r = re.findall(r'\((\d+[a-z]?)\)', part)
        if len(r) == 2 and '–' in part and r[0].isdigit() and r[1].isdigit():
            out += [str(i) for i in range(int(r[0]), int(r[1]) + 1)]
        else: out += r
    return out
for f in sorted(g for g in glob.glob(f'{ROOT}/wiki/*.md') if not os.path.basename(g).startswith('_')):
    t = open(f).read(); name = os.path.basename(f)
    if name.startswith(('kodex-', 'grt-', 'fttv-', 'mttv-', 'smtv-')) and 'tipus: forras' in t: 
        pass
    for l in re.findall(r'\[\[([^\]]+)\]\]', t):
        if l not in slugs: print(f'{name}: hiányzó link [[{l}]]'); errs += 1
    if 'tipus: forras' in t: continue
    for cit in re.findall(r'\[([^\[\]]*?)\]', t):
        for m in re.finditer(r'Kódex (\d+)\. cikk((?:\s*\(\d+\)(?:\s*–\s*\(\d+\))?,?)*)', cit):
            n = int(m.group(1))
            if n not in arts: print(f'{name}: nincs Kódex {n}. cikk'); errs += 1; continue
            for p in expand(m.group(2)):
                if int(p) not in arts[n]: print(f'{name}: Kódex {n}. cikk ({p}) nem létezik'); errs += 1
        for m in re.finditer(r'(Grt\.|Fttv\.|Mttv\.|Smtv\.) (\d+/?[A-Z]?)\. §((?:\s*\(\d+[a-z]?\)(?:\s*–\s*\(\d+[a-z]?\))?,?)*)', cit):
            L, s = m.group(1), m.group(2)
            if s not in laws[L]: print(f'{name}: nincs {L} {s}. §'); errs += 1; continue
            for p in expand(m.group(3)):
                if p not in laws[L][s] and not (p == '1' and laws[L][s] == set()):
                    print(f'{name}: {L} {s}. § ({p}) nem található'); errs += 1
        for m in re.finditer(r'(Fttv\.) Melléklet ((?:\d+[–,\s]*)+)\.? ?pont', cit):
            for x in re.findall(r'\d+(?:–\d+)?', m.group(2)):
                a, _, b = x.partition('–')
                for k in range(int(a), int(b or a) + 1):
                    if str(k) not in laws['Fttv.']['M']: print(f'{name}: Fttv. Melléklet {k} nincs'); errs += 1
print('hibák:', errs); sys.exit(1 if errs else 0)
