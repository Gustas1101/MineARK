"""Árvores: 6 batidas em todas, tomba, toco, 2 mudas, não volta sozinha; plantar, crescer, arrancar; minérios voltam em 24 min perto e longe;
construção limpa e nada brota dentro; salvar e abrir; mapas antigos; lenhador da vila; celular; 300 mudas. FOTOS=pasta tira fotos."""
from comum import *
import os
FOTO=os.environ.get('FOTOS')
VAI="const vai=(x,z)=>{const p=G.player,hf=G.world.hf;if(hf.ilha)hf.yRef=1e9;p.x=x;p.z=z;p.y=hf.ilha?hf.surf(x,z):hf.H(x,z);p.vy=0;p.ilTopo=null;p.swimming=false};const cuida=()=>{const s=G.player.stats;s.hp=s.maxHp;s.fome=s.sede=s.energia=100;G.world.playerAlive=false};"
# chega numa arvore de verdade e fica de frente
PERTO="const perto=(n)=>{const p=G.player;let m=1e9,A=0;for(let a=0;a<6.28;a+=.3){let q=0;const x=n.x+Math.sin(a)*(n.r+.8),z=n.z+Math.cos(a)*(n.r+.8);G.world.spatial.query(x,z,3,c=>{if(c.ref!==n&&c.kind==='node'){const d=Math.hypot(c.x-x,c.z-z)-c.r;if(d<2)q+=2-d}});if(q<m){m=q;A=a}}vai(n.x+Math.sin(A)*(n.r+.8),n.z+Math.cos(A)*(n.r+.8));p.face=A+Math.PI;p.action=0;G.target=G.findTarget()};const bate=()=>{G.player.action=0;G.target=G.findTarget();G.act()};"
ESV="G.player.inv.slots.fill(null);"
def dia(j,d=1): j.roda(f"G.day+={d};G.world.regen(1)"); j.passa(.1)
# campo aberto e plano, longe de agua, trilha e vila
CAMPO="""const campo=()=>{const w=G.world,hf=w.hf;let b=null,m=-1e9;for(let x=-420;x<420;x+=14)for(let z=hf.ilha?80:-200;z<(hf.ilha?520:200);z+=14){if(!hf.inside(x,z,40))continue;const y=hf.ilha?hf.surf(x,z):hf.H(x,z);if(y<hf.cfg.water+2||hf.riverDist(x,z)<16)continue;if(hf.ilha&&(hf.gr(hf.m.TR,x,z)<18||hf.gr(hf.m.B,x,z)!==2))continue;
  if(hf.sites.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+26))continue;let i=0;for(let k=0;k<8;k++)i=Math.max(i,Math.abs((hf.ilha?hf.surf(x+Math.cos(k)*7,z+Math.sin(k)*7):hf.H(x+Math.cos(k)*7,z+Math.sin(k)*7))-y));if(i<.8&&-i>m){m=-i;b=[x,z]}}return b};
  const limpa=(x,z,r)=>{G.world.spatial.query(x,z,r,c=>{const n=c.ref;if(c.kind==='node'&&n.type==='tree'&&n.amt>=1&&Math.hypot(c.x-x,c.z-z)<r)AR.vila=false,G.world.harvest(n,99)});G.world.spatial.query(x,z,r,c=>{const n=c.ref;if(c.kind==='node'&&Math.hypot(c.x-x,c.z-z)<r){if(n.toco)arLimpa(n);else if(n.amt>=1)n.amt=0,n.regenT=1e6,G.world.changed.add(n)}});G.player.inv.slots.fill(null)};"""
JS=VAI+PERTO+CAMPO
def ilha():
    with abre('ilha',os.environ.get('NIVEL','baixo')) as j:
        certo(j.e('DAY_LEN===1440&&IL_DIA===1440'),'um dia tem 24 minutos')
        t=j.e('[G.day+G.t]')[0]; j.passa(12); certo(abs((j.e('G.day+G.t')-t)*1440-12)<.2,'o relógio anda 1 dia em 1440 s')
        j.roda(JS+"vai(-60,420);cuida()"); j.passa(2)
        # --- cortar: todas iguais ---
        for lista in ('nodes','deco'):
            r=j.roda(JS+ESV+f"""const w=G.world,p=G.player,n=w.{lista}.filter(n=>n.type==='tree'&&n.amt>=1&&Math.hypot(n.x-p.x,n.z-p.z)<50).sort((a,b)=>a.r-b.r||Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];perto(n);const al=G.target?.n===n;let k=0;while(n.amt>=1&&k<20){{bate();k++}}
              const m=G.veg.treeMats(n),i=p.inv,some=m.trunk.getMaxScaleOnAxis()<1e-6&&m.crown.getMaxScaleOnAxis()<1e-6;G.target=G.findTarget();const o=[al,k,i.count('madeira'),i.count('muda_'+n.style),some,!n.col.solid(),n.toco,G.target?.kind];bate();
              return [...o,n.toco,i.count('madeira'),n.cel===null]""")
            certo(r[0] and r[1]==6 and r[2] in(6,7) and r[3]==2 and r[4] and r[5] and r[6]==1 and r[7]=='ar_toco',f'{lista}: 6 batidas, 6 madeiras, 2 mudas, some e fica o toco',r)
            certo(r[8]==0 and r[9]==r[2]+1 and r[10],f'{lista}: mais uma batida tira o toco e dá 1 madeira',r)
        r=j.roda(JS+ESV+"const w=G.world,p=G.player,n=w.nodes.find(n=>n.type==='tree'&&n.amt>=1&&n.r<1);p.inv.add('machado_ferro',1);p.hotbar=0;perto(n);let k=0;while(n.amt>=1&&k<9){bate();k++}window.__cort=[n.id,n.x,n.z];return [k,p.inv.count('madeira')]"); certo(r[0]==3 and r[1]>=6,'machado de ferro: 3 batidas, mesma madeira',r)
        r=j.roda(JS+"const p=G.player,n=G.world.nodes.find(n=>n.type==='tree'&&n.amt>=1&&n.r<1);for(let i=0;i<p.inv.slots.length;i++)p.inv.slots[i]={id:'pedra',qty:50};p.inv.slots[0]={id:'madeira',qty:1};perto(n);let v='';const t=G.hud.toast;G.hud.toast=(s)=>v+=s;while(n.amt>=1)bate();G.hud.toast=t;p.inv.slots.fill(null);return v"); certo('mudas ficaram para trás' in r,'inventário cheio avisa',r)
        # --- nao volta: 6 dias, longe e perto, salvando ---
        cort=j.e('window.__cort'); q0=j.e('AR.cort.size'); dia(j,6)
        est=lambda: j.roda(f"const n=G.world.nodes.concat(G.world.deco).find(n=>n.id==={cort[0]});return n?[n.amt,n.toco|0]:null")
        certo(est()==[0,1],'6 dias depois a árvore cortada continua toco',est())
        j.roda(JS+f"vai({cort[1]}+300,{cort[2]})"); j.passa(4); longe=est(); j.roda(JS+f"vai({cort[1]},{cort[2]}+2)"); j.passa(4); certo(longe is None and est()==[0,1] and j.e('AR.cort.size')==q0,'afastar 300 m e voltar: continua cortada',(longe,est()))
        # --- plantar ---
        c=j.roda(JS+"const c=campo();vai(c[0],c[1]);return c"); j.passa(2)
        r=j.roda(JS+f"limpa({c[0]},{c[1]},13);const p=G.player;vai({c[0]},{c[1]});p.face=0;p.inv.add('muda_tropical',2);p.inv.add('muda_palmeira',1);p.hotbar=0;G.target=G.findTarget();const d=G.promptFor(G.target),k=G.target?.kind;bate();window.__m=[...AR.plant].at(-1);G.target=G.findTarget();const d2=G.promptFor(G.target);bate();return [k,d,AR.plant.size,p.inv.count('muda_tropical'),d2]")
        certo(r[0]=='ar_planta' and 'Plantar muda' in r[1] and r[2]==1 and r[3]==1 and 'perto de outra' in r[4],'muda na mão + E planta; não planta em cima da outra',r)
        # crescimento em 4 momentos
        M="const n=window.__m,q=[];arPecas(n,(k,m)=>q.push([k,m.getMaxScaleOnAxis()]));"
        L=[]
        for k,f in enumerate((.02,.3,.6,.97)):
            j.roda(JS+f"cuida();const m=window.__m;m.arT=arAgora()-{f}*1440;arSuja(m);vai(m.x-3.2,m.z-4.5);G.player.face=.6;G.t=.42;m.arT=arAgora()-{f}*1440;G.world.regen(0)"); j.passa(.2)
            L.append(j.roda(M+"return [n.h,q.map(x=>x[0]),n.amt,n.col.solid()]"))
            if FOTO: j.roda("const m=window.__m,c=G.gfx.camera;c.position.set(m.x-7,m.y+4,m.z-9);c.lookAt(m.x,m.y+2.6,m.z)"); j.foto(f'{FOTO}/cresce_{k}.png',ui=False)
        certo(L[0][1]==['m_tropical'] and L[1][1][0]=='t_tropical' and L[0][0]<L[1][0]<L[2][0]<L[3][0] and not L[0][3] and L[3][3] and all(x[2]==0 for x in L),'cresce aos poucos: mudinha, arvorezinha, quase adulta',L)
        r=j.roda(JS+ESV+"const m=window.__m;m.arT=arAgora()-1441;G.world.regen(1);const a=[m.amt,m.arT===undefined];G.player.inv.slots.fill(null);perto(m);const k=G.target?.kind;let b=0;while(m.amt>=1&&b<20){bate();b++}return [...a,k,b,G.player.inv.count('madeira'),G.player.inv.count('muda_tropical'),m.toco]"); certo(r[:4]==[6,True,'node',6] and r[4]>=6 and r[5]==2 and r[6]==1,'adulta em 24 min e dá para cortar de novo',r)
        r=j.roda(JS+"bate();return [AR.plant.size,G.world.spatial.blocked(window.__m.x,window.__m.z,.1)]"); certo(r==[0,False],'tirar o toco da plantada limpa o chão',r)
        # arrancar com E; clique nao arranca
        r=j.roda(JS+f"const p=G.player;p.inv.slots.fill(null);vai({c[0]},{c[1]});p.face=0;p.inv.add('muda_tropical',1);p.hotbar=0;bate();p.hotbar=3;G.target=G.findTarget();const k=G.target?.kind,d=G.promptFor(G.target);p.action=0;G.combat.primary();const a=AR.plant.size;p.action=0;G.target=G.findTarget();G.act();return [k,d,a,AR.plant.size,p.inv.count('muda_tropical')]"); certo(r[0]=='ar_muda' and 'faltam 24 min' in r[1] and r[2:]==[1,0,1],'E arranca e devolve a muda; ataque não arranca',r)
        # onde nao pode
        r=j.roda(JS+"""const p=G.player,hf=G.world.hf,o=[];const t=(x,z)=>{vai(x,z);return arNaoPlanta(G,x,z,'tropical')};const s=hf.sites[0];o.push(t(s.x+3,s.z));let a=null;for(let z=900;z<1000&&!a;z+=2)if(hf.surf(0,z)<-.5)a=z;o.push(t(0,a));let tr=null;for(let z=200;z<700&&!tr;z+=1)for(let x=-200;x<200;x+=1)if(hf.gr(hf.m.TR,x,z)<.5&&hf.surf(x,z)>2&&!hf.sites.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+6)){tr=[x,z];break}o.push(t(...tr));return o""")
        certo('vila' in r[0] and 'alagado' in r[1] and 'trilha' in r[2],'não planta em vila, água nem trilha',r)
        # --- construir em cima ---
        j.roda(JS+f"vai({c[0]},{c[1]})"); j.passa(1.5)
        r=j.roda(JS+f"""const w=G.world,p=G.player,x={c[0]}+6,z={c[1]};p.inv.slots.fill(null);const n=arPlanta(G,'tropical',x+.5,z);arCresce(n,arAgora());arPoe(n);const t=arPlanta(G,'palmeira',x-1,z+.5);t.toco=1;arPoe(t);const can=w.canPlacePB('cabana',x,z);
          w.addPB('cabana',x,z,0,2,0,false);return [can,AR.plant.size,p.inv.count('muda_tropical'),p.inv.count('madeira')]"""); certo(r==['',0,1,0],'construir em cima tira toco e muda (a muda volta)',r)
        r=j.roda(JS+f"""const w=G.world,b=w.nodes.filter(n=>AR_MATO.has(n.type)&&n.max&&n.amt>=1&&!w.spatial.blocked(n.x,n.z,2.6)&&w.hf.slope(n.x,n.z)<.3)[0];if(!b)return 'sem';window.__b=[b.id,b.x,b.z];w.addPB('fogueira',b.x,b.z,0,0,0,false);w.regen(9999);w.changed.add(b);const s=G.veg.slots.get(b).map(q=>{{const m=new Matrix4();b.c.meshes.get(q.key).getMatrixAt(q.i,m);return m.getMaxScaleOnAxis()}});w.pbs.pop();return [b.amt,Math.max(...s)]"""); certo(r==[0,0],'arbusto e folhagem debaixo da construção somem e não rebrotam',r)
        # minerio dentro de construcao nao volta; fora volta
        r=j.roda(JS+f"""const w=G.world,x={c[0]}+6,z={c[1]};const f=(x,z)=>{{const n={{id:9e6+x,type:'min_ferro',x,z,y:w.hf.surf(x,z),s:1,h:0,ry:0,amt:7,max:7,regenT:0,r:.7,idx:0}};w.nodes.push(n);return n}},a=f(x+.5,z+.5),b=f(x+9,z);w.harvest(a,9);w.harvest(b,9);const o=[a.regenT];for(let i=0;i<1430;i++)w.regen(1);o.push(b.amt);for(let i=0;i<20;i++)w.regen(1);o.push(b.amt,a.amt);w.pbs.pop();for(let i=0;i<20;i++)w.regen(1);o.push(a.amt);w.nodes.splice(-2);return o""")
        certo(r==[1440,0,7,0,7],'minério volta em 24 min; dentro de construção espera',r)
        # --- minerios de verdade: perto, longe, dormindo e gasto pela metade ---
        r=j.roda("return Object.entries(RES_INFO).filter(([k,v])=>(k.startsWith('min_')||k==='rock'||k==='tree')&&v.regen!==1440).map(x=>x[0])"); certo(r==[],'todo minério e pedra: 1440 s',r)
        MI="const acha=(id)=>G.world.nodes.find(n=>n.id===id)?.amt??null;"
        P=j.roda(JS+"vai(-20,-300);return 1"); j.passa(4)
        m=j.roda("const p=G.player,L=G.world.nodes.filter(n=>n.type.startsWith('min_')&&!n.cav&&n.c!==IL.mundo.cav).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,3);G.world.harvest(L[0],99);G.world.harvest(L[1],2);G.world.harvest(L[2],99);return L.map(n=>[n.id,n.x,n.z,n.max,n.amt])")
        j.roda(JS+f"vai({m[0][1]}+330,{m[0][2]})"); j.passa(4); fora=j.roda(MI+f"return acha({m[0][0]})")
        j.roda("G.t+=1400/1440;if(G.t>=1){G.t-=1;G.day++}G.world.regen(0)"); j.roda(JS+f"vai({m[0][1]}+3,{m[0][2]})"); j.passa(3); a=j.roda(MI+f"return acha({m[0][0]})")
        j.roda(JS+f"cuida();vai({m[0][1]}+330,{m[0][2]})"); j.passa(4); j.roda("G.t+=60/1440;if(G.t>=1){G.t-=1;G.day++}G.world.regen(0)"); j.roda(JS+f"vai({m[0][1]}+6,{m[0][2]})"); j.passa(4); b=[j.roda(MI+f"return acha({x[0]})") for x in m]
        certo(fora is None and a==0 and b==[x[3] for x in m],'minério longe: volta depois de 24 min no mesmo lugar, inteiro',(fora,a,b,m))
        r=j.roda("const n=G.world.nodes.find(n=>n.type.startsWith('min_')&&n.amt>3);G.world.harvest(n,99);G.t=.85;G.world.regen(1);const a=n.amt;G.player.x=n.x+30;G.sleep();G.world.regen(1);const b=n.regenT;return [a,b]"); certo(r[0]==0 and r[1]<1440-300,'dormir conta para o minério voltar',r)
        # --- lenhador da vila replanta ---
        r=j.roda(JS+"""const w=G.world,p=G.player,n=w.nodes.filter(n=>n.type==='tree'&&n.amt>=1)[0],i=p.inv.count('muda_'+n.style);AR.vila=true;w.harvest(n,9);AR.vila=false;const a=[n.amt,n.arT!==undefined,p.inv.count('muda_'+n.style)-i,AR.cort.get(n.id)>2];G.day++;w.regen(1);return [...a,n.amt,AR.cort.has(n.id),Math.abs(n.h-n.arH)<.01]"""); certo(r==[0,True,0,True,6,False,True],'árvore cortada pela vila é replantada e volta em um dia',r)
        # --- salvar e abrir ---
        # celeiro de estados: plantadas em varias idades, toco e milhares de cortes antigos
        antes=j.roda(JS+f"""vai({c[0]},{c[1]});AR.plant.forEach(n=>arLimpa(n));for(const [k,f] of [[0,.1],[1,.5],[2,2]]){{const n=arPlanta(G,AR_EST[k],{c[0]}+k*4-4,{c[1]}+5);arCresce(n,arAgora()-f*1440);arPoe(n)}}const t=arPlanta(G,'tropical',{c[0]},{c[1]}-5);t.toco=1;arPoe(t);
          for(let i=0;i<8000;i++)AR.cort.set(500000+i*7,i%3?2:1);G.world.regen(1);return [...AR.plant].map(n=>[n.style,n.x,n.z,n.toco|0,n.amt,+n.arH.toFixed(3)])""")
        sv=j.e('JSON.parse(JSON.stringify(G.serialize()))'); kb=len(json.dumps(sv['ramos']['arvores']))/1024; certo(kb<40,f'8 mil árvores cortadas cabem no salvamento ({kb:.0f} KB)')
        n0=j.e('AR.cort.size'); certo(not j.erros,'ilha sem erros',j.erros[:3])
    with abre('ilha','baixo',save=sv) as j:
        j.passa(1); r=j.roda("return [...AR.plant].map(n=>[n.style,n.x,n.z,n.toco|0,n.amt,+n.arH.toFixed(3)])"); certo(r==antes,'plantadas voltam iguais ao abrir',(antes,r)); certo(j.e('AR.cort.size')==n0,'cortes voltam iguais',(n0,j.e('AR.cort.size')))
        j.roda(JS+f"vai({cort[1]},{cort[2]}+2)"); j.passa(3); r=j.roda(f"const n=G.world.nodes.concat(G.world.deco).find(n=>n.id==={cort[0]});return [n.amt,n.toco]"); certo(r==[0,1],'árvore cortada continua cortada depois de abrir',r)
        a,b=j.e('JSON.parse(JSON.stringify(G.serialize().ramos.arvores))'),sv['ramos']['arvores']; certo(all(a[k]==b[k] for k in ('toco','fora','plant')),'salvar de novo dá o mesmo',(a['plant'],b['plant']))
        certo(not j.erros,'abrir sem erros',j.erros[:3])
def niveis():
    "clareira aberta no Baixo continua clareira no Alto"
    for m in ('ilha','vale'):
        with abre(m,'baixo') as j:
            j.roda(JS+"const c=campo();vai(c[0],c[1])"); j.passa(3); c=j.roda(JS+"const c=campo();limpa(c[0],c[1],20);return c"); j.passa(4); j.roda(JS+f"limpa({c[0]},{c[1]},20)"); s=j.e('JSON.parse(JSON.stringify(G.serialize()))')
        Q=f"let q=0,t=0;G.world.spatial.query({c[0]},{c[1]},40,c=>{{if(c.kind==='node'&&c.ref.type==='tree'&&c.ref.amt>=1){{const d=Math.hypot(c.x-({c[0]}),c.z-({c[1]}));if(d<14)q++;else if(d>26&&d<40)t++}}}});return [q,t]"
        for k in range(2):
            with abre(m,'alto',save=s) as j: j.passa(1); r=j.roda(Q); certo(r[0]==0 and r[1]>8,f'{m}: clareira do Baixo continua limpa no Alto ({k+1}a vez)',r); s=j.e('JSON.parse(JSON.stringify(G.serialize()))'); certo(not j.erros,'sem erros',j.erros[:3])
def save_velho():
    "salvamento de quando o dia tinha 600 s: marcas esticam, arvore cortada (que ia voltar) volta inteira"
    with abre('ilha','baixo') as j:
        j.roda(JS+"vai(-60,420)"); j.passa(2); d=j.roda("""const w=G.world,t=w.nodes.find(n=>n.type==='tree'),r=w.nodes.find(n=>n.type==='rock');const d=JSON.parse(JSON.stringify(G.serialize()));delete d.ramos.arvores;const a=(G.day+G.t)*600;d.ramos.ilha.v=1;d.ramos.ilha.mud=[[t.id,0,150,a-20],[r.id,0,200,a-60]];d.ramos.ilha.mortos=[['x',a-100]];window.__i=[t.id,r.id];return [d,t.id,r.id]""")
    with abre('ilha','baixo',save=d[0]) as j:
        j.passa(.5); r=j.roda(f"const f=(i)=>G.world.nodes.find(n=>n.id===i);return [f({d[1]}).amt,f({d[2]}).amt,f({d[2]}).regenT,IL.mundo.agora()-IL.mundo.mortos.get('x')]"); certo(r[0]==6 and r[1]==0 and 20<r[2]<200 and 235<r[3]<245,'salvamento antigo da ilha: tempos convertidos',r); certo(not j.erros,'sem erros',j.erros[:3])
def antigos():
    for m in ('vale','serra'):
        with abre(m,'baixo') as j:
            j.passa(1); r=j.roda(JS+"""const w=G.world,p=G.player,o=[];const N=w.nodes.length;for(const l of [w.nodes,w.deco]){const n=l.find(n=>n.type==='tree'&&n.r<1&&n.amt>=1&&w.hf.slope(n.x,n.z)<.4);p.inv.slots.fill(null);perto(n);let k=0;while(n.amt>=1&&k<20){bate();k++}const c=[...w.spatial.g.values()].flat().find(c=>c.ref===n);o.push([k,p.inv.count('muda_'+n.style),n.toco,c.solid(),n.id])}
              const c=campo();limpa(c[0],c[1],9);vai(c[0],c[1]);p.face=0;p.inv.add('muda_'+w.cfg.treeStyles[0],1);p.hotbar=0;bate();
              const d=w.deco.find(n=>n.amt>=1&&Math.hypot(n.x-c[0],n.z-c[1])>30);w.clearDeco(d.x,d.z,1);return [o,AR.plant.size,w.nodes.length===N,d.id,w.deco.filter(n=>n.amt<1).length]""")
            certo(all(x[:4]==[6,2,1,False] for x in r[0]) and r[1]==1 and r[2],f'{m}: corta, solta mudas e planta; índices dos recursos intactos',r); dia(j,3)
            j.passa(.5); s=j.e('JSON.parse(JSON.stringify(G.serialize()))'); a=j.roda("return [...AR.plant].map(n=>[n.style,n.x,n.z,n.amt])"); certo(not j.erros,f'{m} sem erros',j.erros[:3])
        with abre(m,'medio',save=s) as j:
            j.passa(1); ids=[x[4] for x in r[0]]; q=j.roda(f"const w=G.world,L=w.nodes.concat(w.deco);return [{json.dumps(ids)}.map(i=>L.find(n=>n.id===i)).map(n=>[n.amt,n.toco]),L.find(n=>n.id==={r[3]}).amt,[...AR.plant].map(n=>[n.style,n.x,n.z,n.amt]),w.deco.slice(0,{s['ramos']['arvores']['mato'][1]}).filter(n=>n.amt<1).length]")
            certo(q[0]==[[0,1],[0,1]] and q[1]==0 and q[2]==a and a[0][3]==6 and q[3]==r[4],f'{m}: abre igual em outro nível gráfico',(q,a)); certo(not j.erros,f'{m} reaberto sem erros',j.erros[:3])
        d=json.loads((R/f'testes/saves/antigo_{m}.json').read_text()); k=[i for i,a in enumerate(d['nodes']) if a==0]
        with abre(m,save=d) as j:
            j.passa(.5); certo(j.e("G.world.nodes.every(n=>n.type!=='tree'||n.amt>=1||AR.cort.has(n.id))") and not j.erros,f'{m}: salvamento antigo sem árvore perdida',j.erros[:3])
def celular():
    with abre('ilha','baixo',tela=(812,375),celular=True) as j:
        j.roda(JS+"vai(-60,420)"); j.passa(2); c=j.roda(JS+"const c=campo();vai(c[0],c[1]);return c"); j.passa(2)
        def toca(act):
            j.p.evaluate("(a)=>document.querySelector(`#touch-ui [data-act=${a}]`).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5,pointerType:'touch'}))",act); j.passa(.1); j.roda("dispatchEvent(new PointerEvent('pointerup',{pointerId:5}))"); j.passa(.9)
        j.roda(JS+f"limpa({c[0]},{c[1]},10);const p=G.player;p.face=0;p.inv.add('muda_palmeira',2);p.hotbar=0"); j.passa(.4)
        t=j.e("document.querySelector('#touch-ui [data-act=interact] .lbl').textContent"); toca('interact'); a=j.e('AR.plant.size'); certo('Plantar' in t and a==1,'celular: botão da mão planta',(t,a))
        if FOTO: j.foto(f'{FOTO}/celular.png')
        j.roda("G.selectHot(4)"); j.passa(.4); t=j.e("document.querySelector('#touch-ui [data-act=interact] .lbl').textContent"); toca('interact'); certo('Arrancar a muda' in t and j.e('AR.plant.size')==0,'celular: botão da mão arranca',t); certo(not j.erros,'celular sem erros',j.erros[:3])
def custo(j):
    'sombras saem quadro sim, quadro não: vale o quadro mais caro'
    a,b=j.custo(),j.custo(); return {k:max(a[k],b[k]) for k in a}
def peso():
    for n in ('medio','baixo'):
        with abre('ilha',n) as j:
            c=j.roda(JS+"const c=campo();vai(c[0],c[1]);return c"); j.passa(3); j.roda(JS+f"limpa({c[0]},{c[1]},27);"); j.passa(4); j.roda(JS+f"vai({c[0]},{c[1]}-16);G.cam.yaw=Math.PI;G.player.face=0"); j.passa(.5); a={'ms':min(j.passa(1) for _ in range(4)),**custo(j)}; res={}
            for nome,idade in (('300 mudas novas','.05'),('300 crescendo','(.1+.85*((k*7)%30)/30)'),('300 adultas','2')):
                j.roda(JS+f"for(const n of [...AR.plant])arLimpa(n);let k=0;for(let i=0;i<20;i++)for(let l=0;l<15;l++){{const n=arPlanta(G,AR_EST[k%3],{c[0]}+i*2-20,{c[1]}+l*2-6);arCresce(n,arAgora()-1440*{idade});arPoe(n);k++}}G.world.regen(1)"); j.passa(.5)
                b={'ms':min(j.passa(1) for _ in range(4)),**custo(j)}; res[nome]=b
                if FOTO: j.roda(f"const c=G.gfx.camera,y=G.world.hf.surf({c[0]},{c[1]});c.position.set({c[0]}-15,y+9,{c[1]}-20);c.lookAt({c[0]},y+1,{c[1]}+4)"); j.foto(f'{FOTO}/peso_{n}_{nome.split()[1]}.png',ui=False)
            print(f'   {n}: sem nada {a}'); [print(f'   {n}: {k} {v}') for k,v in res.items()]
            certo(all(v['ms']<a['ms']*1.35+.5 for v in res.values()),f'{n}: 300 mudas não pesam no passo'); certo(all(v['chamadas']<=a['chamadas']+60 for v in res.values()),f'{n}: 300 mudas somam poucas chamadas'); certo(not j.erros,f'{n} sem erros',j.erros[:3])
so=[x[5:] for x in sys.argv if x.startswith('--so=')]
for f in (ilha,niveis,save_velho,antigos,celular,peso):
    if not so or f.__name__ in so: print(f.__name__); f()
fim('arvores')
