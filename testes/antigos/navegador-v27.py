"""Testes ponta a ponta e capturas reais. Execute de dentro da raiz do repositório.
Não são testes de hardware móvel real; usam emulação de viewport/toque Playwright.
"""
import argparse, contextlib, functools, json, os, pathlib, sys, tempfile, threading, traceback, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--chromium',default=os.environ.get('ARTEZAO_CHROMIUM'));parser.add_argument('--screenshots',default='testes/prints-v27');parser.add_argument('--relatorio',default='testes/resultado_navegador_v27.json');parser.add_argument('--engine',choices=['chromium','webkit'],default='chromium');args=parser.parse_args()
prints=ROOT/args.screenshots;prints.mkdir(parents=True,exist_ok=True);report={'engine':args.engine,'escopo':'Emulação de navegador, não aparelho físico. Hospedagem estática em subpasta /artezao/; API local não utilizada.','http':{},'casos':[],'erros':[],'prints':[],'visual':False}
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
def shot(page,nome):
    p=prints/f'{args.engine}-{nome}.png';page.screenshot(path=str(p),animations='disabled');report['prints'].append(str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p))
def clique(page,loc):
    loc.scroll_into_view_if_needed();loc.click(timeout=12000)
def card(page,tipo):return page.locator('#grade-atelies article').filter(has=page.get_by_role('heading',name=tipo,exact=True))
def passo(page,n):expect(page.locator('#of-progresso')).to_have_js_property('value',n,timeout=10000)
def visivel_tela(page,sel):
    r=page.locator(sel).bounding_box();v=page.viewport_size;assert r and r['width']>100 and r['height']>50,(sel,r);assert r['x']>=-2 and r['x']+r['width']<=v['width']+2,(sel,r,v);return r
# Serve exatamente os recursos que o GitHub Pages publicará, com prefixo de repositório.
with tempfile.TemporaryDirectory() as d:
    import shutil
    shutil.copytree(ROOT/'web',pathlib.Path(d)/'artezao')
    srv=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=d));threading.Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_port}/artezao/'
    try:
        for f in ['index.html','artezao.css','js/app.js','js/publicacao-v27.mjs','js/aula-interface-v27.mjs','vendor/three/three.module.min.js','vendor/three/addons/controls/OrbitControls.js','js/reversa-worker-v21.mjs']:
            with urllib.request.urlopen(base+f,timeout=5) as r:
                body=r.read();report['http'][f]={'status':r.status,'mime':r.headers.get_content_type(),'bytes':len(body)}
        with sync_playwright() as pw:
            eng=getattr(pw,args.engine);opts={'headless':True}
            if args.engine=='chromium':
                opts['args']=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
                if args.chromium:opts['executable_path']=args.chromium
            browser=eng.launch(**opts)
            for w,h,mob in [(360,640,True),(390,844,True),(412,915,True),(844,390,True),(1280,800,False)]:
                caso={'viewport':[w,h],'toque_emulado':mob,'ok':False};report['casos'].append(caso)
                ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=mob,is_mobile=mob,device_scale_factor=1)
                page=ctx.new_page();page.on('pageerror',lambda e:report['erros'].append(str(e)))
                page.goto(base,wait_until='domcontentloaded',timeout=15000)
                expect(page.locator('#grade-atelies article')).to_have_count(17,timeout=30000)
                expect(page.locator('#v-atelies')).to_be_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
                shot(page,f'{w}x{h}-01-jogo')
                # Guia: o clique em menu é real e avança. A leitura e pulo não concedem XP.
                clique(page,page.locator('#inicio-guia'));clique(page,page.get_by_role('button',name='Começar guia dos menus',exact=True));expect(page.locator('.az-guia-card')).to_be_visible()
                shot(page,f'{w}x{h}-02-guia')
                if mob:page.locator('#bt-atelies').tap(timeout=12000)
                else:clique(page,page.locator('#bt-atelies'))
                expect(page.locator('.az-guia-card h3')).to_have_text('Academia',timeout=12000)
                clique(page,page.locator('.az-guia-card').get_by_role('button',name='Sair',exact=True));expect(page.locator('.az-guia-card')).to_have_count(0)
                clique(page,page.locator('#inicio-aula'));expect(page.get_by_role('heading',name='Academia Artezão — Modo aula')).to_be_visible(timeout=20000);shot(page,f'{w}x{h}-03-academia')
                clique(page,page.locator('#v-config').get_by_role('button',name='Voltar ao modo jogo'));clique(page,card(page,'Contas').get_by_role('button',name='Aula prática',exact=True));expect(page.locator('#of-cena canvas')).to_be_visible(timeout=30000);expect(page.locator('#of-aula-v23')).to_be_visible();passo(page,0)
                caso['cena_aula']=visivel_tela(page,'#of-cena');shot(page,f'{w}x{h}-04-aula')
                # Controles touch e mouse: gavetas, alternar câmera, zoom, avanço e voltar.
                if mob:
                    page.locator('#of-toggle-op').tap();expect(page.locator('#of-opcoes')).to_be_visible();shot(page,f'{w}x{h}-05-materiais');page.locator('#of-opcoes .fechar-gaveta').tap();expect(page.locator('#of-opcoes')).to_be_hidden()
                    page.locator('#of-toggle-lado').tap();expect(page.locator('#of-lado')).to_be_visible();page.locator('#of-lado .fechar-gaveta').tap();expect(page.locator('#of-lado')).to_be_hidden()
                clique(page,page.locator('#of-orbita'));expect(page.locator('#of-orbita')).to_have_attribute('aria-pressed','true');clique(page,page.locator('#of-zoom-in'));clique(page,page.locator('#of-orbita'));expect(page.locator('#of-orbita')).to_have_attribute('aria-pressed','false')
                clique(page,page.locator('#of-proximo'));passo(page,1);clique(page,page.locator('#of-voltar'));passo(page,0);clique(page,page.locator('#of-proximo'));passo(page,1)
                clique(page,page.locator('#bt-casa'));clique(page,card(page,'Contas').get_by_role('button',name='Criação livre',exact=True));expect(page.locator('#of-aula-v23')).to_be_hidden();expect(page.locator('#of-contagem')).to_contain_text('Jogo livre');passo(page,0);caso['cena_jogo']=visivel_tela(page,'#of-cena');shot(page,f'{w}x{h}-06-criacao')
                clique(page,page.locator('#of-proximo'));passo(page,1)
                if mob:page.locator('#of-toggle-lado').tap()
                clique(page,page.locator('#of-salvar'));expect(page.locator('#aviso')).to_contain_text('salvos',timeout=15000)
                assert page.evaluate("JSON.parse(localStorage.getItem('az-local-projetos')||'[]').some(p=>p.tipo==='Contas'&&!p.config.aula&&p.passo===1)")
                page.reload(wait_until='domcontentloaded');expect(page.locator('#grade-atelies article')).to_have_count(17,timeout=30000)
                clique(page,page.locator('#inicio-galeria'));expect(page.get_by_role('heading',name='Minha galeria')).to_be_visible();expect(page.get_by_role('button',name='Continuar / editar').first).to_be_visible();shot(page,f'{w}x{h}-07-galeria')
                with page.expect_popup(timeout=15000) as p:clique(page,page.get_by_role('button',name='Imprimir manual leve').first)
                popup=p.value;expect(popup.get_by_role('heading',name='Passo a passo')).to_be_visible();shot(popup,f'{w}x{h}-08-manual');popup.close()
                caso['ok']=True;ctx.close()
            browser.close()
        report['visual']=all(c['ok'] for c in report['casos']) and len(report['casos'])==5 and not report['erros']
    except Exception as e:
        report['bloqueio_ou_falha']=str(e);report['traceback']=type(e).__name__
    finally:
        srv.shutdown();srv.server_close();rp=ROOT/args.relatorio;rp.parent.mkdir(parents=True,exist_ok=True);rp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');print(json.dumps(report,ensure_ascii=False,indent=2))
sys.exit(0 if report['visual'] else 1)
