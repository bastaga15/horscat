import sys, verifier_recits as v
t=v.page_texte(sys.argv[1])
if t is None: print("NONE"); sys.exit()
import re
for kw in sys.argv[2:]:
    for m in re.finditer(kw,t):
        s=max(0,m.start()-500); print('...',t[s:m.end()+700].replace('\n',' | '),'\n-----')
        break
