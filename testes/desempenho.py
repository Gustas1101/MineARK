"""ms por passo, triangulos, chamadas e carga, por mapa e nivel, contra a base (dist/base). Grava testes/desempenho.json.
Os ms variam com a maquina: rode com ela livre."""
import subprocess
from comum import *
FOLGA={'ms':(1.35,.6),'triangulos':(1.3,15000),'chamadas':(1.3,20),'carga':(1.6,1500)}
if not (R/'dist/base/assets/game.js').exists(): subprocess.run([sys.executable,str(R/'ferramentas/monta.py'),'dist/base','--teste','--so','base'],check=True)
def mede(pasta,mapa,nivel):
    with abre(mapa,nivel,pasta=pasta) as j:
        lugar(j); j.passa(3); ms=min(j.passa(2) for _ in range(3)); lugar(j); j.passa(.2); T=[]
        for y in (0,1.57,3.14,4.71):
            j.roda(f'G.cam.yaw={y};'); j.passa(.1); T.append(j.custo())
        return {'ms':round(ms,2),'triangulos':round(sum(t['triangulos'] for t in T)/4),'chamadas':round(sum(t['chamadas'] for t in T)/4),'carga':round(j.carga)}
velhos=mapas('dist/base'); out={'pasta':PASTA,'quando':time.strftime('%Y-%m-%d %H:%M'),'medidas':{}}
menor=lambda a,b:{k:min(a[k],b[k]) for k in a} if a else b
passa=lambda a,b:all(a[k]<=b[k]*x+f for k,(x,f) in FOLGA.items())
def par(m,n):
    "base e jogo novo lado a lado; se estourar, repete ate 3 vezes e fica com o menor (outro programa pesado na maquina atrapalha)"
    a=b=None
    for _ in range(3):
        for v in ([m] if m in velhos else velhos[:1]): b=menor(b,mede('dist/base',v,n))
        a=menor(a,mede(PASTA,m,n))
        if passa(a,b): break
    return a,b
for m in mapas():
    for n in ('medio','baixo'):
        novo=m not in velhos; a,b=par(m,n)
        out['medidas'][f'{m}/{n}']={'base':b,'agora':a,'mapa_novo':novo}
        print(f'{m}/{n}'+(f' (mapa novo: comparo com {velhos[0]})' if novo else ''))
        for k,(x,f) in FOLGA.items(): certo(a[k]<=b[k]*x+f,f'{m}/{n} {k}: {b[k]} -> {a[k]}')
# lugares pesados do mapa grande, as vilas e uma base cheia de mesas e bichos
def pesado(m,n):
    with abre(m,n) as j:
        P=j.roda('''const w=G.world,hf=w.hf,H=hf.cfg.half,L=[];for(const x of [-.6,-.3,0,.3,.6])for(const z of [-.6,-.3,0,.3,.6])if(hf.H(x*H,z*H)>w.cfg.water+.5)L.push([x*H,z*H]);for(const v of w.villages)L.push([v.site.x+v.site.r+4,v.site.z]);return L'''); pior={'ms':0,'triangulos':0,'chamadas':0}; onde={}
        for x,z in P:
            j.roda(f'const p=G.player;p.x={x};p.z={z};p.y=G.world.hf.H(p.x,p.z);const s=p.stats;s.hp=s.maxHp;'); j.passa(1.5); a={'ms':min(j.passa(1),j.passa(1)),**j.custo()}
            for k in pior:
                if a[k]>pior[k]: pior[k]=round(a[k],2); onde[k]=[round(x),round(z)]
            j.roda('const s=G.player.stats;s.hp=s.maxHp;if(G.dead)G.respawn()')
        return pior,onde,j.erros[:3]
def cheia(m,n):
    with abre(m,n) as j:
        lugar(j); j.passa(2); a={'ms':min(j.passa(1) for _ in range(3)),**j.custo()}
        j.roda('''const p=G.player,w=G.world,y=(x,z)=>w.hf.H(x,z);if(G.ms)MS_ORDEM.forEach((id,i)=>{const x=p.x+(i%4-1.5)*3,z=p.z-4-Math.floor(i/4)*3,m=G.ms.poe(id,x,y(x,z),z,0);if(m.D.fogo){m.comb={id:'madeira',q:40};m.queima=99;m.fila.push({k:msChave(id,0),n:30,p:0})}});
          let k=0;for(const a of w.animals)if(k<12&&G.mec.T(a)&&!a.pet&&a.hp>0&&a.sp.habitat!=='agua'){a.x=p.x+k-6;a.z=p.z-3;a.pet=G.mec.petData(a,{name:'P'+k++,hx:a.x,hz:a.z})}G.mec.refreshPets();''')
        j.passa(2); b={'ms':min(j.passa(1) for _ in range(3)),**j.custo()}; return a,b,j.erros[:3]
grande=[m for m in mapas() if m not in velhos]
for n in ('medio','baixo'):
    for m in grande:
        p,o,e=pesado(m,n); teto={'medio':(3.0,439000,227),'baixo':(1.8,154000,144)}[n]; out['medidas'][f'{m}/{n}/pior lugar']={'agora':p,'onde':o}
        print(f'{m}/{n}: pior lugar'); certo(not e,'sem erros',e)
        for k,t in zip(('ms','triangulos','chamadas'),teto): certo(p[k]<=t*1.35,f'{m}/{n} pior {k}: {p[k]} (referencia {t}) em {o[k]}')
    a,b,e=cheia(velhos[0],n); out['medidas'][f'{velhos[0]}/{n}/base cheia']={'antes':a,'agora':b}
    certo(not e and b['ms']<=a['ms']*1.6+1.5 and b['chamadas']<=a['chamadas']+110,f"12 mesas + 12 bichos em {velhos[0]}/{n}: {a} -> {b}",e)
(R/'testes/desempenho.json').write_text(json.dumps(out,indent=1,ensure_ascii=False)); fim('desempenho')
