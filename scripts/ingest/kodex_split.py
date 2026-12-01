import sys, re, json
txt = open(sys.argv[1]).read()
lines = txt.split('\n')
heads = [i for i,l in enumerate(lines) if re.match(r'^(\d+)\. ?[Cc]ikkely\b', l)]
# body starts at second "1. Cikkely"
ones = [i for i in heads if re.match(r'^1\. ?[Cc]ikkely', lines[i])]
start = ones[1]
heads = [i for i in heads if i >= start]
arts = []
for k,i in enumerate(heads):
    j = heads[k+1] if k+1 < len(heads) else len(lines)
    num = int(re.match(r'^(\d+)', lines[i]).group(1))
    rest = re.sub(r'^\d+\. ?[Cc]ikkely\s*', '', lines[i]).strip()
    body = lines[i+1:j]
    # title: rest + following lines until a paragraph number line
    title = [rest] if rest else []
    b = 0
    while b < len(body) and not re.match(r'^\d+\.(\s|$)', body[b]):
        title.append(body[b]); b += 1
    body = body[b:]
    # drop section dividers like "02." / "Különös szabályok" noise at end
    paras = []; cur = None
    for l in body:
        m = re.match(r'^(\d+)\.(?:\s+(.*))?$', l)
        if m and (cur is None or int(m.group(1)) == cur[0] + 1):
            if cur: paras.append(cur)
            cur = [int(m.group(1)), (m.group(2) or '').strip()]
        elif cur is not None:
            cur[1] = (cur[1] + ' ' + l.strip()).strip()
    if cur: paras.append(cur)
    t = ' '.join(x.strip() for x in title if x.strip())
    t = re.sub(r'\s+', ' ', t)
    arts.append({'num': num, 'title': t, 'paras': paras})
json.dump(arts, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
for a in arts: print(a['num'], a['title'][:70], len(a['paras']), len(' '.join(p[1] for p in a['paras'])))
