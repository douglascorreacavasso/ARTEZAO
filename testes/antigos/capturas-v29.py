"""Renderização real do frontend em DOM isolado. Não é teste de navegação, WebGL ou PWA.
Recursos estáticos servidos pela interceptação do Playwright; armazenamento em memória.
"""
from pathlib import Path
import json,mimetypes,re,time,argparse,math
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; web=root/'web'; out=root/'docs/prints/atuais-v29';out.mkdir(parents=True,exist_ok=True)
parser=argparse.ArgumentParser();parser.add_argument('--chromium',default='/usr/bin/chromium');parser.add_argument('--desktop-only',action='store_true');args=parser.parse_args()
report={'escopo':'DOM isolado em Chromium, arquivos reais; armazenamento em memória; sem validação de navegação ou dispositivo físico.','casos':[],'erros':[]}
html=(web/'index.html').read_text().replace('<head>','<head><base href="https://artezao.test/">',1)
items=['Tie-dye','Tranças','Macramê','Tricô','Contas','Arame','Filtro dos sonhos','Crochê','Cerâmica','Torno','Costura','String art','Bordado','Tecelagem','Mosaico','Wire wrapping','Amigurumi']
slug=lambda t:re.sub(r'[^a-z0-9]+','-',t.lower().replace('ã','a').replace('ê','e').replace('ô','o').replace('â','a').replace('é','e').replace('ç','c')).strip('-')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in ([(1440,900)] if args.desktop_only else [(1440,900),(390,844),(844,390)]):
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
   file=f'{w}x{h}-{name}.png';p.screenshot(path=str(out/file),timeout=10000);return file
  shot('inicio')
  for t in items if w!=844 else ['Tie-dye','Torno','Tricô']:
   case={'tela':[w,h],'atelie':t,'ok':False};report['casos'].append(case)
   try:
    if not p.locator('#v-atelies').is_visible():p.locator('#bt-casa').click(timeout=4000)
    p.locator('#grade-atelies article').filter(has=p.get_by_role('heading',name=t,exact=True)).get_by_role('button',name='Criação livre',exact=True).click(timeout=5000)
    p.wait_for_selector('#of-cena canvas',timeout=5000);p.wait_for_timeout(100)
    if mobile:p.locator('#of-toggle-op').click(timeout=3000)
    p.get_by_role('button',name='Ver peça final (prévia)',exact=True).click(timeout=4000)
    if mobile:p.locator('#of-opcoes .fechar-gaveta').click(timeout=3000)
    p.wait_for_timeout(200);case['modo']=p.locator('#of-cena').get_attribute('data-renderizador') or 'webgl';case['passo']=p.locator('#of-progresso').evaluate('(e)=>e.value');case['total']=p.locator('#of-progresso').evaluate('(e)=>e.max');assert case['passo']==case['total'] and case['total']>0
    box=p.locator('#of-cena').bounding_box();assert box and box['width']>=100 and box['height']>=100,box
    case['print']=shot(slug(t));case['ok']=True
    # três ferramentas comparáveis: execução por gesto e uso da receita, sem XP indevido.
    if t in ['Torno','Cerâmica','Tie-dye','Contas','Mosaico','String art','Bordado'] and w!=844:
     p.locator('#of-direto-v29').click(timeout=4000);p.wait_for_selector('.direto-v29');p.wait_for_timeout(400)
     box=p.locator('#of-cena canvas').bounding_box();x=box['x']+box['width']*.5;y=box['y']+box['height']*.38
     dist=float(p.locator('.direto-v29').get_attribute('data-distancia'));px=box['height']/(2*math.tan(math.radians(19))*dist)
     if t in ['Tie-dye','Contas','Mosaico']:
      p.get_by_role('button',name='Selecionar cor 2').click(timeout=3000)
     wx,wy={'Tie-dye':(1.6*math.cos(.2),1.6*math.sin(.2)),'Contas':(4,0),'Mosaico':(.1,-.1),'String art':(5,0),'Bordado':(0,2),'Torno':(.4,2),'Cerâmica':(.4,2)}[t];x=box['x']+box['width']/2+wx*px;y=box['y']+box['height']/2-wy*px
     before=p.locator('#of-cena canvas').evaluate('(c)=>c.toDataURL()')
     if mobile:
      cdp=p.context.new_cdp_session(p);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+8,'y':y+10}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
     else:p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+10,y+15,steps=5);p.mouse.up()
     p.wait_for_timeout(450);after=p.locator('#of-cena canvas').evaluate('(c)=>c.toDataURL()');case['gesto_alterou_pixels']=before!=after;case['alteracoes']=int(p.locator('.direto-v29').get_attribute('data-alteracoes')); case['print_direto']=shot(slug(t)+'-direto');assert case['alteracoes']>0, 'Nenhuma alteração de estado'
     if t in ['Torno','Cerâmica']:
      p.get_by_role('button',name='Estampa',exact=True).click(timeout=3000);p.wait_for_timeout(200);case['print_acabamento']=shot(slug(t)+'-acabamento')
     p.get_by_role('button',name='Usar receita',exact=True).click(timeout=5000);p.wait_for_selector('.direto-v29',state='detached',timeout=5000);assert p.locator('#of-progresso').evaluate('(e)=>e.value')==0
     case['receita_reiniciada']=True
   except Exception as e:case['ok']=False;case['erro']=str(e)[:600];print('FALHA',w,t,str(e)[:180],flush=True)
   print(w,h,t,case['ok'],case.get('modo'),case.get('gesto_alterou_pixels'),flush=True)
  if w!=844:
   try:
    p.locator('#bt-casa').click(timeout=4000);p.locator('#inicio-aula').click(timeout=4000);p.wait_for_timeout(200);shot('academia');p.locator('#bt-casa').click(timeout=4000);p.locator('#inicio-galeria').click(timeout=4000);p.wait_for_timeout(200);shot('galeria');p.locator('#bt-casa').click(timeout=4000);p.locator('#inicio-guia').click(timeout=4000);p.get_by_role('button',name='Começar guia dos menus',exact=True).click(timeout=4000);p.wait_for_timeout(200);shot('guia')
   except Exception as e:report['erros'].append('Capturas adicionais: '+str(e)[:300])
  p.close()
 b.close()
report['aprovados']=sum(c['ok'] for c in report['casos']);(root/'testes/resultado_v29_capturas.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('TOTAL',report['aprovados'],len(report['casos']),'erros JS',report['erros'])
