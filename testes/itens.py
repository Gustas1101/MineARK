"""Pontos onde um ramo depende do outro: calor e traje, caverna, sono salvo, bicho da copa, morte, queda montado, mergulho, látex."""
from comum import *
VAI="const vai=(x,z,y)=>{const p=G.player,hf=G.world.hf;hf.yRef=y??1e9;p.x=x;p.z=z;p.y=y??hf.H(x,z);p.vy=0;p.ilTopo=null;p.swimming=false};"
def cheio(j): j.roda("const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100;if(G.dead)G.respawn()")
def monta(j,id,agua=False): return j.roda(f"const p=G.player;const a=G.mec.newAnimal(SPECIES['{id}'],p.x,p.z);a.y=p.y;a.pet=G.mec.petData(a,{{name:'P',sela:true}});G.mec.refreshPets();if({str(agua).lower()}){{a.y=G.world.cfg.water-.3;p.swimming=true}}G.mec.startRide(a,false);return !!G.mec.mount")
if 'ilha' not in mapas(): pula('itens','sem ilha'); fim('itens')
with abre('ilha','baixo') as j:
    # --- dano: a armadura responde por ultimo ---
    def dano(corpo,causa,d=10):
        cheio(j); return j.roda(f"const p=G.player;p.corpo={json.dumps(corpo)};const a=p.stats.hp;G.hurt({d},{json.dumps(causa)});const r=a-p.stats.hp;p.corpo=null;p.stats.hp=p.stats.maxHp;return +r.toFixed(2)")
    certo(dano('traje_calor','Calor')==0,'traje anula o calor'); certo(dano('traje_calor','Queimando')==5 and dano('traje_calor','Lava')==5,'traje corta queimadura e lava pela metade')
    certo(dano('armadura_aco','Calor')==10 and dano('armadura_aco','Queda')==10,'aço não ajuda em calor nem queda'); certo(dano('armadura_aco','Onça-pintada')==4.5,'aço tira 55% da mordida',dano('armadura_aco','Onça-pintada'))
    # calor de verdade perto da cratera
    for corpo,quer in ((None,True),('traje_calor',False)):
        cheio(j); j.roda(VAI+f"G.player.corpo={json.dumps(corpo)};let q=null;const hf=G.world.hf;hf.yRef=1e9;for(let r=64;r<78&&!q;r++)for(let a=0;a<6.2&&!q;a+=.3){{const x=-20+Math.cos(a)*r,z=-520+Math.sin(a)*r;let l=0;for(let i=0;i<8;i++)l=Math.max(l,hf.lava(x+Math.cos(i*.8)*3,z+Math.sin(i*.8)*3));if(l<.3)q=[x,z]}}vai(q[0],q[1])")
        j.passa(.3); j.roda("const s=G.player.stats;s.hp=s.maxHp"); h=j.e('G.player.stats.hp'); j.passa(6); certo((j.e('G.player.stats.hp')<h-4)==quer,f'cratera com {corpo}: calor {"tira" if quer else "não tira"} vida',(h,j.e('G.player.stats.hp')))
    j.roda("G.player.corpo=null")
    # --- látex vira borracha ---
    j.roda("G.player.inv.slots.fill(null);G.player.inv.add('latex',2);G.player.action=0;G.cook()"); certo(j.e("G.player.inv.count('borracha')")==1,'látex vira borracha na fogueira')
    # --- caverna: mesa, baú, fundação ---
    j.roda(VAI+"vai(ILC.N.ferro.x,ILC.N.ferro.z,ILC.chao(ILC.N.ferro.x,ILC.N.ferro.z))"); j.passa(.5); certo(j.e('IL.dentro'),'dentro da caverna')
    y=j.roda("const p=G.player;G.ms.poe('bancada',p.x+2,ILC.chao(p.x+2,p.z),p.z,0);const b=G.ms.poe('bau',p.x-2,ILC.chao(p.x-2,p.z),p.z,0);b.inv.add('pedra',7);G.build.bs.add('fund','madeira',p.x,p.y+.3,p.z+5,0);return G.ms.lista.map(m=>m.y).concat(G.build.bs.pcs.map(p=>p.y))")
    j.passa(3); certo(j.e("G.ms.lista.map(m=>m.y).concat(G.build.bs.pcs.map(p=>p.y))")==y,'mesas da caverna não se mexem')
    # e uma mesa em cima do morro nao cai para dentro da caverna quando o jogador esta embaixo
    alto=j.roda("const x=ILC.N.lago.x,z=ILC.N.lago.z,y=G.world.hf.surf(x,z);return G.ms.poe('pilao',x,y,z,0).y"); j.passa(2.5); certo(j.e("G.ms.lista.at(-1).y")==alto,'mesa do morro fica no morro')
    j.roda(VAI+"vai(14,866)"); j.passa(2.5); certo(j.e("G.ms.lista.map(m=>m.y).slice(0,2).concat(G.build.bs.pcs.map(p=>p.y))")==y,'de longe também não')
    sv=j.e('G.serialize()'); 
    # --- bicho da copa cai ate o chao, dormindo ---
    for sp in ('guariba','macaco_prego','preguica','arara'):
        r=j.roda(VAI+f"""vai(-20,450);G.step(1/30);const w=G.world,t=w.tallTreesNear(-20,450,40).filter(t=>t.h>5)[{['guariba','macaco_prego','preguica','arara'].index(sp)}*3];
          const a=G.mec.newAnimal(SPECIES['{sp}'],t.x,t.z);a.group=-1;a.y=t.y+t.h*.9;a.perch=t;a.state='pousado';window.__a=a;for(let i=0;i<30;i++)G.step(1/30);RAMOS.emit('sono',a,500,'dardo_sono',G);const T=[];for(let i=0;i<300;i++){{G.step(1/30);T.push(a.y-w.hf.H(a.x,a.z))}}
          const g=G.fauna.rigs.get(a);G.gfx.scene.updateMatrixWorld(true);return [Math.min(...T),T.at(-1),a.tm?.ko]""")
        certo(r[0]>-.05 and abs(r[1])<.05 and r[2],f'{sp} dormindo desce até o chão e não afunda',r)
    # --- as tres especies so da ilha ---
    for sp,f in (('caranguejo','peixe'),('escorpiao','insetos'),('lagarto_fogo','carne_crua')):
        r=j.roda(f"""const p=G.player;p.inv.slots.fill(null);p.inv.add('{f}',20);const a=G.mec.newAnimal(SPECIES['{sp}'],p.x+1,p.z);a.y=p.y;let n=0;while(!a.tm?.ko&&n<20){{RAMOS.emit('sono',a,20,'dardo_sono',G);n++}}
          dmAlimenta(G.mec,a);for(let i=0;i<2400&&!a.pet;i++){{G.step(1/20);if(i%200==0&&a.tm)a.tm.torpor=DM_SONO['{sp}']}}const ok=!!a.pet;if(a.pet){{a.pet=null;a.hp=0;a.looted=true;G.mec.refreshPets()}}return [ok,n]""")
        cheio(j); certo(r[0],f'{sp}: dorme com {r[1]} dardo(s) e fica domado',r)
    # --- evento matou ---
    r=j.roda("let n=[];const f=(a)=>n.push(a.sp.id);RAMOS.on('matou',f);const p=G.player,a=G.mec.newAnimal(SPECIES.cutia,p.x+2,p.z);G.combat.damageAnimal(a,999,{weapon:'faca'});const b=G.mec.newAnimal(SPECIES.cutia,p.x+2,p.z),q=G.mec.newAnimal(SPECIES.onca,p.x+3,p.z);q.pet=G.mec.petData(q,{name:'Q'});b.hp=1;G.mec.petBite(q,b);RAMOS.ouvintes.matou=RAMOS.ouvintes.matou.filter(o=>o.fn!==f);return n"); certo(r==['cutia','cutia'],'evento matou sai uma vez por morte',r)
    # --- queda montado ---
    cheio(j); certo(monta(j,'cavalo'),'monta no cavalo'); j.passa(.3)
    h=j.roda("const s=G.player.stats;s.hp=s.maxHp;const m=G.mec.mount;m.a.y+=14;m.grounded=false;m.vy=0;for(let i=0;i<90;i++){G.step(1/30);G.input.endFrame()}return s.maxHp-s.hp"); certo(h>5,'cair montado machuca',h); j.roda("G.mec.dismount(true)")
    # --- munição escondida montado, no PC ---
    j.roda("const p=G.player;p.inv.slots.fill(null);p.inv.slots[0]={id:'arco',qty:1};p.inv.add('flecha',5);p.inv.add('flecha_sono',5);G.selectHot(0)"); j.passa(.3); a=j.e("!G.ms.chip.classList.contains('hidden')"); cheio(j); monta(j,'cavalo'); j.passa(.4); certo(a and j.e("G.ms.chip.classList.contains('hidden')"),'caixa de munição some montado'); j.roda("G.mec.dismount(true)")
    # --- mergulho ---
    for sp in ('boto','peixe_boi'):
        cheio(j); j.roda(VAI+"vai(313,211,-1)"); j.passa(.3); certo(monta(j,sp,True),f'monta no {sp}'); y0=j.roda("for(let i=0;i<20;i++){G.step(1/30);G.input.endFrame()}return G.mec.mount?.a.y")
        r=j.roda("G.input.keys.add('ControlLeft');let mn=9,uw=false;for(let i=0;i<75;i++){G.step(1/30);G.input.endFrame();if(G.mec.mount){mn=Math.min(mn,G.mec.mount.a.y);uw||=G.player.underwater}}G.input.keys.clear();return [mn,uw,G.mec.mount?1:0]"); certo(r[0]<y0-1.5 and r[1] and r[2],f'{sp} mergulha de verdade',(y0,r)); j.roda("G.mec.mount&&G.mec.dismount(true)")
    # --- bicho dormindo entra no save ---
    j.roda(VAI+"vai(-20,450)"); j.passa(1)
    d=j.roda("const p=G.player,a=G.world.animals.filter(a=>a.ilK&&a.hp>0&&!a.pet&&!DM_ESP[a.sp.id]?.[5]&&a.sp.plan!=='formiga'&&a.sp.habitat!=='agua').sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];while(!a.tm?.ko)RAMOS.emit('sono',a,30,'dardo_sono',G);a.tm.prog=37;a.tm.prato=['frutas'];a.tm.fomeT=15;return [a.sp.id,a.x,a.z]")
    j.passa(.5); s2=j.e('G.serialize()'); certo(not j.erros,'zero erros',j.erros[:3])
with abre('ilha','baixo',save=sv) as j:
    j.passa(2); r=j.e("[G.ms.lista.map(m=>m.y),G.build.bs.pcs.map(p=>p.y),G.ms.lista[1].inv.count('pedra')]"); certo(all(abs(a-b)<.01 for a,b in zip(r[0][:2]+r[1],y)) and r[2]==7,'save lido da praia: mesas e peças da caverna no lugar',(r,y)); certo(not j.erros,'zero erros',j.erros[:3])
with abre('ilha','baixo',save=s2) as j:
    j.passa(.5); r=j.e(f"G.world.animals.filter(a=>a.sp.id==='{d[0]}'&&a.tm?.ko).map(a=>[a.x,a.z,a.tm.prog,a.tm.prato])"); certo(len(r)==1 and abs(r[0][0]-d[1])<.5 and r[0][2]==37 and r[0][3]==['frutas'],'bicho dormindo continua dormindo depois de carregar',r); certo(not j.erros,'zero erros',j.erros[:3])
fim('itens')
