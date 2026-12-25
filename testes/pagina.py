"""A pasta publicar/ (sem --teste) pela interface de verdade: página inicial, mapa, personagem, ilha, andar, colher, menus, salvar e continuar."""
import functools,http.server,threading
from comum import *
from joga import Q,sync_playwright
P=R/'publicar'
if not P.exists(): pula('pagina','rode ferramentas/publica.sh antes'); fim('pagina')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(P))); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for nivel in ('baixo','medio'):
        erros=[]; faltou=[]; c=b.new_context(viewport={'width':1280,'height':720}); c.route(lambda u:'127.0.0.1' not in u,lambda r:r.abort()); c.add_init_script(f"try{{if(!localStorage.getItem('sc_graficos'))localStorage.setItem('sc_graficos','{nivel}')}}catch(e){{}}")
        p=c.new_page(); p.set_default_timeout(60000); p.on('pageerror',lambda e:erros.append(str(e)[:300])); p.on('console',lambda m:erros.append(m.text[:300]) if m.type=='error' and 'ERR_FAILED' not in m.text else None); p.on('response',lambda r:faltou.append(r.url) if r.status>=400 and 'favicon' not in r.url else None)
        p.goto(f'http://127.0.0.1:{srv.server_port}/'); certo(p.evaluate("typeof window.__e")=='undefined',f'{nivel}: sem porta de teste')
        if '--fotos' in sys.argv: p.wait_for_timeout(500); p.screenshot(path=f'/tmp/pag_{nivel}_1.png')
        p.click('[data-a="new"]'); certo(p.locator('.mapcard').first.get_attribute('data-m')=='ilha',f'{nivel}: a ilha é o primeiro mapa'); p.click('.mapcard[data-m="ilha"]')
        if '--fotos' in sys.argv: p.wait_for_timeout(300); p.screenshot(path=f'/tmp/pag_{nivel}_2.png')
        p.click('.sbox [data-a="go"]'); p.fill('#pn','Gu'); p.click('[data-v="longo"]'); t=time.time(); p.click('[data-a="go"]')
        p.wait_for_function("()=>window.__game()&&document.querySelector('.screen.hidden')"); t=time.time()-t; certo(t<(5 if nivel=='medio' else 4),f'{nivel}: ilha carrega em {t:.1f} s')
        p.wait_for_timeout(1500); a=p.evaluate("[__game().player.x,__game().player.z,__game().world.cfg.id,__game().player.name]"); certo(a[2:]==['ilha','Gu'],f'{nivel}: entrou na ilha',a)
        p.keyboard.down('KeyW'); p.wait_for_timeout(2500); p.keyboard.up('KeyW'); z=p.evaluate("[__game().player.x,__game().player.z]"); certo(abs(z[0]-a[0])+abs(z[1]-a[1])>1,f'{nivel}: anda com W',(a,z))
        for k,sel in (('Tab','.panel:not(.hidden)'),('KeyC','.panel:not(.hidden)'),('KeyB','.panel:not(.hidden) .ms-req'),('KeyJ','.aj-passos')):
            p.keyboard.press(k); p.wait_for_timeout(500); certo(p.locator(sel).count()>0,f'{nivel}: {k} abre'); 
            if '--fotos' in sys.argv: p.screenshot(path=f'/tmp/pag_{nivel}_{k}.png')
            p.keyboard.press(k); p.wait_for_timeout(200)
        p.wait_for_timeout(500); p.keyboard.press('Escape'); p.wait_for_selector('.screen:not(.hidden) [data-a="q"]'); p.click('[data-a="q"]'); p.wait_for_selector('[data-a="cont"]'); p.click('[data-a="cont"]'); p.wait_for_function("()=>window.__game()&&!window.__game().stopped&&document.querySelector('.screen.hidden')"); p.wait_for_timeout(1200)
        y=p.evaluate("[__game().player.x,__game().player.z]"); certo(abs(y[0]-z[0])+abs(y[1]-z[1])<3,f'{nivel}: continua de onde parou',(z,y))
        certo(not erros and not faltou,f'{nivel}: zero erros',erros[:3]+faltou[:3]); c.close()
    b.close()
fim('pagina')
