"""Dois navegadores na mesma sala, no servidor LOCAL. Antes: cd servidor && npm ci && npx wrangler dev --local --port 8787 (sem isso o teste pula).
Usa a interface de verdade: criar mundo, abrir sala, entrar com o código. Nunca fala com o servidor publicado."""
import urllib.request,functools,http.server,threading
from comum import *
from joga import Q,sync_playwright
try: urllib.request.build_opener(urllib.request.ProxyHandler({})).open('http://127.0.0.1:8787/',timeout=2).read()
except Exception: pula('online','servidor local fora do ar'); fim('online')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(R/PASTA))); threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html?servidor=ws://127.0.0.1:8787'
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    erros=[]
    def pag():
        c=b.new_context(viewport={'width':640,'height':400}); c.route(lambda u:'127.0.0.1' not in u,lambda r:r.abort()); c.add_init_script("try{localStorage.setItem('sc_graficos','baixo')}catch(e){}")
        p=c.new_page(); p.set_default_timeout(90000); p.on('pageerror',lambda e:erros.append(str(e)[:300])); p.on('console',lambda m:erros.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None); p.goto(U); return p
    ev=lambda p,js:p.evaluate("(c)=>window.__e('(()=>{const G=game;'+c+'\\n})()')",js)
    for mapa in ('ilha','vale'):
        a=pag(); a.click('[data-a="online"]'); a.click('[data-a="abrir"]'); a.click(f'.mapcard[data-m="{mapa}"]'); a.click('[data-a="go"]')
        a.fill('#pn','Dono'); a.click('[data-a="go"]')
        a.wait_for_function("()=>window.__net.vivo&&window.__game()"); cod=a.evaluate('window.__net.codigo'); certo(ev(a,'return G.world.cfg.id')==mapa,f'{mapa}: dono no mapa certo')
        # o dono vai para longe da praia, com uma arma nova na mao
        ev(a,"const p=G.player,hf=G.world.hf;if(hf.ilha){p.x=-20;p.z=450;p.y=hf.H(-20,450)}p.inv.slots.fill(null);p.inv.add('espada_aco',1);p.hotbar=0;p.syncHeld()"); a.wait_for_timeout(1500)
        # guarda o que passa no fio
        a.evaluate("()=>{const N=window.__net,m=N.manda;window.__fio=[];N.manda=function(d,p){window.__fio.push(JSON.stringify(d));return m.call(this,d,p)}}")
        c=pag(); c.click('[data-a="online"]'); c.fill('#ncod',cod); c.click('.net-in button'); c.fill('#pn','Amigo'); c.click('[data-a="go"]')
        c.wait_for_function("()=>window.__net.vivo&&window.__game()"); c.wait_for_timeout(2500)
        certo(ev(c,'return G.world.cfg.id')==mapa,f'{mapa}: convidado entra no mapa do dono',ev(c,'return G.world.cfg.id'))
        d=ev(c,"const o=[...NET.outros.values()][0],p=G.player;return o&&o.ch?[Math.hypot(o.x-p.x,o.z-p.z),o.ch.held,o.ch.root.position.y-G.world.hf.H(o.x,o.z),o.ch.root.scale.y]:null")
        certo(d and d[0]<45,f'{mapa}: convidado nasce perto do dono',d); certo(d and d[1]=='espada_aco',f'{mapa}: vê a arma nova na mão do outro',d); certo(d and abs(d[2])<.3,f'{mapa}: o outro pisa no chão',d)
        # golpe do dono aparece; mensagens com o mesmo formato
        ev(a,"G.combat.attack(null)"); c.wait_for_timeout(1200); certo(ev(c,"return [...NET.outros.values()][0].golpes")>0,f'{mapa}: golpe chega no outro')
        fio=[json.loads(x) for x in a.evaluate('window.__fio')]; es=[m for m in fio if m['k']=='e']; certo(set(m['k'] for m in fio)<={'e','look','mundo','c','quem'} and es and all(len(v)==9 for m in es for v in m['j'].values()) and set(es[-1])=={'k','t','day','j'},f'{mapa}: mensagens no formato de antes',es[-1:] )
        hs=[ev(x,'return G.t*24') for x in (a,c)]; certo(abs(hs[0]-hs[1])<.1,f'{mapa}: mesmo horário',hs)
        # conversa
        ev(c,"NET.manda({k:'c',x:'oi!'})"); a.wait_for_timeout(600); certo('oi!' in a.evaluate("document.querySelector('#net').textContent"),f'{mapa}: chat chega')
        a.context.close(); c.context.close()
    certo(not erros,'zero erros',erros[:4]); b.close()
fim('online')
