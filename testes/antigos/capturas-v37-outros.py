"""Capturas do frontend real em DOM isolado; não certificam WebGL/navegação normal/dispositivo físico."""
from pathlib import Path
import json,mimetypes,math
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];web=root/'web';out=root/'docs/prints/atuais-v37';out.mkdir(parents=True,exist_ok=True)
html=(web/'index.html').read_text().replace('<head>','<head><base href="https://artezao.test/">',1)
report={'escopo':'DOM isolado Chromium com toque emulado e armazenamento em memória. Projeção alternativa, sem validação de WebGL.','casos':[],'erros':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(1440,900),(390,844)]:
  mobile=w<1000;p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
  p.on('pageerror',lambda e:report['erros'].append(str(e)))
  def route(r):
   q=web/urlparse(r.request.url).path.lstrip('/')
   if q.is_file():r.fulfill(body=q.read_bytes(),content_type='text/javascript' if q.suffix in ['.js','.mjs'] else mimetypes.guess_type(q.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
   else:r.fulfill(status=404,body='not found',headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://artezao.test/**',route)
  p.evaluate('''() => {const make=()=>{let data=new Map();return {getItem:k=>data.has(String(k))?data.get(String(k)):null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>Array.from(data.keys())[i]??null,get length(){return data.size}}};Object.defineProperty(window,'localStorage',{value:make(),configurable:true});Object.defineProperty(window,'sessionStorage',{value:make(),configurable:true});}''')
  p.set_content(html,wait_until='domcontentloaded',timeout=10000);p.wait_for_selector('#grade-atelies article',timeout=10000);p.locator('#splash-v35').wait_for(state='hidden',timeout=6000)
  def shot(name):
   f=f'{w}x{h}-{name}.png';p.screenshot(path=str(out/f),timeout=10000);return f
  def press(x,y):
   if mobile:
    cdp=p.context.new_cdp_session(p);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:p.mouse.click(x,y)
  for t,slug in [(t,str(i)) for i,t in enumerate(['Tranças','Macramê','Tricô','Contas','Arame','Filtro dos sonhos','Crochê','Cerâmica','Torno','Costura','String art','Bordado','Tecelagem','Mosaico','Wire wrapping','Amigurumi'])]:
   c={'tela':[w,h],'atelie':t,'ok':False};report['casos'].append(c)
   try:
    if not p.locator('#v-atelies').is_visible():p.locator('#bt-casa').click(timeout=4000)
    p.locator('#grade-atelies article').filter(has=p.get_by_role('heading',name=t,exact=True)).get_by_role('button',name='Criação livre',exact=True).click(timeout=5000)
    p.wait_for_selector('#of-cena canvas',timeout=5000);assert p.locator('#of-guia-jogo-v37').is_visible();assert p.locator('#of-guia-jogo-v37 strong').inner_text().startswith('Passo 1');assert p.locator('#of-cena').get_attribute('data-bancada-v36')==t
    p.locator('#of-direto-v29').click(timeout=4000);p.wait_for_selector('.direto-v29');p.wait_for_timeout(120)
    c['modo']=p.locator('#of-cena').get_attribute('data-renderizador') or 'webgl'
    if t in ['Cerâmica','Torno','Crochê','Costura','Mosaico']:c['print']=shot(slug+'-direto')
    p.get_by_role('button',name='Cancelar',exact=True).click(timeout=3000);p.wait_for_selector('.direto-v29',state='detached',timeout=5000)
    c['ok']=True
   except Exception as e:c['ok']=False;c['erro']=str(e)[:450]
   print(w,h,t,c['ok'],c.get('erro',''),flush=True)
  p.close()
 b.close()
report['aprovados']=sum(c['ok'] for c in report['casos']);(root/'testes/resultado_v37_outros.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('TOTAL',report['aprovados'],len(report['casos']),report['erros'])
