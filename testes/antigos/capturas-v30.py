"""Capturas do frontend real em DOM isolado; não certificam WebGL/navegação normal/dispositivo físico."""
from pathlib import Path
import json,mimetypes,math
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];web=root/'web';out=root/'docs/prints/atuais-v30';out.mkdir(parents=True,exist_ok=True)
html=(web/'index.html').read_text().replace('<head>','<head><base href="https://artezao.test/">',1)
report={'escopo':'DOM isolado Chromium com toque emulado e armazenamento em memória. Projeção alternativa, sem validação de WebGL.','casos':[],'erros':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(1440,900),(390,844),(844,390)]:
  mobile=w<1000;p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
  p.on('pageerror',lambda e:report['erros'].append(str(e)))
  def route(r):
   q=web/urlparse(r.request.url).path.lstrip('/')
   if q.is_file():r.fulfill(body=q.read_bytes(),content_type='text/javascript' if q.suffix in ['.js','.mjs'] else mimetypes.guess_type(q.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
   else:r.fulfill(status=404,body='not found',headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://artezao.test/**',route)
  p.evaluate('''() => {const make=()=>{let data=new Map();return {getItem:k=>data.has(String(k))?data.get(String(k)):null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>Array.from(data.keys())[i]??null,get length(){return data.size}}};Object.defineProperty(window,'localStorage',{value:make(),configurable:true});Object.defineProperty(window,'sessionStorage',{value:make(),configurable:true});}''')
  p.set_content(html,wait_until='domcontentloaded',timeout=10000);p.wait_for_selector('#grade-atelies article',timeout=10000)
  def shot(name):
   f=f'{w}x{h}-{name}.png';p.screenshot(path=str(out/f),timeout=10000);return f
  def press(x,y):
   if mobile:
    cdp=p.context.new_cdp_session(p);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
   else:p.mouse.click(x,y)
  for t,slug in [('Costura','costura'),('Tricô','trico'),('Tranças','trancas'),('Tecelagem','tecelagem'),('Cerâmica','ceramica'),('Contas','contas'),('Tie-dye','tie-dye')]:
   c={'tela':[w,h],'atelie':t,'ok':False};report['casos'].append(c)
   try:
    if not p.locator('#v-atelies').is_visible():p.locator('#bt-casa').click(timeout=4000)
    p.locator('#grade-atelies article').filter(has=p.get_by_role('heading',name=t,exact=True)).get_by_role('button',name='Criação livre',exact=True).click(timeout=5000)
    p.wait_for_selector('#of-cena canvas',timeout=5000);p.locator('#of-direto-v29').click(timeout=4000);p.wait_for_selector('.direto-v29');p.wait_for_timeout(300)
    c['modo']=p.locator('#of-cena').get_attribute('data-renderizador') or 'webgl'
    if t=='Tricô':p.get_by_role('button',name='Tricô',exact=True).click(timeout=3000)
    if t=='Tranças':p.get_by_role('button',name='Cruzar direita',exact=True).click(timeout=3000)
    if t=='Tecelagem':p.get_by_role('button',name='Por baixo',exact=True).click(timeout=3000)
    if t=='Contas':p.get_by_role('button',name='Pingentes',exact=True).click(timeout=3000);p.get_by_role('button',name='Fecho',exact=True).click(timeout=3000)
    if t=='Tie-dye':p.get_by_role('button',name='Selecionar cor 2',exact=True).click(timeout=3000);p.get_by_role('button',name='Banho parcial',exact=True).click(timeout=3000)
    if t=='Cerâmica':p.get_by_role('button',name='Vaso oco / volume',exact=True).click(timeout=3000);p.wait_for_timeout(250)
    box=p.locator('#of-cena canvas').bounding_box();dist=float(p.locator('.direto-v29').get_attribute('data-distancia'));px=box['height']/(2*math.tan(math.radians(19))*dist)
    wx,wy={'Costura':(0,0),'Tricô':(-2.52,2.7),'Tranças':(0,3.85),'Tecelagem':(-2.52,2.52),'Cerâmica':(2.95,0),'Contas':(4,0),'Tie-dye':(1.6*math.cos(.2),1.6*math.sin(.2))}[t]
    x=box['x']+box['width']/2+wx*px;y=box['y']+box['height']/2-wy*px
    press(x,y);p.wait_for_timeout(350);c['alteracoes']=int(p.locator('.direto-v29').get_attribute('data-alteracoes'));c['print']=shot(slug+'-direto');assert c['alteracoes']>0,'Sem edição'
    p.get_by_role('button',name='Desfazer',exact=True).click(timeout=3000);p.get_by_role('button',name='Refazer',exact=True).click(timeout=3000);p.get_by_role('button',name='Usar receita',exact=True).click(timeout=4000);p.wait_for_selector('.direto-v29',state='detached',timeout=5000);assert p.locator('#of-progresso').evaluate('(e)=>e.value')==0
    c['ok']=True
    if t in ['Costura','Tricô']:
     if mobile:p.locator('#of-toggle-op').click(timeout=3000)
     if t=='Costura':
      btn=p.get_by_role('button',name='Simular união dos painéis',exact=True);btn.click(timeout=5000);btn.scroll_into_view_if_needed();p.wait_for_timeout(300);c['print_lab']=shot('costura-tensao')
     else:
      cv=p.locator('canvas[aria-label="Treino de dois polegares"]');cv.scroll_into_view_if_needed();p.wait_for_timeout(200);box=cv.bounding_box()
      if mobile:
       cdp=p.context.new_cdp_session(p);pts=[{'x':box['x']+box['width']*x,'y':box['y']+box['height']*.5,'id':i} for i,x in enumerate([.25,.75])];cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pts});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach();c['dois_dedos']=int(cv.get_attribute('data-passo'));assert c['dois_dedos']>0,'Dois dedos sem progresso'
      c['print_lab']=shot('trico-dois-polegares')
   except Exception as e:c['ok']=False;c['erro']=str(e)[:450]
   print(w,h,t,c['ok'],c.get('erro',''),flush=True)
  p.close()
 b.close()
report['aprovados']=sum(c['ok'] for c in report['casos']);(root/'testes/resultado_v30_capturas.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('TOTAL',report['aprovados'],len(report['casos']),report['erros'])
