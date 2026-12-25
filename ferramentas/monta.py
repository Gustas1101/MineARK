#!/usr/bin/env python3
"""Monta o jogo: base.js + remendos (patches/*.json) + ramos/*.js -> <saida>/assets/game.js
uso: monta.py [saida] [--so nucleo,doma,...] [--teste]   (sem --so usa ORDEM inteira, pulando o que ainda nao existe)"""
import sys,json,shutil,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parent.parent
ORDEM=['nucleo','ilha','mesas_modelos','mesas','doma','animacoes','ajudante','coordenador','plantas','arvores','lavoura','ajustes']
a=sys.argv[1:]; teste='--teste' in a; so=None
if '--so' in a: i=a.index('--so'); so=a[i+1].split(','); del a[i:i+2]
a=[x for x in a if x!='--teste']; out=R/(a[0] if a else 'dist/tudo')
nomes=[n for n in ORDEM if (so is None or n in so)]
s=(R/'assets/base.js').read_text(encoding='utf8'); err=0
for n in nomes:
    p=R/'patches'/f'{n}.json'
    if not p.exists(): continue
    for k,t in enumerate(json.loads(p.read_text(encoding='utf8'))):
        c=s.count(t['acha'])
        if c!=1: print(f'ERRO remendo {n}[{k}] ({t.get("por","")}): achei {c} vezes, precisa ser 1'); err=1; continue
        s=s.replace(t['acha'],t['troca'])
M='let canvas = document.getElementById("gl");'
assert s.count(M)==1
ext=''.join((R/'ramos'/f'{n}.js').read_text(encoding='utf8')+'\n' for n in nomes if (R/'ramos'/f'{n}.js').exists())
s=s.replace(M,ext+M)
if teste: s+='\nwindow.__e = (c) => eval(c);\n'
(out/'assets').mkdir(parents=True,exist_ok=True)
(out/'assets/game.js').write_text(s,encoding='utf8')
css=(R/'assets/game.css').read_text(encoding='utf8')+''.join('\n'+(R/'ramos'/f'{n}.css').read_text(encoding='utf8') for n in nomes if (R/'ramos'/f'{n}.css').exists())
(out/'assets/game.css').write_text(css,encoding='utf8'); shutil.copy(R/'index.html',out/'index.html'); (out/'.nojekyll').touch()
r=subprocess.run(['node','--check','--input-type=module'],input=s,text=True,capture_output=True)
if r.returncode: print(r.stderr[:1500]); err=1
print('montado em',out,'|',', '.join(n for n in nomes if (R/'ramos'/f'{n}.js').exists()),'|',len(s)//1024,'KB'); sys.exit(err)
