"""Base dos testes. Todos aceitam a pasta montada como 1o argumento (padrao: dist/tudo). Monte com --teste."""
import sys,json,time,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(R/'ferramentas'))
from joga import Jogo
_a=[x for x in sys.argv[1:] if not x.startswith('--')]
PASTA=_a[0] if _a else 'dist/tudo'
falhas=[]
def certo(cond,nome,extra=''):
    print(('  ok    ' if cond else '  FALHA ')+nome+((' | '+str(extra)[:300]) if extra!='' and not cond else ''),flush=True)
    if not cond: falhas.append(nome)
    return cond
def pula(nome,porque): print(f'  pulei {nome} | {porque}',flush=True)
def fim(titulo):
    print(f'{titulo}: '+('PASSOU' if not falhas else f'{len(falhas)} falha(s): '+'; '.join(falhas)),flush=True); sys.exit(1 if falhas else 0)
def abre(mapa,nivel='baixo',pasta=None,**k): return Jogo(pasta or PASTA,mapa=mapa,nivel=nivel,**k)
def mapas(pasta=None):
    with abre('',pasta=pasta) as j: return j.e('MAPS.map(m=>m.id)')
def lugar(j,semente=7):
    "poe o jogador sempre no mesmo ponto e olhando para o mesmo lado, para comparar numeros"
    j.roda(f"const w=G.world,s=findSpawn(w.hf,{semente},(x,z)=>w.spatial.blocked(x,z,1.2)),p=G.player;p.x=s.x;p.z=s.z;p.y=w.hf.H(s.x,s.z);p.face=0;G.cam.yaw=0;")
