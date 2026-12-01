import sys, re, pymupdf
d = pymupdf.open(sys.argv[1])
out = []
for pn, p in enumerate(d):
    W = p.rect.width; mid = W/2 if W > 1000 else W
    blocks = [b for b in p.get_text('blocks') if b[6] == 0]
    cols = [[b for b in blocks if b[0] < mid], [b for b in blocks if b[0] >= mid]]
    for col in cols:
        for b in sorted(col, key=lambda b: (b[1], b[0])):
            t = b[4]
            if b[1] > 700 and re.fullmatch(r'[\d\s]+', t): continue
            out.append(t.strip('\n'))
txt = '\n'.join(out)
txt = re.sub(r'[\x00-\x08\x0b-\x1f]', '', txt).replace('\t', ' ')
txt = re.sub(r'\xad\s*\n\s*', '', txt)
txt = re.sub(r'(\w)-\n(?!(és|vagy|illetve)\b)([a-záéíóöőúüű])', r'\1\3', txt)
txt = re.sub(r'[  ]+', ' ', txt)
txt = re.sub(r' *\n *', '\n', txt)
print(txt)
