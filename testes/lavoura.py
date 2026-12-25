"""Plantação do jogador: plantar, crescer, colher, replantar, salvar, dormir, lugares proibidos, comida, celular, três mapas e o peso de 300 canteiros.
--fotos grava em /tmp/lavoura/."""
import os
from comum import *
FOTO='--fotos' in sys.argv; os.makedirs('/tmp/lavoura',exist_ok=True)
CULT=['cenoura','batata','mandioca','milho','abobora']
def clareira(j,lado=5):
    "leva o jogador ao meio de um quadrado livre de lado 2*lado+1"
    j.roda('''const w=G.world,hf=w.hf,p=G.player,S=G.world.villages.find(v=>v.state==="habitada").site,L='''+str(lado)+''';let b=null;
      for(let r=S.r+16;r<S.r+140&&!b;r+=4)for(let a=0;a<40&&!b;a++){const x=Math.floor(S.x+Math.cos(a*.157)*r)+.5,z=Math.floor(S.z+Math.sin(a*.157)*r)+.5;if(!hf.inside(x,z,30)||hf.slope(x,z)>.25)continue;
        p.x=x;p.z=z;p.y=hf.H(x,z);if(hf.ilha){G.ilhaNada=0;IL.mundo?.segue(x,z,true)}let ok=true;for(let i=-L;i<=L&&ok;i++)for(let k=-L;k<=L&&ok;k++)ok=!["terreno alagado","algo está no caminho","tem árvore, toco ou muda aqui","dentro das terras de uma vila","no meio da trilha","tem construção aqui","terreno muito inclinado"].includes(G.lv.motivo(Math.floor(x)+i,Math.floor(z)+k));if(ok)b=[x,z]}
      if(!b)throw Error("sem clareira");const s=p.stats;s.hp=s.maxHp;s.fome=60;s.sede=60;p.vy=0;p.face=0;G.cam.yaw=Math.PI;G.t=.45;for(const a of w.animals)if(!a.pet&&Math.hypot(a.x-p.x,a.z-p.z)<40)a.x+=90;''')
    j.passa(1)
def mao(j,item,q=1): j.roda(f'const p=G.player,v=p.inv;v.slots[0]={{id:"{item}",qty:{q}}};G.selectHot(0)'); j.passa(.1)
tecla=lambda j:(j.roda('G.act()'),j.passa(.9))
alvo=lambda j:j.e('[G.target?.kind??null,G.target?.porque??null,G.target?G.promptFor(G.target):""]')
conta=lambda j,i:j.e(f'G.player.inv.count("{i}")')
vira=lambda j,a:(j.roda(f'G.player.face={a}'),j.passa(.1))
def camera(j,dx,dy,dz,ox=0,oz=0,nome=''):
    j.roda(f'const p=G.player,c=G.gfx.camera;c.position.set(p.x+{ox}+{dx},p.y+{dy},p.z+{oz}+{dz});c.lookAt(p.x+{ox},p.y+.3,p.z+{oz});c.updateMatrixWorld()'); j.foto(f'/tmp/lavoura/{nome}.png')
def ciclo(j,mapa):
    clareira(j)
    for n,c in enumerate(CULT):
        j.roda('G.player.face=0;G.lv.c.clear();G.lv.sujo=true;G.player.inv.slots.fill(null)'); mao(j,'semente_'+c,1); a=alvo(j)
        if n==0 and FOTO: j.foto(f'/tmp/lavoura/mira_{mapa}.png')
        tecla(j); r=j.e('[...G.lv.c.values()].map(c=>[c.id,c.est])'); certo(a[0]=='lv_planta' and a[1]=='' and r==[[c,0]] and conta(j,'semente_'+c)==0,f'{mapa}: planta {c}',(a,r))
        E=[]
        for f in (.3,.65,.95,1.01):
            j.roda(f'const c=[...G.lv.c.values()][0];c.t=G.lv.agora-LV_CULT[c.id].dias*{f}'); j.passa(.6); E.append(j.e('[...G.lv.c.values()][0].est'))
            if f==.65: d=alvo(j); certo(d[0]=='lv_pe' and 'falta' in d[2],f'{mapa}: {c} mostra quanto falta',d)
        certo(E==[1,2,2,3],f'{mapa}: {c} passa pelos 4 estágios',E); d=alvo(j); certo('Colher' in d[2],f'{mapa}: {c} madura oferece colher',d)
        tecla(j); k,s=conta(j,c),conta(j,'semente_'+c); certo(k>=1 and s>=1 and j.e('G.lv.c.size')==0,f'{mapa}: colhe {c} e volta semente',(k,s))
        i=j.e(f'G.player.inv.slots.findIndex(s=>s?.id==="semente_{c}")'); j.roda(f'G.player.inv.swap(0,{i});G.selectHot(0)'); j.passa(.2); tecla(j); certo(j.e('G.lv.c.size')==1,f'{mapa}: replanta {c} com o que veio')
def proibido(j,mapa):
    clareira(j); j.roda('G.lv.c.clear()'); mao(j,'semente_milho',9); n=conta(j,'semente_milho')
    def tenta(nome,espera,vale=('lv_planta',)):
        a=alvo(j); tecla(j); certo(a[0] in vale and espera in a[2] and conta(j,'semente_milho')==n and j.e('G.lv.c.size')==0,f'{mapa}: {nome} avisa e não gasta semente',a)
    j.roda('const v=G.world.villages[0].site,p=G.player;for(let a=0;a<60;a++){const x=v.x+Math.cos(a*.105)*(v.r+1.5),z=v.z+Math.sin(a*.105)*(v.r+1.5);p.x=x;p.z=z;p.y=G.world.hf.H(x,z);G.world.npcs.forEach(n=>{if(Math.hypot(n.x-x,n.z-z)<6)n.x+=9});G.target=G.findTarget();if(G.target?.kind==="lv_planta")break}'); j.passa(.1); tenta('terra da vila','vila')
    j.roda('''const w=G.world,hf=w.hf,p=G.player,S=w.villages[0].site;for(let r=S.r+8;r<400;r+=2)for(let a=0;a<48;a++){const x=S.x+Math.cos(a*.131)*r,z=S.z+Math.sin(a*.131)*r;if(!hf.inside(x,z,30))continue;const h=hf.H(x,z)-w.cfg.water;if(h>.05&&h<.4&&hf.H(x,z+1.4)<w.cfg.water-.1){p.x=x;p.z=z;p.y=hf.H(x,z);p.face=0;return}}'''); j.passa(.1); tenta('beira da água','não dá para plantar',('lv_planta','water'))
    clareira(j); j.roda('const p=G.player;G.build.bs.add("fund","madeira",p.x,p.y+.2,p.z+3.2,0);G.build.bs.recompute();'); j.passa(.1); j.roda('G.player.z+=.8'); j.passa(.1); tenta('construção','construção')
def principal():
    with abre('ilha','medio') as j:
        ciclo(j,'ilha'); proibido(j,'ilha'); clareira(j)
        # segurar E planta em fila; arrancar com dois toques
        j.roda('G.lv.c.clear()'); mao(j,'semente_batata',5); j.roda('G.input.keys.add("KeyE")'); j.passa(3); j.roda('G.input.keys.delete("KeyE")'); a=j.e('G.lv.c.size'); certo(a==3 and conta(j,'semente_batata')==2,'segurar E planta os quadrados ao alcance e para',a)
        j.roda('G.player.inv.slots[0]=null;G.selectHot(0)'); j.passa(.5); tecla(j); b=j.e('G.lv.c.size'); tecla(j); certo(b==a and j.e('G.lv.c.size')==a-1,'um toque avisa, dois arrancam e devolvem a semente',(b,j.e('G.lv.c.size')))
        # construção por cima
        j.roda('G.lv.c.clear();const p=G.player;G.lv.poe("milho",Math.floor(p.x),Math.floor(p.z)+3,G.lv.agora);G.lv.poe("milho",Math.floor(p.x)+5,Math.floor(p.z),G.lv.agora)'); j.passa(.7); q=conta(j,'semente_milho'); j.roda('const p=G.player;G.build.bs.add("fund","madeira",p.x,p.y+.2,p.z+3,0);G.build.bs.recompute()'); j.passa(.7); certo(j.e('G.lv.c.size')==1 and conta(j,'semente_milho')==q+1,'construção tira só o canteiro de baixo e devolve a semente',(j.e('G.lv.c.size'),q))
        # muda e canteiro não se misturam
        r=j.roda('const n=G.world.nodes.find(n=>n.type==="tree"&&n.amt>=1),L=[...G.lv.c.values()][0];return [arOcupa(n.x,n.z,.4),lvOcupa(L.x,L.z,.7),lvOcupa(L.x+4,L.z,.7)]'); certo(r==[True,True,False],'árvore e canteiro se respeitam',r)
        # dormir faz crescer
        j.roda('G.lv.c.clear();G.t=.9;const p=G.player;G.lv.poe("cenoura",Math.floor(p.x),Math.floor(p.z)+1,G.lv.agora)'); a=j.e('[...G.lv.c.values()][0].est'); j.roda('G.sleep()'); j.passa(.7); b=j.e('[[...G.lv.c.values()][0].est,G.lv.parte([...G.lv.c.values()][0])]'); certo(a==0 and b[0]==2 and abs(b[1]-.7)<.02,'dormir das 21h36 às 6h: cenoura cresce 70%',(a,b))
        # cresce só com o relógio andando, e longe
        j.roda('G.lv.c.clear();const p=G.player;G.lv.poe("cenoura",Math.floor(p.x),Math.floor(p.z)+1,G.lv.agora);p.x+=300'); f=j.e('G.lv.parte([...G.lv.c.values()][0])'); j.passa(6); g=j.e('G.lv.parte([...G.lv.c.values()][0])-0'); esp=6/j.e('DAY_LEN')/.5; certo(abs(g-f-esp)<esp*.1,'cresce longe do jogador no ritmo do relógio',(g-f,esp))
        # comida
        clareira(j); j.roda('G.player.stats.fome=40;G.player.stats.hp=80;G.player.inv.slots.fill(null)'); mao(j,'mandioca',2); j.roda('G.eat()'); certo(conta(j,'mandioca')==2,'tecla de comer não come mandioca crua'); j.roda('G.useSlot(0)'); v=j.e('G.player.stats.hp'); certo(v<71.5,'mandioca crua tira vida',v)
        for c,cr,ass in (('cenoura',12,20),('batata',4,26),('mandioca',6,38),('milho',10,24),('abobora',14,45)):
            t=j.e(f'ITEMS.{c}.cook'); mao(j,c,1); j.roda('G.player.action=0;G.player.inv.slots[1]={id:"carne_crua",qty:1};G.cook()'); certo(t and conta(j,t)==1 and conta(j,'carne_crua')==1 and j.e(f'[ITEMS.{c}.food,ITEMS.{t}.food]')==[cr,ass],f'assa {c} que está na mão'); j.roda(f'G.player.stats.fome=40;G.eat()'); f=j.e('G.player.stats.fome'); certo(abs(f-40-ass)<.5,f'{t}: +{ass} de fome',f); j.roda('G.player.inv.slots.fill(null)')
        # sementes: arbusto e vila
        s=j.roda('''const p=G.player;let n=0;for(let i=0;i<300;i++){p.inv.slots.fill(null);p.action=0;G.target={kind:"node",n:{type:"bush",amt:5,max:5,x:p.x,y:p.y,z:p.z+1,r:.5}};G.act();if(p.inv.slots.some(s=>s?.id.startsWith("semente_")))n++}p.inv.slots.fill(null);p.action=0;G.world.changed.clear();return n/300'''); certo(.13<s<.31,'arbusto dá semente em cerca de 22% das coletas',s)
        s=j.roda('const v=G.world.villages.find(v=>v.state==="habitada"),p=G.player;p.wallet.conchas=500;const r=LV_IDS.map(id=>v.buy(p.inv,p.wallet,"semente_"+id));return [r,LV_IDS.map(id=>p.inv.count("semente_"+id)),500-p.wallet.conchas]'); certo(s[0]==['']*5 and s[1]==[1]*5,'vila vende as cinco sementes',s)
        if FOTO:
            j.roda('G.dialog.start(G.world.npcs.find(n=>n.role==="comerciante"));G.dialog.mode="trade";G.dialog.render()'); j.foto('/tmp/lavoura/vila.png'); j.roda('document.querySelector(".dialog .dbody").scrollTop=1e5'); j.foto('/tmp/lavoura/vila2.png'); j.roda('G.dialog.close()')
        # salvar e abrir
        j.roda('G.lv.c.clear();const p=G.player,X=Math.floor(p.x),Z=Math.floor(p.z);LV_IDS.forEach((id,i)=>G.lv.poe(id,X-2+i,Z+2,G.lv.agora-LV_CULT[id].dias*.7))'); j.passa(.6); save=j.e('JSON.parse(JSON.stringify(G.serialize()))'); antes=j.e('[...G.lv.c.values()].map(c=>[c.id,c.ix,c.iz,c.est])')
        certo(not j.erros,'ilha: zero erros',j.erros[:3])
    with abre('ilha','medio',save=save) as j:
        j.passa(1); certo(j.e('[...G.lv.c.values()].map(c=>[c.id,c.ix,c.iz,c.est])')==antes and len(antes)==5,'salvar e abrir mantém a roça',j.e('[...G.lv.c.values()].map(c=>[c.id,c.ix,c.iz,c.est])'))
        velho=dict(save); velho['ramos']={k:v for k,v in save['ramos'].items() if k!='lavoura'}
        certo(not j.erros,'abrir: zero erros',j.erros[:3])
    with abre('ilha','baixo',save=velho) as j: j.passa(1); certo(j.e('G.lv.c.size')==0 and not j.erros,'save sem lavoura abre',j.erros[:3])
def antigos():
    for m in ('vale','serra'):
        with abre(m,'baixo') as j: ciclo(j,m); proibido(j,m); certo(not j.erros,f'{m}: zero erros',j.erros[:3])
def celular():
    with abre('ilha','baixo',tela=(812,375),celular=True) as j:
        clareira(j); mao(j,'semente_abobora',3); j.passa(.3)
        def toca(seg): j.p.evaluate("document.querySelector('#touch-ui [data-act=interact]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5,pointerType:'touch'}))"); j.passa(seg); j.roda("dispatchEvent(new PointerEvent('pointerup',{pointerId:5}))"); j.passa(.8)
        toca(.1); certo(j.e('G.lv.c.size')==1,'celular: o botão de interagir planta'); j.roda('G.player.inv.slots[0]=null;G.selectHot(0);for(const c of G.lv.c.values())c.t-=9'); j.passa(.7)
        if FOTO: j.foto('/tmp/lavoura/celular.png')
        toca(.1); certo(conta(j,'abobora')>=1,'celular: o mesmo botão colhe'); certo(not j.erros,'celular: zero erros',j.erros[:3])
def peso():
    for nivel in ('medio','baixo'):
        with abre('ilha',nivel) as j:
            clareira(j,3); j.roda('G.cam.yaw=Math.PI'); j.passa(2)
            def mede():
                ms=min(j.passa(1.5) for _ in range(4)); return {'ms':round(ms,2),**j.custo()}
            a=mede(); j.roda('const p=G.player,X=Math.floor(p.x)-10,Z=Math.floor(p.z)+1;for(let i=0;i<300;i++){const id=LV_IDS[i%5];G.lv.poe(id,X+i%20,Z+(i/20|0),G.lv.agora-LV_CULT[id].dias*[.05,.4,.7,1.1][(i/5|0)%4])}for(const c of G.lv.c.values())G.lv.capina(c)'); j.passa(.6); b=mede()
            # mesmo quadro com e sem a roça
            v=lambda s:(j.roda(f'G.lv.grupo.visible={s};G.gfx.renderer.shadowMap.needsUpdate=true'),j.custo())[1]
            a.update(v('false')); b.update(v('true')); d=j.roda('const t=performance.now();for(let i=0;i<20;i++)G.lv.desenha();return (performance.now()-t)/20')
            print(f'  300 canteiros, {nivel}: {a} -> {b}; redesenhar {d:.2f} ms'); certo(b['ms']<=a['ms']*1.25+.3 and b['chamadas']-a['chamadas']<=32 and d<6,f'{nivel}: 300 canteiros não pesam',(a,b,d)); certo(j.e('G.lv.c.size')==300 and not j.erros,f'{nivel}: 300 canteiros sem erro',j.erros[:3])
            if FOTO: camera(j,0,7,-9,0,6,f'peso_{nivel}')
def fotos():
    with abre('ilha','alto') as j:
        clareira(j); j.roda('const p=G.player,X=Math.floor(p.x),Z=Math.floor(p.z);LV_IDS.forEach((id,i)=>{for(let e=0;e<4;e++){G.lv.poe(id,X-2+i,Z+1+e,G.lv.agora-LV_CULT[id].dias*[.05,.4,.7,1.1][e])}})'); j.passa(.7); camera(j,0,3.4,-2.2,0,2.4,'estagios'); camera(j,-3.6,1.7,1.5,0,2.6,'estagios_lado')
SO=[x[5:] for x in sys.argv if x.startswith('--so=')]
for f in (principal,antigos,celular,peso)+((fotos,) if FOTO else ()):
    if not SO or f.__name__ in SO: f()
fim('lavoura')
