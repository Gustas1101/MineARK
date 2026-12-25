"""O caminho inteiro do jogador: constroi as mesas na ordem, fabrica tudo, adormece e doma, monta, minera e confere o guia."""
from comum import *
IL=mapas(); MAPA='ilha' if 'ilha' in IL else IL[0]
# mesas, armas e doma correm no mapa antigo (tem de tudo la); minerio, na ilha
with abre('vale','baixo') as j:
    tem=lambda x:j.e(f'typeof {x}!=="undefined"')
    MS,DM,ILH=tem('MS_MESAS'),tem('DM_ESP'),tem('IL')
    # clareira plana e seca, longe de vila e de bicho
    achou=j.roda("""const w=G.world,hf=w.hf,p=G.player,H=hf.cfg.half,ag=w.cfg.water;let b=null;
      for(let i=0;i<6000&&!b;i++){const x=(Math.random()-.5)*H*1.4,z=(Math.random()-.5)*H*1.4,h=hf.H(x,z);if(h<ag+1.2||w.sites.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+25)||w.spatial.blocked(x,z,4))continue;
        let ok=true;for(let a=0;a<16&&ok;a++)for(const r of [3,6,9])if(Math.abs(hf.H(x+Math.cos(a*.39)*r,z+Math.sin(a*.39)*r)-h)>.5){ok=false;break}if(ok)b=[x,z]}
      if(!b)return false;p.x=b[0];p.z=b[1];p.y=hf.H(p.x,p.z);G.cam.yaw=0;for(const a of w.animals)if(Math.hypot(a.x-p.x,a.z-p.z)<60){a.x+=150;a.homeX+=150}return true""")
    certo(achou,'achei uma clareira')
    j.roda("G.__cuida=()=>{const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100};G.__limpa=()=>{G.player.inv.slots.fill(null);G.player.syncHeld()};")
    # --- mesas ---
    if not MS: pula('mesas','ramo mesas nao esta nesta montagem')
    else:
        j.roda("G.__limpa()"); certo(j.e("!!G.ms.falta('forja')"),'forja pede a mesa anterior')
        for id in j.e("MS_ORDEM.filter(i=>i!=='bau')")+['bau']:
            j.roda(f"G.__cuida();G.__limpa();for(const [k,v] of Object.entries(MS_MESAS['{id}'].c))G.player.inv.add(k,v)")
            r=j.roda(f"""const p=G.player,x0=p.x,z0=p.z;let por='';
              for(let i=0;i<60;i++){{G.ms.comeca('{id}');G.cam.yaw=i*.7;p.x=x0+Math.cos(i)*(i%5)*1.8;p.z=z0+Math.sin(i)*(i%5)*1.8;p.y=G.world.hf.H(p.x,p.z);G.step(1/30);G.input.endFrame();
                por=G.ghost?.why??'sem fantasma';if(!por){{G.input.pressed.add('KeyE');G.step(1/30);G.input.endFrame();if(G.ms.tem('{id}'))break;por='E nao colocou'}}}}
              G.cancelGhost();p.x=x0;p.z=z0;p.y=G.world.hf.H(x0,z0);return [G.ms.tem('{id}'),por]""")
            certo(r[0],f'constroi {id}',r[1])
            if not r[0]: j.roda(f"const p=G.player;G.ms.poe('{id}',p.x+3,G.world.hf.H(p.x+3,p.z),p.z,0)")
        m=j.e("RECIPES.map(r=>r.out).filter(o=>Object.values(MS_REC).flat().some(R=>R.out===o))"); certo(not m,'item de mesa nao sai tambem na mao',m)
        # receitas: tudo o que cada mesa promete sai de verdade
        for id in j.e("MS_ORDEM.filter(i=>i!=='bau')"):
            ruim=j.roda(f"""const m=G.ms.lista.find(m=>m.id==='{id}'),ruim=[];if(!m)return ['mesa sumiu'];
              MS_REC['{id}'].forEach((R,i)=>{{G.__limpa();const falta=Object.keys(R.c).filter(k=>!ITEMS[k]);if(falta.length||!ITEMS[R.out]){{ruim.push(R.out+': item inexistente '+falta);return}}
                for(const [k,v] of Object.entries(R.c))G.player.inv.add(k,v);m.comb=null;m.queima=m.D.fogo?9e3:0;if(!G.ms.pede(m,msChave('{id}',i),1)){{ruim.push(R.out+': nao aceitou');return}}
                for(let t=0;t<R.t+1;t+=.1)G.ms.tick(.1);const n=m.pronto[R.out]??0;if(n!==R.q)ruim.push(R.out+': saiu '+n);G.ms.pega(m);if(G.player.inv.count(R.out)<R.q)ruim.push(R.out+': nao pegou')}});m.queima=0;return ruim""")
            certo(not ruim,f'receitas de {id}',ruim)
        r=j.roda("""const m=G.ms.lista.find(m=>m.id==='forno_argila');G.__limpa();G.player.inv.add('barro',1);m.comb=null;m.queima=0;G.ms.pede(m,'tijolo',1);for(let i=0;i<60;i++)G.ms.tick(.1);const sem=m.pronto.tijolo??0;G.player.inv.add('madeira',2);G.ms.fogo(m,'madeira');for(let i=0;i<60;i++)G.ms.tick(.1);const com=m.pronto.tijolo??0;G.ms.pega(m);return [sem,com]""")
        certo(r==[0,1],'forno so trabalha com fogo',r)
        r=j.roda("""const b=G.ms.lista.find(m=>m.id==='bau'),m=G.ms.lista.find(m=>m.id==='bancada');G.__limpa();b.inv.add('madeira',12);b.inv.add('corda',2);b.x=m.x+2;b.z=m.z;const ok=G.ms.pede(m,'bau',1);for(let i=0;i<70;i++)G.ms.tick(.1);G.ms.pega(m);return [ok,b.inv.count('madeira')]""")
        certo(r==[True,0],'mesa usa o que esta no bau perto',r)
        r=j.roda("""const m=G.ms.lista.find(m=>m.id==='bancada'),p=G.player,x0=p.x,z0=p.z;p.x=m.x+Math.sin(m.rot)*1.3;p.z=m.z+Math.cos(m.rot)*1.3;p.y=G.world.hf.H(p.x,p.z);p.face=m.rot+Math.PI;p.action=0;G.step(1/30);G.input.endFrame();G.target={kind:'piece',pc:m.pc};G.act();const a=!!RAMOS.janela;G.input.pressed.add('Escape');G.step(1/30);G.input.endFrame();const f=!RAMOS.janela&&!G.paused;p.x=x0;p.z=z0;return [a,f]""")
        certo(r==[True,True],'E abre a mesa e Esc fecha',r); j.roda("RAMOS.fecha();if(G.paused){G.paused=false;menus.hide()}")
        r=j.roda("""const dano=()=>{G.__cuida();const s=G.player.stats,h=s.hp;G.hurt(20,'Teste',null);return h-s.hp};const nu=dano();G.__limpa();G.player.inv.add('armadura_aco',1);G.useSlot(G.player.inv.slots.findIndex(s=>s?.id==='armadura_aco'));const ves=dano();return [nu,ves]""")
        certo(abs(r[1]-r[0]*.45)<1.5,'armadura de aco protege 55%',r)
    # --- armas ---
    if MS:
        for arma,mun,bicho in (('espingarda','cartucho',1),('rifle','cartucho',1),('besta','flecha',1),('arco','flecha',1)):
            r=j.roda(f"""const p=G.player,a=G.world.animals.find(a=>a.sp.id==='bufalo'&&!a.pet&&a.hp>0&&!a.tm?.ko)??G.world.animals.find(a=>a.sp.size>1.2&&a.sp.habitat!=='agua'&&!a.pet&&a.hp>0);if(!a)return null;G.__cuida();G.__limpa();
              p.inv.slots[0]={{id:'{arma}',qty:1}};p.inv.add('{mun}',10);p.municao={{}};G.selectHot(0);G.combat.cd=0;const h=a.hp;
              const f=G.cam.forward();for(let k=0;k<6&&a.hp===h;k++){{a.x=p.x+f.x*5;a.z=p.z+f.z*5;a.y=G.world.hf.H(a.x,a.z);a.kbx=a.kbz=0;const alvo=new Vector3(a.x,a.y+a.sp.size*.35,a.z),cam=G.gfx.camera;const ad=G.combat.aimDir;G.combat.aimDir=()=>{{const s=new Vector3(p.x+f.x*.5,p.y+1.4,p.z+f.z*.5);return {{start:s,dir:alvo.clone().sub(s).normalize()}}}};G.combat.cd=0;G.combat.shoot('{mun}',1);delete G.combat.aimDir;for(let i=0;i<20&&a.hp===h;i++)G.combat.updateProj(1/30);}}
              return [h-a.hp,p.inv.count('{mun}'),a.sp.id]""")
            certo(r and r[0]>0 and r[1]<10,f'{arma} acerta e gasta municao',r)
    # --- doma ---
    if not DM: pula('doma','ramo doma nao esta nesta montagem')
    else:
        for esp,com in (('capivara','capim'),('onca','carne_crua'),('jacare','peixe')):
            n0=j.e('AJ.est?.d??0') if tem('AJ') else 0
            r=j.roda(f"""const p=G.player,w=G.world,a=w.animals.find(a=>a.sp.id==='{esp}'&&a.hp>0&&!a.pet&&!a.dmLider);if(!a)return 'nao ha {esp} no mapa';G.__a=a;G.__cuida();G.__limpa();
              for(const b of w.animals)if(b!==a&&!b.pet&&Math.hypot(b.x-p.x,b.z-p.z)<40){{b.x+=150}}
              a.x=p.x+3;a.z=p.z;a.y=w.hf.H(a.x,a.z);a.hp=a.sp.hp;const h=a.hp;const S=DM_SONO[a.sp.id];let n=0;while(!a.tm?.ko&&n<40){{RAMOS.emit('sono',a,20,'dardo_sono',G);n++}}
              return [!!a.tm?.ko,n,h===a.hp,S]""")
            if not certo(isinstance(r,list) and r[0] and r[2],f'{esp}: dorme com dardo sem perder vida',r): continue
            r=j.roda(f"""const a=G.__a,p=G.player;p.inv.add('{com}',20);let t=0;for(;t<400&&!a.pet&&a.tm?.ko;t+=1/15){{G.__cuida();if(Math.floor(t*15)%60===0){{G.mec.sys;p.x=a.x-1.5-a.sp.size*.4;p.z=a.z;p.face=Math.PI/2;p.action=0;G.act.call(Object.assign(G,{{target:{{kind:'animal',a}}}}));if(a.tm&&a.tm.torpor<40)RAMOS.emit('sono',a,20,'dardo_sono',G)}}G.step(1/15);G.input.endFrame()}}return [!!a.pet,Math.round(t),a.tm?.prog??null,p.inv.count('{com}')]""")
            certo(r[0],f'{esp}: come e fica domado',r)
            if tem('AJ'): certo(j.e('AJ.est.d')==n0+1,f'{esp}: evento domou',(n0,j.e('AJ.est.d')))
        r=j.roda("""const a=G.world.animals.find(a=>a.sp.id==='bufalo'&&a.hp>0)??G.world.animals.find(a=>G.mec.T(a)?.ride);if(!a)return 'sem montaria';const p=G.player;if(!a.pet){a.tm=null;a.pet=G.mec.petData(a,{name:'Forte',eff:1,sela:true,orig:-1});G.mec.refreshPets()}a.hp=G.mec.petMaxHp(a);a.pet.sela=true;a.x=p.x+2;a.z=p.z;G.__a=a;G.mec.startRide(a,false);return [!!G.mec.mount,a.sp.id]""")
        if certo(isinstance(r,list) and r[0],'monta',r):
            r=j.roda("""const p=G.player,m=G.mec.mount;p.x=m.a.x;p.z=m.a.z;const v=G.world.animals.find(b=>b!==m.a&&!b.pet&&b.hp>0&&b.sp.hp>20&&b.sp.habitat!=='agua'&&b.sp.habitat!=='ceu');const h=v.hp;let ok=false;
              for(let k=0;k<8&&!ok;k++){G.__cuida();v.x=m.a.x+Math.sin(m.a.face)*2.2;v.z=m.a.z+Math.cos(m.a.face)*2.2;v.y=m.a.y;G.input.clicks=1;for(let i=0;i<40;i++){G.step(1/30);G.input.endFrame()}ok=v.hp<h}G.mec.dismount?.();return [ok,h,v.hp,v.sp.id]""")
            certo(r[0],'montado, clique e o ataque do bicho',r)
    # --- guia ---
    if tem('AJ'):
        j.roda('RAMOS.fecha();G.closeUI()'); j.passa(2.5); f=j.e('AJ_PASSOS.filter(p=>!AJ.est.ok.has(p[0])).map(p=>p[0])')
        certo(not [x for x in f if x not in('montar','muda','roca') and (MS or x not in('bancada','forno')) and (ILH or x!='cobre')],'guia marcou os passos sozinho',f)
    certo(not j.erros,'zero erros no console',j.erros[:4])
if not ILH: pula('minerio','ramo ilha nao esta nesta montagem')
else:
  with abre(MAPA,'baixo') as j:
    j.roda("G.__cuida=()=>{const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100};G.__limpa=()=>{G.player.inv.slots.fill(null);G.player.syncHeld()};")
    T=['picareta','picareta_bronze','picareta_ferro','picareta_aco']; ORE={'minerio_cobre':0,'minerio_estanho':0,'minerio_ferro':1,'enxofre':1,'salitre':1,'minerio_ouro':2,'obsidiana':2,'minerio_titanio':3}
    # a ilha cria as rochas so perto do jogador: passeia ate achar cada uma
    ache=j.roda(f"""const falta=new Set({json.dumps(list(ORE))}),p=G.player,hf=G.world.hf,H=hf.cfg.half,ach=G.__min={{}};let passos=0;
      for(let v=0;v<2&&falta.size;v++)for(let x=-H+80;x<H-60&&falta.size;x+=90)for(let z=-H+80;z<H-60&&falta.size;z+=90){{const X=x+v*45,Z=z+v*45,h=hf.H(X,Z);if(h<G.world.cfg.water+.5)continue;
        p.x=X;p.z=Z;p.y=h;G.__cuida();for(let i=0;i<3;i++)G.step(1/30);G.input.endFrame();passos++;
        for(const n of G.world.nodes){{const o=ilColeta(n,G)?.item;if(falta.has(o)&&n.amt>=1){{falta.delete(o);ach[o]=[n.x,n.z,n.type]}}}}}}
      return [[...falta],passos]""")
    certo(not ache[0],'todo minerio existe na ilha',ache)
    for o,nv in ORE.items():
        if o in ache[0]: continue
        r=j.roda(f"""const T={json.dumps(T)},p=G.player,[x,z,tipo]=G.__min['{o}'];const da=(pic)=>{{G.__limpa();let t=0;for(let k=0;k<4;k++){{G.__cuida();p.x=x+1;p.z=z;p.y=G.world.hf.H(p.x,z);G.step(1/30);const n=G.world.nodes.find(n=>n.type===tipo&&Math.hypot(n.x-x,n.z-z)<.1);if(!n)return -1;p.inv.slots[0]={{id:pic,qty:1}};G.selectHot(0);n.amt=n.max;p.action=0;G.target={{kind:'node',n}};G.act()}}return p.inv.count('{o}')}};
          return [da(T[{nv}]),{nv}>0?da(T[{nv}-1]):0]""")
        certo(r[0]>0 and r[1]==0,f'{o}: sai com {T[nv]} e nao com a anterior',r)
    certo(not j.erros,'ilha: zero erros no console',j.erros[:4])
fim('progressao')
