"""Save antigo (feito na base, sem `ramos`) carrega inteiro; salvar -> recarregar mantem tudo.
--gera refaz os saves de exemplo em testes/saves/ usando a base pura (dist/base)."""
from comum import *
S=R/'testes/saves'
PETS="G.serialize().mec?.pets?.map(p=>[p.sp??p.id,p.name,!!p.sela])??[]"
def gera():
    import subprocess
    if not (R/'dist/base/assets/game.js').exists(): subprocess.run([sys.executable,str(R/'ferramentas/monta.py'),'dist/base','--teste','--so','base'],check=True)
    for m in mapas('dist/base'):
        with abre(m,pasta='dist/base') as j:
            j.passa(1)
            d=j.roda("""const p=G.player,w=G.world;for(const [i,q] of [['madeira',50],['pedra',40],['corda',5],['arco',1],['flecha',30],['machado',1],['carne_seca',4],['sela',1]])p.inv.add(i,q);p.wallet.conchas=37;G.day=6;
              p.inv.slots.find(s=>s?.id==='machado').dur=55;
              const x=Math.round(p.x),z=Math.round(p.z),y=w.hf.H(x,z)+.6;G.build.bs.add('fund','madeira',x,y,z,0);G.build.bs.add('parede','madeira',x,y,z+1.5,0);G.build.bs.add('teto','pedra',x,y+3,z,0);G.build.bs.recompute();
              G.world.addPB('fogueira',x+6,z+3,0);
              let n=0;for(const a of w.animals){if(n<3&&G.mec.T(a)&&!a.pet&&a.hp>0){a.x=x+4+n*2;a.z=z+4;a.pet=G.mec.petData(a,{name:'Pet'+(++n),eff:1,hx:a.x,hz:a.z,sela:n==1,orig:a.group>=0?a.id:-1})}}
              G.mec.refreshPets();return G.serialize()""")
            assert not j.erros,j.erros; S.mkdir(exist_ok=True); (S/f'antigo_{m}.json').write_text(json.dumps(d)); print('gerei',m,len(d['build']['p']),'pecas',len(d.get('mec',{}).get('pets',[])),'pets')
def igual(a,b,tol=.6,c=''):
    "diferencas entre dois JSON, com folga nos numeros"
    if isinstance(a,(int,float)) and isinstance(b,(int,float)) and not isinstance(a,bool): return [] if abs(a-b)<=tol else [f'{c}: {a} -> {b}']
    if type(a)!=type(b): return [f'{c}: {str(a)[:60]} -> {str(b)[:60]}']
    if isinstance(a,dict): return sum((igual(a.get(k),b.get(k),tol,f'{c}.{k}') for k in sorted(set(a)|set(b))),[])
    if isinstance(a,list): return [f'{c}: tamanho {len(a)} -> {len(b)}'] if len(a)!=len(b) else sum((igual(x,y,tol,f'{c}[{i}]') for i,(x,y) in enumerate(zip(a,b))),[])
    return [] if a==b else [f'{c}: {a} -> {b}']
if '--gera' in sys.argv: gera(); sys.exit()
arqs=sorted(S.glob('antigo_*.json')); certo(bool(arqs),'ha saves de exemplo')
for f in arqs:
    d=json.loads(f.read_text()); m=d['map']; print(m)
    with abre(m,save=d) as j:
        n=j.e('G.serialize()')
        for k in ('map','day','name'): certo(n[k]==d[k],f'{m}: {k}',(d[k],n[k]))
        certo(not igual(d['player']['inv'],n['player']['inv'][:len(d['player']['inv'])]),f'{m}: inventario antigo',igual(d['player']['inv'],n['player']['inv'][:len(d['player']['inv'])])[:3])
        certo(n['player']['conchas']==d['player']['conchas'],f'{m}: conchas')
        certo(abs(n['player']['x']-d['player']['x'])+abs(n['player']['z']-d['player']['z'])<1,f'{m}: posicao')
        certo(len(n['build']['p'])==len(d['build']['p']),f'{m}: construcoes',(len(d['build']['p']),len(n['build']['p'])))
        certo(len(n['pbs'])==len(d['pbs']),f'{m}: fogueiras e cabanas')
        a,b=[[(p.get('name'),bool(p.get('sela'))) for p in x.get('mec',{}).get('pets',[])] for x in (d,n)]; certo(a==b and len(a)>0,f'{m}: pets',(a,b))
        j.passa(3)
        # estado novo: itens dos ramos com desgaste
        j.roda("for(const [i,q] of [['dardo_sono',12],['minerio_ferro',7],['picareta_bronze',1],['armadura_ferro',1]])if(ITEMS[i])G.player.inv.add(i,q);const s=G.player.inv.slots.find(s=>s?.id==='picareta_bronze');if(s)s.dur=99;RAMOS.emit('fabricou','tijolo',1,G);RAMOS.emit('fabricou','bau',1,G)")
        j.passa(1.2); um=j.e('G.serialize()'); certo(not j.erros,f'{m}: carregar save antigo sem erros',j.erros[:3])
    with abre(m,save=um) as j:
        dois=j.e('G.serialize()'); certo(not j.erros,f'{m}: recarregar sem erros',j.erros[:3])
        certo(set(um['ramos'])==set(dois['ramos']),f'{m}: ramos no save',(list(um['ramos']),list(dois['ramos'])))
        for k in ('player','ramos','build','pbs','mec','tips','villages','nodes'):
            q=igual(um.get(k),dois.get(k),c=k); certo(not q,f'{m}: ida e volta de {k}',q[:4])
        j.passa(2); certo(not j.erros,f'{m}: jogar depois de recarregar',j.erros[:3])
        print('   tamanho do save:',len(json.dumps(dois))//1024,'KB')
# partida nova em cada mapa, com mesa trabalhando, bau cheio, bicho domado e rocha gasta
for m in mapas():
    print('partida nova em',m)
    with abre(m) as j:
        j.passa(2)
        gasta=j.roda("""const p=G.player,w=G.world;for(const [i,q] of [['madeira',60],['barro',30],['cipo_sono',3]])p.inv.add(i,q);
          if(G.ms){const a=G.ms.poe('forno_argila',p.x+4,p.y,p.z,0);a.comb={id:'madeira',q:9};G.ms.pede(a,'tijolo',9);const b=G.ms.poe('bau',p.x-4,p.y,p.z,0);b.inv.add('couro',7);b.inv.add('machado',1)}
          const a=w.animals.find(a=>G.mec.T(a)&&a.hp>0&&!a.pet);if(a){a.x=p.x;a.z=p.z+4;a.pet=G.mec.petData(a,{name:'Pet1',hx:a.x,hz:a.z,sela:false,orig:a.group>=0?a.id:-1});G.mec.refreshPets();if(typeof dmBolsa==='function')dmBolsa(a,null)}
          const n=w.nodes.filter(n=>n.amt>=3&&n.type!=='bush').sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];w.harvest(n,2);return [n.x,n.z,n.type]""")
        j.passa(5); um=j.e('G.serialize()'); am=j.roda(f"return Math.round(G.world.nodes.find(n=>Math.hypot(n.x-({gasta[0]}),n.z-({gasta[1]}))<.05).amt)")
    with abre(m,save=um) as j:
        dois=j.e('G.serialize()'); certo(not j.erros,f'{m} nova: recarregar sem erros',j.erros[:3])
        for k in sorted(set(um)|set(dois)):
            if k in ('npcs','regen','t','fog'): continue
            q=igual(um.get(k),dois.get(k),c=k); certo(not q,f'{m} nova: ida e volta de {k}',q[:4])
        j.passa(1); a2=j.roda(f"return Math.round(G.world.nodes.find(n=>n.type==='{gasta[2]}'&&Math.hypot(n.x-({gasta[0]}),n.z-({gasta[1]}))<.05)?.amt??-1)")
        certo(abs(a2-am)<=1,f'{m} nova: {gasta[2]} gasta continua gasta',(am,a2)); certo(not j.erros,f'{m} nova: jogar depois',j.erros[:3])
fim('saves')
