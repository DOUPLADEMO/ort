import re,html,sys
s=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
s=re.sub(r'<(script|style)[^>]*>.*?</\1>','',s,flags=re.S)
s=re.sub(r'<sup[^>]*>.*?</sup>','',s,flags=re.S)
s=re.sub(r'(?i)</?(p|div|br|h\d|li|tr)[^>]*>','\n',s)
t=html.unescape(re.sub(r'<[^>]+>','',s))
t=re.sub(r'[ \t ]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t)
lines=[l.strip() for l in t.split('\n')]
hat=next((l for l in lines if l.startswith('Hatály:')),'')
# body: from first line starting with law intro to footnotes
start=next(i for i,l in enumerate(lines) if re.match(r'^1\. §',l))
# include preamble lines just before 1. § that look like headings (up to 6 lines)
end=next((i for i,l in enumerate(lines) if i>start and re.match(r'^(Megállapította|Beiktatta|Módosította|Hatályon kívül helyezte):',l)),len(lines))
body=[l for l in lines[start:end] if l and l not in ('*',)]
body=[re.sub(r'^\* ?','',l) for l in body]
body=[re.sub(r' \*(?= |$)','',l) for l in body]
print(hat); print('\n'.join(body))
