"""So a ilha no menu, controles (Shift agacha, W duas vezes corre), arvore cortada some e volta, bichos nadam."""
from comum import *
import os
FOTO=os.environ.get('FOTOS')
KEY="const K=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true}));"
with abre('ilha',os.environ.get('NIVEL','baixo')) as j:
    certo(j.e("(()=>{const e=document.createElement('div');let v=null;Menus.prototype.selectMap.call({root:e},m=>v=m.id);return v})()")=='ilha','novo jogo vai direto para a ilha')
    j.roda("G.__cuida=()=>{const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100};G.player.x=-60;G.player.z=260;G.player.y=G.world.hf.H(-60,260);G.t=.4;G.input.enabled=true"); j.passa(2)
    # --- controles ---
    r=j.roda(KEY+"""const p=G.player,o={};const anda=(n)=>{let c=0;for(let i=0;i<n;i++){G.__cuida();G.step(1/30);G.input.endFrame();}};
      K('keydown','KeyW');anda(6);o.um=p.sprinting;K('keyup','KeyW');K('keydown','KeyW');anda(6);o.dois=p.sprinting;anda(30);o.segue=p.sprinting;
      K('keydown','ShiftLeft');anda(3);o.agacha=!!p.char.crouching;o.agCorre=p.sprinting;K('keyup','ShiftLeft');anda(3);o.levanta=!p.char.crouching;
      K('keyup','KeyW');anda(3);o.solta=p.sprinting||CTL.corre;return o""")
    certo(r=={'um':False,'dois':True,'segue':True,'agacha':True,'agCorre':False,'levanta':True,'solta':False},'Shift agacha e dois toques no W correm',r)
    # --- arvores ---
    for deco in ('false','true'):
        r=j.roda(f"""const w=G.world,p=G.player,n=(({deco})?w.deco:w.nodes).filter(n=>n.type==='tree'&&n.amt>=1&&Math.hypot(n.x-p.x,n.z-p.z)>8)[0];
          w.harvest(n,9);const m=G.veg.treeMats(n),c=n.col,o=[m.trunk.getMaxScaleOnAxis()<1e-6&&m.crown.getMaxScaleOnAxis()<1e-6,!c.solid()];const x=n.x,z=n.z;
          let t=0;while(n.amt<1&&t<400){{w.regen(1);t++}}return [...o,t,n.x===x&&n.z===z,c.solid()]""")
        certo(r[0] and r[1] and 170<r[2]<200 and r[3] and r[4],f'arvore some inteira e volta no lugar em 3 min (deco={deco})',r)
    r=j.roda("const w=G.world,p=G.player,n=w.nodes.find(n=>n.type==='tree'&&n.amt>=1);w.harvest(n,9);p.x=n.x;p.z=n.z;for(let i=0;i<220;i++)w.regen(1);const a=n.amt;p.x+=9;for(let i=0;i<20;i++)w.regen(1);return [a,n.amt>=1]")
    certo(r==[0,True],'arvore nao brota em cima do jogador',r)
    # --- nado ---
    ag=j.roda("""const hf=G.world.hf;let b=null;for(let r=0;r<900&&!b;r+=4)for(let a=0;a<24&&!b;a++){const x=-60+Math.cos(a*.262)*r,z=260+Math.sin(a*.262)*r;let ok=true;for(let k=0;k<8&&ok;k++)for(const q of [0,5,10])if(hf.waterDepth(x+Math.cos(k*.785)*q,z+Math.sin(k*.785)*q)<2)ok=false;if(ok)b=[x,z]}return b""")
    certo(ag,'achei agua funda')
    X,Z=ag
    j.roda("""window.__poe=(id,x,z)=>{const a=MEC.sys.newAnimal(SPECIES[id],x,z);a.rng=Math.random;a.y=G.world.hf.H(x,z)+G.world.hf.waterDepth(x,z)+1;return a};
      window.__longe=()=>{for(const a of G.world.animals)if(!a.mesmo){a.x=a.homeX=3000;a.z=a.homeZ=3000}};
      window.__sup=(a)=>G.world.hf.H(a.x,a.z)+G.world.hf.waterDepth(a.x,a.z)""")
    ids=j.e("Object.values(SPECIES).filter(s=>nadoTerra(s)&&nadoPode(s)).map(s=>s.id)"); ruim=[]
    for id in ids:
        r=j.roda(f"""const p=G.player,hf=G.world.hf;__longe();G.__cuida();p.x={X};p.z={Z}-12;p.y=hf.cfg.water-.9;const a=__poe('{id}',{X},{Z});a.mesmo=true;
          let mn=9,mx=-9,d=0,ag=0,x=a.x,z=a.z;for(let i=0;i<150;i++){{G.__cuida();a.wp=[{X}+Math.cos(i*.02)*7,{Z}+Math.sin(i*.02)*7];a.homeX={X};a.homeZ={Z};G.step(1/30);G.input.endFrame();if(i>60){{const f=(__sup(a)-a.y)/nadoCala(a);mn=Math.min(mn,f);mx=Math.max(mx,f);ag+=a.inWater?1:0}}d+=Math.hypot(a.x-x,a.z-z);x=a.x;z=a.z}}
          a.mesmo=false;a.hp=0;return [mn,mx,d,ag/89,nadoCala(a)]""")
        if not (.8<r[0]<=r[1]<1.25 and r[3]>.95): ruim.append([id]+[round(v,2) for v in r])
    certo(not ruim,f'{len(ids)} bichos de terra nadam com o corpo na agua',ruim)
    # atravessa sozinho: da margem ate o outro lado do fundo, sem parar na beira
    r=j.roda(f"""const p=G.player,hf=G.world.hf;__longe();let q=null;for(let r=6;r<120&&!q;r+=2)for(let k=0;k<32&&!q;k++){{const x={X}+Math.cos(k*.196)*r,z={Z}+Math.sin(k*.196)*r;if(hf.waterDepth(x,z)<-.2&&hf.waterDepth(x,z)>-2)q=[x,z]}}if(!q)return 'sem margem';
      const a=__poe('capivara',q[0],q[1]);a.mesmo=true;a.y=hf.H(a.x,a.z);p.x=q[0]+45;p.z=q[1];let nad=0,t=0;for(;t<1800;t++){{G.__cuida();a.state='vagando';move(a,{X},{Z},SPECIES.capivara.walk*1.5,1/30,G.world,false);updateAnimal(a,1/30,12,G.fw);if(a.inWater)nad++;if(Math.hypot(a.x-({X}),a.z-({Z}))<3)break}}a.mesmo=false;return [t<1800,nad>5]""")
    certo(r==[True,True],'capivara entra e nada ate o meio',r)
    # montado
    for id in ('onca','cavalo','jacare'):
        r=j.roda(f"""const p=G.player,S=MEC.sys;__longe();G.__cuida();p.swimming=false;const a=__poe('{id}',{X},{Z});a.mesmo=true;p.x={X}+1;p.z={Z};a.pet=S.petData(a,{{sela:true}});S.refreshPets();S.startRide(a,false);if(!S.mount)return 'nao montou';
          {KEY}K('keydown','KeyW');let x=a.x,z=a.z,mn=9,mx=-9,sw=false;for(let i=0;i<120;i++){{G.__cuida();G.step(1/30);G.input.endFrame();if(i>40&&G.world.hf.waterDepth(a.x,a.z)>1.6){{sw=S.mount.swim;const f=(__sup(a)-a.y)/nadoCala(a);mn=Math.min(mn,f);mx=Math.max(mx,f)}}}}
          const o=[mn,mx,Math.hypot(a.x-x,a.z-z),sw,p.swimming];G.__a=a;K('keyup','KeyW');return o""")
        certo(isinstance(r,list) and .75<r[0]<=r[1]<1.3 and r[2]>3 and r[3] and not r[4],f'nada montado: {id}',r)
        if FOTO:
            j.roda("const a=G.__a,c=G.gfx.camera,s=a.sp.size;c.position.set(a.x+Math.cos(a.face)*s*2.2,__sup(a)+s*.55+.5,a.z-Math.sin(a.face)*s*2.2);c.lookAt(a.x,__sup(a)+.3,a.z)"); j.foto(f'{FOTO}/m_{id}.png',ui=False)
        j.roda("MEC.sys.dismount(true);G.__a.mesmo=false")
    if FOTO:
        for id in ('onca','capivara','bufalo','anta','cavalo','queixada','jacare','ema'):
            j.roda(f"""const p=G.player,hf=G.world.hf;__longe();p.x={X};p.z={Z}-14;p.y=hf.cfg.water-.9;const a=__poe('{id}',{X},{Z});a.mesmo=true;
              for(let i=0;i<130;i++){{G.__cuida();a.state='vagando';a.aggro=false;a.alertT=0;a.wp=[a.x+9,a.z+2];a.homeX=a.x;a.homeZ=a.z;G.world.playerAlive=false;G.step(1/30);G.input.endFrame()}}
              const c=G.gfx.camera,s=a.sp.size;c.position.set(a.x+Math.cos(a.face)*s*2+Math.sin(a.face)*s*.6,__sup(a)+s*.5+.2,a.z-Math.sin(a.face)*s*2+Math.cos(a.face)*s*.6);c.lookAt(a.x,__sup(a)+.05,a.z);a.mesmo=false""")
            j.foto(f'{FOTO}/n_{id}.png',ui=False)
    certo(not j.erros,'sem erros',j.erros[:3])
fim('ajustes')
