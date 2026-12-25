"""Teclas e ataques aleatorios em cada mapa, no Medio e no Baixo. Tem de dar zero erros. 20 s cada; com --longo, 5 min, salvando e recarregando em pontos sorteados e passeando pelo mapa."""
import random
from comum import *
ARMAS=['arco','zarabatana','espingarda','besta','rifle','espada_aco','lanca','picareta_ferro','machado','faca']
MUN=['flecha','flecha_sono','dardo','dardo_sono','cartucho','cartucho_sono','carvao','fumaca_sono','isca_sono']
LONGO='--longo' in sys.argv
MESAS="if(G.ms&&!G.ms.lista.length){const p=G.player;for(const [i,id] of MS_ORDEM.entries()){const x=p.x+(i%4-1.5)*3,z=p.z-4-Math.floor(i/4)*3;G.ms.poe(id,x,IL.chao(G,x,z,p.y),z,0)}}"
for mapa in mapas():
    for nivel in ('medio','baixo'):
        r=random.Random(mapa+nivel); sv=None; trechos=5 if LONGO else 1; ruim=[]; bom=True; heap=[]
        for tr in range(trechos):
            with abre(mapa,nivel,save=sv) as j:
                j.roda(f"for(const i of {json.dumps(ARMAS[:6])})if(ITEMS[i]&&!G.player.inv.count(i))G.player.inv.add(i,1);for(const i of {json.dumps(MUN+ARMAS[6:])})if(ITEMS[i])G.player.inv.add(i,ITEMS[i].stack);G.input.locked=true;"+(MESAS if LONGO else ''))
                for k in range(r.randint(100,140) if LONGO else 40): # 0,5 s cada
                    teclas=r.sample(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','ControlLeft'],2)+(['KeyW'] if r.random()<.6 else [])
                    toques=[t for t in ('KeyE','KeyT','KeyR','KeyV','KeyQ','KeyX','KeyC','KeyB','KeyJ','KeyI','KeyM','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6') if r.random()<.13]
                    j.roda(f"""const I=G.input;if(G.dead)G.respawn();if({k}%4==0&&G.uiOpen)G.closeUI();
                      I.keys.clear();for(const t of {json.dumps(teclas)})I.keys.add(t);for(const t of {json.dumps(toques)})I.pressed.add(t);
                      I.look.dx={r.randint(-300,300)};I.look.dy={r.randint(-40,40)};if({r.randint(0,1)})I.clicks++;G.combat.lmb={str(r.random()<.5).lower()};G.combat.rmb={str(r.random()<.25).lower()};""")
                    if LONGO and k%25==12: # muda de lugar, com bicho domado e montado as vezes
                        j.roda(f"""const p=G.player,hf=G.world.hf,h=hf.cfg.half*.85;G.closeUI();const cav={str(mapa=='ilha' and r.random()<.2).lower()};if(G.mec.mount)G.mec.dismount(true);let x={r.uniform(-1,1):.3f}*h,z={r.uniform(-1,1):.3f}*h,y=null;if(cav){{x=ILC.N.ferro.x;z=ILC.N.ferro.z;y=ILC.chao(x,z)}}
                          if(hf.ilha)hf.yRef=y??1e9;p.x=x;p.z=z;p.y=y??Math.max(hf.H(x,z),-1);p.vy=0;p.ilTopo=null;p.swimming=false;
                          const L=Object.keys(DM_MONTA),id=L[{r.randint(0,99)}%L.length];if({str(r.random()<.5).lower()}&&G.mec.pets.length<15){{const a=G.mec.newAnimal(SPECIES[id],x,z);a.y=p.y;a.pet=G.mec.petData(a,{{name:'P'+a.id,sela:true}});dmBolsa(a);G.mec.refreshPets();G.mec.startRide(a,false)}}
                          for(const a of G.world.animals.filter(a=>a.hp>0&&!a.pet&&Math.hypot(a.x-x,a.z-z)<50).slice(0,2))RAMOS.emit('sono',a,300,'dardo_sono',G);""")
                    j.passa(.5)
                    if k%10==9: j.roda('G.gfx.render()')
                # chega perto de bicho de verdade e briga
                j.roda("const p=G.player;G.closeUI();if(G.dead)G.respawn();const a=G.world.animals.find(a=>a.hp>0&&a.sp.habitat!=='agua'&&a.sp.habitat!=='ceu'&&!a.pet);if(a){a.x=p.x+Math.sin(p.face)*2;a.z=p.z+Math.cos(p.face)*2;G.combat.attack(a)}")
                j.passa(3); ruim+=j.erros
                bom&=j.e('[G.player.x,G.player.y,G.player.z,G.player.stats.hp].every(Number.isFinite)&&G.world.animals.every(a=>Number.isFinite(a.x+a.y+a.z))')
                j.roda('if(G.dead)G.respawn()'); sv=j.e('JSON.parse(JSON.stringify(G.serialize()))'); pets=j.e('G.mec.pets.length')
                if tr and LONGO: heap.append(len(json.dumps(sv))//1024)
        certo(not ruim,f'{mapa}/{nivel} sem erros no console',ruim[:3]); certo(bom,f'{mapa}/{nivel} posicoes validas')
        if LONGO: print(f'        save {heap} KB, {pets} domados')
fim('fumaca')
