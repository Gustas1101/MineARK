"""Jogador novo na ilha, com a tecla E de verdade: corta árvore, tira o toco, limpa um quadrado, ergue base e parede, planta as mudas ao lado,
acha semente em arbusto, planta, espera, colhe, assa, vê o minério voltar em 24 min, salva e abre. Depois abre os saves testes/saves/publicada_*.json,
feitos na versão publicada antes das plantas (dia de 600 s, árvore que voltava sozinha). FOTOS=pasta tira fotos; NIVEL=baixo|medio|alto."""
from comum import *
import os
FOTO=os.environ.get('FOTOS'); NIVEL=os.environ.get('NIVEL','medio')
JS="""const p=G.player,w=G.world,hf=w.hf,inv=p.inv;
const vai=(x,z)=>{hf.yRef=1e9;p.x=x;p.z=z;p.y=hf.surf(x,z);p.vy=0;p.ilTopo=null;p.swimming=false;p.action=0};
const mira=(o,ok,d=.9)=>{for(let k=0;k<16;k++){const a=k*TAU/16,x=o.x+Math.sin(a)*((o.r??.4)+d),z=o.z+Math.cos(a)*((o.r??.4)+d);if(w.spatial.blocked(x,z,.3)||Math.abs(hf.surf(x,z)-hf.surf(o.x,o.z))>1)continue;vai(x,z);p.face=Math.atan2(o.x-x,o.z-z);G.cam.yaw=p.face+Math.PI;G.target=G.findTarget();if(ok(G.target))return true}return false};
const mao=(id)=>{let i=inv.slots.findIndex(s=>s?.id===id);if(i<0){i=inv.slots.slice(0,6).findIndex(s=>!s);if(id)return false;G.selectHot(i);return true}if(i>5){inv.swap(i,0);i=0}G.selectHot(i);return true};
const cuida=()=>{const s=p.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100};"""
def tem(j,i): return j.e(f'G.player.inv.count({json.dumps(i)})')
def E(j,seg=.1,depois=.8):
    j.p.keyboard.down('KeyE'); j.passa(seg); j.p.keyboard.up('KeyE'); j.passa(depois)
def foto(j,n,dx=None,dy=2.2,dz=0,ui=True):
    if not FOTO: return
    if dx is not None: j.roda(f"const p=G.player,c=G.gfx.camera;c.position.set(p.x+{dx},p.y+{dy},p.z+{dz});c.lookAt(p.x,p.y+.6,p.z);c.updateMatrixWorld()")
    j.foto(f'{FOTO}/{n}.png',ui=ui)
def corta(j,cond='true'):
    "derruba a árvore mais perto que serve, só com E; devolve [id, x, z, batidas] ou None"
    n=j.roda(JS+f"mao(null);const L=w.nodes.concat(w.deco).filter(n=>n.type==='tree'&&n.amt>=1&&n.r<1&&({cond})).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,8);for(const n of L)if(mira(n,t=>t?.n===n)){{window.alvo=n;return [n.id,n.x,n.z,n.style]}}return null")
    if not n: return None
    k=0
    while j.e('window.alvo.amt')>=1 and k<12: E(j,.05,.85); k+=1
    return n+[k]
def ergue(j,peca):
    j.roda(JS+f"cuida();G.build.start('bld:{peca}')")
    # com base já feita, tenta de quatro lados dela, a 3 m
    for lado,pit in [(l,q) for l in ((0,1,2,3) if j.e('G.build.bs.pcs.length') else (None,)) for q in (.55,.35,.8,.15)]:
        if lado is not None: j.roda(JS+f"const f=G.build.bs.pcs[0];vai(f.x+Math.sin({lado}*TAU/4)*3,f.z+Math.cos({lado}*TAU/4)*3)")
        for k in range(16):
            j.roda(f"G.cam.yaw={k}*TAU/16;G.cam.pitch={pit}"); j.passa(1/30)
            if j.e('G.build.ghost&&G.build.ghost.cand&&!G.build.ghost.why'): n=j.e('G.build.bs.pcs.length'); E(j,.04,.5); j.roda('G.build.cancel()'); return j.e('G.build.bs.pcs.length')==n+1
    w=j.e('G.build.ghost?.why'); j.roda('G.build.cancel()'); print('   ',peca,w); return False
def novo():
    with abre('ilha',NIVEL,tela=(1100,650)) as j:
        j.roda("G.t=.36"); j.passa(2); foto(j,'01_inicio')
        j.roda(JS+"vai(-60,420)"); j.passa(3)
        # --- uma arvore e o toco ---
        m0=tem(j,'madeira'); n=corta(j); certo(n and n[4]==6 and tem(j,'madeira')-m0>=6 and tem(j,'muda_'+n[3])==2,'E derruba em 6 batidas: madeira e 2 mudas',n)
        j.passa(2.5); foto(j,'02_toco',2.4,2.4,2.4); certo(j.e("window.alvo.toco===1&&G.target?.kind==='ar_toco'"),'fica só o toco, com dica de arrancar',j.e('G.target?.kind'))
        E(j); certo(j.e('window.alvo.toco')==0,'mais uma batida tira o toco'); foto(j,'03_sem_toco',2.4,2.4,2.4)
        # --- limpa um quadrado na mata ---
        c=j.roda("""const w=G.world,hf=w.hf,p=G.player;let b=null,m=1e9;for(let a=-60;a<=60;a+=3)for(let k=-60;k<=60;k+=3){const x=p.x+a,z=p.z+k,y=hf.surf(x,z);if(y<3||hf.slope(x,z)>.2||hf.gr(hf.m.TR,x,z)<14||hf.sites.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+20))continue;let i=0,t=0;for(let q=0;q<8;q++)i=Math.max(i,Math.abs(hf.surf(x+Math.cos(q)*5,z+Math.sin(q)*5)-y));
          let r=0;w.spatial.query(x,z,6,c=>{if(c.kind==='node'&&Math.hypot(c.x-x,c.z-z)<6){if(c.ref.type==='tree'&&c.ref.r<1)t++;else r++}});if(t<3||r>1)continue;const v=i*4+Math.abs(t-5)+r*3;if(v<m){m=v;b=[x,z]}}return b"""); certo(c,'achei um pedaço de mata para limpar')
        j.roda(JS+f"vai({c[0]},{c[1]})"); j.passa(2); foto(j,'04_mata',9,7,9,ui=False); q=0
        while q<14 and corta(j,f"Math.hypot(n.x-({c[0]}),n.z-({c[1]}))<6"):
            q+=1; E(j); j.roda('G.player.stats.energia=100;G.player.stats.hp=100')
        r=j.roda(f"let t=0;G.world.spatial.query({c[0]},{c[1]},6,c=>{{const n=c.ref;if(c.kind==='node'&&n.type==='tree'&&n.r<1&&(n.amt>=1||n.toco)&&Math.hypot(c.x-({c[0]}),c.z-({c[1]}))<6)t++}});return t"); certo(q>=3 and r==0,f'quadrado limpo: {q} árvores, nenhum toco',r)
        j.roda(JS+f"vai({c[0]},{c[1]})"); j.passa(3); foto(j,'05_limpo',9,7,9,ui=False)
        # --- base e parede com o material que saiu dali; so a fibra vem de fora ---
        falta=j.roda("const o={};for(const t of ['fund','parede'])for(const [i,q] of Object.entries(bldCost(t,'madeira')))o[i]=(o[i]??0)+q;return Object.entries(o).filter(([i,q])=>G.player.inv.count(i)<q)")
        for i,qt in falta: j.roda(f"G.player.inv.add('{i}',{qt})")
        if falta: print('   material que faltou (dado pelo teste):',falta)
        certo(ergue(j,'fund'),'fundação no quadrado limpo'); certo(ergue(j,'parede'),'parede na fundação')
        # --- mudas ao lado ---
        st=j.e("G.player.inv.slots.find(s=>s?.id.startsWith('muda_'))?.id"); a0=j.e('AR.plant.size')
        for ang in (0,1.6,3.1,4.7):
            if j.e('AR.plant.size')-a0>=2: break
            j.roda(JS+f"const f=G.build.bs.pcs[0],a={ang};mao('{st}');vai(f.x+Math.sin(a)*3.2,f.z+Math.cos(a)*3.2);p.face=a;G.cam.yaw=a+Math.PI"); j.passa(.2)
            if ang==0: foto(j,'06_mira_muda')
            E(j)
        certo(j.e('AR.plant.size')-a0>=2,'duas mudas plantadas ao lado da base',(j.e('AR.plant.size'),j.e('G.target?.nao')))
        foto(j,'07_base_mudas',6,5,7,ui=False)
        # --- semente em arbusto ---
        b=0
        while b<60 and not j.e("G.player.inv.slots.some(s=>s?.id.startsWith('semente_'))"):
            ok=j.roda(JS+"cuida();mao(null);window.ja??=new Set();const L=w.nodes.filter(n=>n.type==='bush'&&n.amt>=1&&!window.ja.has(n.id)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));for(const n of L.slice(0,9))if(mira(n,t=>t?.n===n)){window.alvo=n;return true}else window.ja.add(n.id);return false")
            if not ok: j.passa(1); b+=1; continue
            while j.e('window.alvo.amt')>=1 and not j.e("G.player.inv.slots.some(s=>s?.id.startsWith('semente_'))"): E(j,.05,.9); b+=1
            j.roda('window.ja.add(window.alvo.id)')
        s=j.e("G.player.inv.slots.find(s=>s?.id.startsWith('semente_'))?.id"); certo(s,f'semente em {b} coletas de arbusto',s); s=s or 'semente_milho'
        foto(j,'08_arbusto')
        # --- roca ao lado da base ---
        ok=False
        for ang in (.8,2.4,3.9,5.5,.3,2,3.4,5):
            j.roda(JS+f"const f=G.build.bs.pcs[0],a={ang};mao('{s}');vai(f.x+Math.sin(a)*4,f.z+Math.cos(a)*4);p.face=a;G.cam.yaw=a+Math.PI"); j.passa(.2)
            if j.e("G.target?.kind==='lv_planta'&&!G.target.porque"): foto(j,'09_mira_semente'); E(j,.04); ok=j.e('G.lv.c.size')==1; break
        certo(ok,'semente na mão + E planta',j.e('[G.target?.kind,G.target?.porque]'))
        # --- minerio ---
        onde=j.e('[G.player.x,G.player.z]'); mi=None
        j.roda("G.player.inv.add('picareta',1);G.player.inv.add('picareta_ferro',1)"); j.roda(JS+"vai(-20,-300)"); j.passa(4)
        mi=j.roda(JS+"mao('picareta_ferro');cuida();for(const n of w.nodes.filter(n=>(n.type==='rock'||n.type.startsWith('min_'))&&n.amt>=1&&!n.cav).sort((a,b)=>(a.type==='rock')-(b.type==='rock')||Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,20))if(mira(n,t=>t?.n===n)){window.alvo=n;return [n.id,n.x,n.z,n.type,n.max]}return null")
        foto(j,'10_minerio'); k=0
        while j.e('window.alvo.amt')>=1 and k<14: E(j,.05,.9); k+=1
        certo(mi and j.e('window.alvo.amt')<1,f'minério quebrado com E ({mi and mi[3]}, {k} batidas)'); t0=j.e('G.day+G.t')
        # --- passa o tempo de verdade: 24 min, longe do minerio, perto da roca ---
        j.roda(JS+f"vai({onde[0]},{onde[1]});mao(null)"); j.passa(5); dias=j.e('LV_CULT[[...G.lv.c.values()][0].id].dias')
        def espera(seg):
            for _ in range(int(seg/20)): j.roda('const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100;if(G.dead)G.respawn()'); j.passa(20)
        espera(720); j.roda(JS+f"vai({onde[0]},{onde[1]});G.cam.yaw=p.face+Math.PI"); j.passa(.5); foto(j,'11_meio_dia',4,4,5); espera(740-20)
        certo((j.e('G.day+G.t')-t0)*1440>=1440,'24 minutos passaram no relógio',(j.e('G.day+G.t')-t0)*1440)
        j.roda(JS+f"cuida();vai({mi[1]}+4,{mi[2]})"); j.passa(4); r=j.roda(f"const n=G.world.nodes.find(n=>n.id==={mi[0]});return n&&[n.amt,n.x,n.z]"); certo(r==[mi[4],mi[1],mi[2]],'minério voltou inteiro no mesmo lugar em 24 min',r)
        r=j.e('[...AR.plant].map(n=>[n.amt,n.arT===undefined])'); certo(all(x[0]>=6 and x[1] for x in r),'mudas viraram árvores em 24 min',r)
        r=j.roda(f"return G.world.nodes.concat(G.world.deco).filter(n=>n.type==='tree'&&n.r<1&&n.amt>=1&&!n.pl&&Math.hypot(n.x-({c[0]}),n.z-({c[1]}))<6).length"); certo(r==0,'nenhuma árvore cortada voltou no quadrado',r)
        if dias>1: espera((dias-1)*1440+20)
        j.roda(JS+f"cuida();vai({onde[0]},{onde[1]});if(G.t>.4)G.day++;G.t=.4"); j.passa(4); j.roda(JS+"mao(null);const c=[...G.lv.c.values()][0];mira({x:c.x,z:c.z,r:.3},t=>t?.kind==='lv_pe',.6)"); j.passa(.7)
        foto(j,'12_madura'); foto(j,'13_base_depois',9,7,9,ui=False); cult=j.e('[...G.lv.c.values()][0]?.id'); certo('Colher' in j.e('G.promptFor(G.target)'),'pé maduro oferece colher',j.e('[G.target?.kind,G.promptFor(G.target)]'))
        E(j); certo(cult and tem(j,cult)>=1 and tem(j,'semente_'+cult)>=1 and j.e('G.lv.c.size')==0,f'colheu {cult} e semente')
        j.passa(1.5); certo(j.e("['muda','roca'].every(i=>AJ.est.ok.has(i))"),'guia marcou a muda e a roça')
    # --- fogueira e assar ---
        j.roda("G.player.inv.add('pedra',4);G.player.inv.add('madeira',5);G.startGhost('fogueira')")
        for k in range(24):
            j.roda(f"G.cam.yaw={k}*TAU/24"); j.passa(1/30)
            if j.e('G.ghost&&!G.ghost.why'): E(j,.04); break
        j.roda(JS+f"const b=w.pbs.at(-1);if(b)mira({{x:b.x,z:b.z,r:1.2}},t=>t?.kind==='pb')")
        for _ in range(5):
            if not j.e('G.world.pbs.at(-1)?.working'): break
            E(j,.05,1)
        assado=j.e(f'ITEMS.{cult}.cook'); j.roda(JS+f"mao('{cult}')"); j.passa(.3); d=j.e('G.promptFor(G.target)'); E(j,.05,1.2); certo('Assar' in d and tem(j,assado)==1,f'assou na fogueira: {assado}',d); foto(j,'14_fogueira')
        certo(not j.erros,'percurso sem erros',j.erros[:3]); sv=j.e('JSON.parse(JSON.stringify(G.serialize()))'); antes=j.e('[AR.cort.size,AR.plant.size,G.build.bs.pcs.length,G.world.pbs.length]')
    with abre('ilha',NIVEL,save=sv,tela=(1100,650)) as j:
        j.passa(3); certo(j.e('[AR.cort.size,AR.plant.size,G.build.bs.pcs.length,G.world.pbs.length]')==antes and not j.erros,'salvar e abrir: tudo no lugar',(antes,j.e('[AR.cort.size,AR.plant.size,G.build.bs.pcs.length,G.world.pbs.length]'),j.erros[:3]))
        if FOTO:
            for k,(i,nm) in enumerate((('muda_tropical','muda'),('semente_abobora','semente'))):
                j.roda(JS+f"inv.slots.fill(null);inv.add('{i}',1);G.selectHot(0);p.syncHeld()"); j.passa(.4); j.roda("const p=G.player,c=G.gfx.camera,a=p.face-.5;c.position.set(p.x+Math.sin(a)*2.2,p.y+1.6,p.z+Math.cos(a)*2.2);c.lookAt(p.x,p.y+1,p.z);c.updateMatrixWorld()"); j.foto(f'{FOTO}/15_mao_{nm}.png',ui=False)
def publicada():
    for m in ('ilha','vale'):
        d=json.loads((R/f'testes/saves/publicada_{m}.json').read_text()); v=d['s']
        with abre(m,NIVEL,save=v) as j:
            r=j.roda(f"const L=G.world.nodes,f=i=>L.find(n=>n.id===i);return [{d['ids']}.map(i=>f(i)?.amt),f({d['r']})?.amt,f({d['r']})?.regenT,G.build.bs.pcs.length,G.ms.lista.length,G.mec.pets.length,['madeira','milho','folhas'].map(i=>G.player.inv.count(i)),G.day,G.player.x]")
            x=[sum(s[1] for s in v['player']['inv'] if s and s[0]==i) for i in ('madeira','milho','folhas')]
            certo(r[0][0]==0 and all(a==6 for a in r[0][1:]) and r[1]==0 and 0<r[2]<=1440,f'{m} publicada: árvores cortadas voltam, menos dentro da casa; minério segue quebrado',r)
            certo(r[3:6]==[2,1,1] and r[6]==x and r[7]==v['day'] and abs(r[8]-v['player']['x'])<1,f'{m} publicada: casa, mesa, bicho, itens e lugar',(r,x))
            j.passa(3); w=j.e('JSON.parse(JSON.stringify(G.serialize()))'); certo(not j.erros,f'{m} publicada: joga e salva sem erros',j.erros[:3])
            if FOTO: foto(j,f'16_publicada_{m}')
        with abre(m,NIVEL,save=w) as j: j.passa(1); certo(j.e('[G.build.bs.pcs.length,G.ms.lista.length,G.mec.pets.length]')==[2,1,1] and not j.erros,f'{m} publicada: abre de novo',j.erros[:3])
so=[x[5:] for x in sys.argv if x.startswith('--so=')]
for f in (novo,publicada):
    if not so or f.__name__ in so: print(f.__name__); f()
fim('percurso')
