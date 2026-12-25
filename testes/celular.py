"""Toque: munição, abrir mesa, janela esconde os controles, golpes montado, descer com E e mergulho so nos bichos da agua."""
from comum import *
def toca(j,act,seg=.1):
    j.p.evaluate("(a)=>document.querySelector(`#touch-ui [data-act=${a}]`).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5,pointerType:'touch'}))",act); j.passa(seg)
    r=j.e("[...G.input.keys]"); j.roda("dispatchEvent(new PointerEvent('pointerup',{pointerId:5}))"); j.passa(.15); return r
ve=lambda j,s:j.p.locator(s).first.is_visible()
FOTO='--fotos' in sys.argv
with abre('vale','baixo',tela=(812,375),celular=True) as j:
    if not j.e('typeof AJ!=="undefined"'): pula('celular','ramo ajudante nao esta nesta montagem'); fim('celular')
    j.passa(4); j.roda('G.player.inv.slots[0]={id:"arco",qty:1};G.player.inv.add("flecha",5);G.player.inv.add("flecha_sono",5);G.selectHot(0)'); j.passa(.5)
    if j.e('!!G.ms'):
        a=j.e('msMunDe(G.player,"arco")'); j.p.locator('.ms-mun').tap(); j.passa(.2); certo(j.e('msMunDe(G.player,"arco")')!=a,'botao troca a municao')
        j.roda('const p=G.player;G.ms.poe("flecheiro",p.x+1.4,p.y,p.z,-Math.PI/2);p.face=Math.PI/2;'); j.passa(.3); toca(j,'interact')
        certo(j.e('!!RAMOS.janela') and not ve(j,'#tj-look'),'mao abre a mesa e os controles somem')
        j.p.locator('.aj-janela [data-a=x]').first.tap(); j.passa(.2); certo(j.e('!RAMOS.janela') and ve(j,'#touch-ui [data-act=attack]'),'X fecha e os controles voltam')
    else: certo(ve(j,'[data-act=municao]'),'botao Municao aparece com o arco')
    if j.e('typeof DM_MONTA!=="undefined"'):
        for id in j.e('Object.keys(DM_MONTA)'):
            ok=j.roda(f"""const p=G.player,w=G.world;let a=w.animals.find(a=>a.sp.id==='{id}'&&a.hp>0&&!a.pet);if(!a){{if(!SPECIES['{id}'])return false;a=G.mec.newAnimal(SPECIES['{id}'],p.x,p.z)}}
              if(DM_MONTA['{id}'].agua){{let m=1e9;for(let x=-100;x<100;x+=3)for(let z=-100;z<100;z+=3){{const h=w.hf.H(x,z);if(h<m){{m=h;p.x=x;p.z=z}}}}}}
              else{{const q=findSpawn(w.hf,7,(x,z)=>w.spatial.blocked(x,z,1.2));p.x=q.x;p.z=q.z;p.swimming=false}}p.y=w.hf.H(p.x,p.z);a.x=p.x;a.z=p.z;a.y=w.hf.H(a.x,a.z);a.tm=null;a.pet=G.mec.petData(a,{{name:'P',sela:true}});G.mec.refreshPets();G.mec.startRide(a,false);return !!G.mec.mount""")
            if not certo(ok,f'monta {id}'): continue
            j.passa(.4); agua=j.e(f'!!DM_MONTA["{id}"].agua'); certo(ve(j,'[data-act=mergulho]')==agua,f'{id}: mergulho so na agua')
            ic=j.e(f'MB.root.querySelector("[data-act=aim] .ic").innerHTML.trim()===AJ_TOQUE[DM_MONTA["{id}"].esp[0]].trim()||(()=>{{const d=document.createElement("i");d.innerHTML=AJ_TOQUE[DM_MONTA["{id}"].esp[0]];return d.innerHTML===MB.root.querySelector("[data-act=aim] .ic").innerHTML}})()'); certo(ic,f'{id}: icone do especial')
            if FOTO: j.foto(f'/tmp/cel_{id}.png')
            toca(j,'aim'); certo(j.e('G.mec.mount?.dmCdE>0'),f'{id}: especial pelo botao')
            if agua:
                y=j.e('G.mec.mount.dmY??null'); k=toca(j,'mergulho',.6); certo('ControlLeft' in k and j.e('!!G.mec.mount'),f'{id}: mergulha sem descer',(k,y,j.e('G.mec.mount?.dmY??null')))
            j.passa(1.3); toca(j,'dismount'); certo(j.e('!G.mec.mount'),f'{id}: Descer'); j.roda("G.mec.mount&&G.mec.dismount();G.mec.closeMenu?.();const s=G.player.stats;s.hp=s.maxHp"); j.passa(.3)
    certo(not j.erros,'zero erros',j.erros[:3])
fim('celular')
