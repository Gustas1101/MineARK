"""Nomes globais repetidos (base x ramos e entre ramos), prefixo de cada ramo, remendos que nao encaixam, CSS que vaza."""
import re
from comum import *
sys.path.insert(0,str(R/'ferramentas'))
PRE={'ilha':'IL','mesas':'MS','mesas_modelos':'MM','doma':'DM','animacoes':'AN','ajudante':'AJ','coordenador':'CO','nucleo':'RAMOS','plantas':'PL','arvores':'AR','lavoura':'LV','ajustes':('NADO','CTL')}
ORDEM=['nucleo','ilha','mesas_modelos','mesas','doma','animacoes','ajudante','coordenador','plantas','arvores','lavoura','ajustes']
D=re.compile(r'^(?:async\s+)?(const|let|var|class|function)\b\s*\*?\s*(.*)$')
def nomes(t):
    out=[]
    for i,l in enumerate(t.split('\n'),1):
        m=D.match(l)
        if not m: continue
        if m[1] in('class','function'): out.append((re.match(r'[\w$]+',m[2])[0],i)); continue
        p=0;ini=True;q=None;k=0;s=re.sub(r'/\*.*?\*/|\s//.*$','',m[2])
        if s[0] in '{[': out+=[(x,i) for x in re.findall(r'[\w$]+',s[:s.find('=')])]; continue
        while k<len(s): # varios nomes na mesma linha: const a = 1, b = 2
            c=s[k]
            if q: k+=2 if c=='\\' else 1; q=None if c==q else q; continue
            if c in '"\'`': q=c
            elif c in '([{': p+=1
            elif c in ')]}': p-=1
            elif c==',' and p==0: ini=True
            elif ini and (r:=re.match(r'[A-Za-z_$][\w$]*',s[k:])): out.append((r[0],i)); ini=False; k+=len(r[0]); continue
            k+=1
    return out
base=(R/'assets/base.js').read_text(encoding='utf8'); dono={n:('base',i) for n,i in nomes(base)}
for r in ORDEM:
    f=R/'ramos'/f'{r}.js'
    if not f.exists(): pula(r,'ainda nao existe'); continue
    t=f.read_text(encoding='utf8'); rep=[];fora=[]
    for n,i in nomes(t):
        if n in dono: rep.append(f'{n} (linha {i}; ja em {dono[n][0]}:{dono[n][1]})')
        else: dono[n]=(r,i)
        if not n.upper().startswith(PRE[r]): fora.append(f'{n}:{i}')
    certo(not rep,f'{r}: nomes sem repetir',rep); certo(not fora,f'{r}: prefixo {PRE[r]}',fora)
    luz=[i for i,l in enumerate(t.split('\n'),1) if 'new PointLight' in l]
    if luz: print(f'  aviso {r}: PointLight nova nas linhas {luz} (so pode antes do fim do carregamento)')
s=base
for r in ORDEM:
    f=R/'patches'/f'{r}.json'
    if not f.exists(): continue
    for k,p in enumerate(json.loads(f.read_text(encoding='utf8'))):
        c=s.count(p['acha'])
        if certo(c==1,f'remendo {r}[{k}] encaixa',f'{p.get("por")}: achei {c}'): s=s.replace(p['acha'],p['troca'])
usadas=set(re.findall(r'\.([a-zA-Z][\w-]*)',(R/'assets/game.css').read_text(encoding='utf8')))
for r in ORDEM:
    f=R/'ramos'/f'{r}.css'
    if not f.exists(): continue
    c=re.sub(r'/\*.*?\*/','',f.read_text(encoding='utf8'),flags=re.S)
    if c.count('{')!=c.count('}'): certo(False,f'{r}.css: chaves fechadas')
    solto=[x.strip() for x in re.findall(r'(?:^|\})\s*([^{}@]+)\{',c) for x in x.split(',') if str(PRE[r]).lower()+'-' not in x.lower() and x.strip()]
    if solto: print(f'  aviso {r}.css mexe fora do prefixo:',', '.join(sorted(set(solto))[:8]))
fim('nomes')
