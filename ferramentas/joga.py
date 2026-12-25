"""Robo de teste. Uso em um script seu:
    from joga import Jogo
    with Jogo('dist/meu', mapa='vale', nivel='medio') as j:
        j.e('G.player.inv.add("madeira", 20)')   # roda JS dentro do modulo do jogo; G = partida; enxerga TODAS as classes e consts
        j.passa(2)                                # avanca 2 s de jogo (passos de 1/30), sem desenhar
        j.foto('x.png')                           # desenha um quadro e salva
        print(j.erros)                            # erros do console
Monte antes com --teste. A partida fica com o laco parado: so anda com passa()."""
import sys,threading,http.server,functools,pathlib,json
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
class Jogo:
    def __init__(s,pasta,mapa='vale',nivel='medio',tela=(960,600),save=None,celular=False): s.a=(pasta,mapa,nivel,tela,save,celular)
    def __enter__(s):
        pasta,mapa,nivel,tela,save,cel=s.a; s.erros=[]
        s.srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(R/pasta))); threading.Thread(target=s.srv.serve_forever,daemon=True).start()
        s.pw=sync_playwright().start()
        s.b=s.pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        s.c=s.b.new_context(viewport={'width':tela[0],'height':tela[1]},has_touch=cel,is_mobile=cel)
        s.c.route(lambda u:'127.0.0.1' not in u,lambda r:r.abort())
        s.c.add_init_script(f"try{{localStorage.setItem('sc_graficos',{json.dumps(nivel)})}}catch(e){{}}")
        s.p=s.c.new_page(); s.p.set_default_timeout(180000)
        s.p.on('pageerror',lambda e:s.erros.append('PAGINA '+str(e)[:500]))
        s.p.on('console',lambda m:s.erros.append(m.text[:500]) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
        s.p.goto(f'http://127.0.0.1:{s.srv.server_port}/index.html'); s.p.wait_for_function('()=>!!window.__e')
        s.p.evaluate("""([mapa,save])=>window.__e(`(()=>{Game.prototype.loopReal=null;const m=mapById(${JSON.stringify(mapa)});const t0=performance.now();
          const look=netLook(null);
          menus.hide();game=new Game(canvas,menus,{map:m,name:'Teste',look,save:${JSON.stringify(save)}},()=>{},()=>{});cancelAnimationFrame(game.raf);game.loop=()=>{};window.__carga=performance.now()-t0})()`)""",[mapa,save])
        s.carga=s.p.evaluate('window.__carga'); return s
    def e(s,js):
        "avalia JS no escopo do modulo; G = partida atual. Devolva algo serializavel."
        return s.p.evaluate("(c)=>window.__e('(()=>{const G=game;return ('+c+')})()')",js)
    def roda(s,js):
        "varias instrucoes; use return"
        return s.p.evaluate("(c)=>window.__e('(()=>{const G=game;'+c+'\\n})()')",js)
    def passa(s,seg,dt=1/30): return s.roda(f"const t=performance.now();for(let i=0;i<{int(seg/dt)};i++){{G.step({dt});G.input.endFrame();}}return (performance.now()-t)/{max(1,int(seg/dt))};")
    def foto(s,nome,ui=True):
        s.roda('G.gfx.renderer.shadowMap.needsUpdate=true;G.gfx.render();'); 
        s.p.evaluate("()=>window.__e('game.gfx.canvas').style.outline='0'")
        # desenha e captura no mesmo quadro
        s.p.evaluate("()=>window.__e('(()=>{const c=game.gfx.canvas;let i=document.getElementById(\"__f\");if(!i){i=new Image();i.id=\"__f\";i.style.cssText=\"position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none\";c.after(i)}game.gfx.render();i.src=c.toDataURL(\"image/png\");return 1})()')")
        s.p.wait_for_timeout(60); s.p.screenshot(path=nome)
    def custo(s): return s.roda('G.gfx.render();const r=G.gfx.renderer.info.render;return {triangulos:r.triangles,chamadas:r.calls};')
    def __exit__(s,*a): s.b.close(); s.pw.stop(); s.srv.shutdown()
