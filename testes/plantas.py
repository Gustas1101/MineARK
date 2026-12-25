"""Plantas: geometria das culturas, terra, mudas e tocos, ícones e roças das vilas sem cones, em todos os mapas."""
from comum import *
for mapa in mapas():
    nivel='baixo' if mapa=='serra' else 'medio'
    with abre(mapa,nivel) as j:
        if mapa=='vale':
            L=j.roda("""const f=(n,g)=>{const p=g.attributes.position,b=g.boundingBox;return {n,t:p.count/3,ok:[...p.array,...g.attributes.normal.array,...g.attributes.color.array].every(Number.isFinite),
              x:Math.max(-b.min.x,b.max.x,-b.min.z,b.max.z),y0:b.min.y,y1:b.max.y}};
              const L=[];for(const c of PL_CULTURAS)for(let e=0;e<4;e++)L.push(f(c+e,plGeo(c,e)));L.push(f('canteiro',plCanteiro()));
              for(const s of ['tropical','emergente','palmeira'])L.push(f('muda '+s,plMuda(s)),f('toco '+s,plToco(s)));return L""")
            certo(all(g['ok'] for g in L),'geometria sem número inválido')
            certo(all(g['t']<=280 for g in L),'até 280 triângulos por planta',[(g['n'],g['t']) for g in L if g['t']>280])
            certo(all(g['x']<=(.75 if g['n'][:-1] in('milho','mandioca') else .66) for g in L if 'toco' not in g['n']),'cabe no canteiro (folha alta pode passar um pouco)',[(g['n'],g['x']) for g in L if g['x']>.66])
            alt=[[g['y1'] for g in L[i*4:i*4+4]] for i in range(5)]
            certo(all(a[0]<a[1]<a[2] for a in alt),'cada estágio é mais alto que o anterior',alt)
            certo(j.e("plGeo('milho',3)===plGeo('milho',3)&&plMat()===plMat()"),'geometria e material reaproveitados')
            certo(j.e("""["muda_tropical","muda_emergente","muda_palmeira",...PL_CULTURAS.flatMap(c=>["semente_"+c,c,c==="milho"?"milho_assado":c+"_assada"])].filter(k=>!ICON[k]?.startsWith("<svg")||ICON[k].includes("undefined")).length""")==0,'18 ícones')
        r=j.roda("""const o=[];for(const v of G.world.villages)for(const b of v.findAll('roca')){const g=G.villages.bMeshes.get(b);let t=0,n=0;g.traverse(m=>{if(m.isMesh){n++;t+=(m.geometry.index??m.geometry.attributes.position).count/3}});o.push([n,t])}return o""")
        certo(len(r)>=2 and all(n==1 and 4000<t<9000 for n,t in r),f'{mapa}/{nivel}: roças em 1 desenho, menos de 9 mil triângulos',r)
        j.passa(1); j.roda('G.gfx.render()'); certo(not j.erros,f'{mapa} sem erros',j.erros[:2]); print('       ',mapa,r)
fim('plantas')
