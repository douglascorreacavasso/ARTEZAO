from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import mimetypes,json,math
root=Path(__file__).resolve().parents[1];out=root/'docs/prints/atuais-v38';out.mkdir(exist_ok=True,parents=True)
res=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  def route(r):
   q=root/urlparse(r.request.url).path.removeprefix('/artezao/');q=q/'index.html' if q.is_dir() else q
   if q.is_file():r.fulfill(body=q.read_bytes(),content_type='text/javascript' if q.suffix in ['.js','.mjs'] else mimetypes.guess_type(q.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
   else:r.fulfill(status=404,body='not found',headers={'Access-Control-Allow-Origin':'*'})
  p.route('https://artezao.test/**',route)
  p.evaluate('''() => {const make=()=>{let data=new Map();return {getItem:k=>data.has(String(k))?data.get(String(k)):null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>Array.from(data.keys())[i]??null,get length(){return data.size}}};Object.defineProperty(window,'localStorage',{value:make(),configurable:true});Object.defineProperty(window,'sessionStorage',{value:make(),configurable:true});}''')
  mobile=w<500;cdp=p.context.new_cdp_session(p) if mobile else None
  def gesture(points):
   if cdp:
    for i,(x,y) in enumerate(points):cdp.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':x,'y':y,'id':1}]});p.wait_for_timeout(25)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   else:
    p.mouse.move(*points[0]);p.mouse.down()
    for pt in points[1:]:p.mouse.move(*pt);p.wait_for_timeout(25)
    p.mouse.up()
  def tap(x,y):
   if cdp:p.touchscreen.tap(x,y)
   else:p.mouse.click(x,y)
  def press(t,next):
   p.get_by_role('button',name='✓ '+t,exact=True).click();p.wait_for_function(f'document.querySelector(".tie-cena").dataset.mode==="{next}"',timeout=5000);p.wait_for_timeout(180);assert p.locator('.tie-cena').get_attribute('data-camera')==('apresentacao' if next=='reveal' else 'superior')
  def shot(n):p.screenshot(path=str(out/f'{w}x{h}-{n}.png'))
  try:
   p.set_content((root/'index.html').read_text().replace('<base href="./web/">','<base href="https://artezao.test/artezao/web/">'),wait_until='domcontentloaded',timeout=10000)
   p.wait_for_function('document.querySelectorAll("#grade-atelies img").length===17 && Array.from(document.querySelectorAll("#grade-atelies img")).every(x=>x.complete&&x.naturalWidth>0)',timeout=10000)
   p.locator('#splash-v35').wait_for(state='hidden',timeout=6000)
   p.locator('#grade-atelies article').filter(has=p.get_by_role('heading',name='Tie-dye',exact=True)).get_by_role('button',name='Criação livre',exact=True).click();p.wait_for_selector('.tie-roupas button');assert p.locator('.tie-roupas button').count()==26;shot('roupas')
   p.locator('.tie-roupas button').first.click();c=p.locator('.tie-cena canvas');c.wait_for();p.wait_for_timeout(400);c.scroll_into_view_if_needed();bb=c.bounding_box();cx=bb['x']+bb['width']/2;cy=bb['y']+bb['height']/2;radius=min(bb['height'],bb['width'])*.08
   shot('mesa');gesture([(cx+radius*math.cos(i*.25),cy+radius*math.sin(i*.25)) for i in range(28)]);p.wait_for_timeout(300)
   f=float(p.locator('.tie-cena').get_attribute('data-fold'));assert f>=.65,('fold',f);assert p.locator('.tie-cena').get_attribute('data-safe')=='true';press('Enrolado','tie');shot('enrolado')
   # pointer line crosses the actual centered garment, two distinct paths.
   bb=c.bounding_box();cx=bb['x']+bb['width']/2;cy=bb['y']+bb['height']/2;radius=min(bb['height'],bb['width'])*.20
   for a in [0,math.pi/2]:gesture([(cx+(2*i/8-1)*radius*math.cos(a),cy+(2*i/8-1)*radius*math.sin(a)) for i in range(9)])
   n=int(p.locator('.tie-cena').get_attribute('data-ties'));assert n>=1,('ties',n);shot('amarrado');press('Fios prontos','paint');
   p.locator('.tie-bisnaga').nth(2).click();bb=c.bounding_box();cx=bb['x']+bb['width']/2;cy=bb['y']+bb['height']/2
   gesture([(cx+8*math.sin(i),cy+8*math.cos(i)) for i in range(18)]);p.wait_for_timeout(650);shot('tintas');press('Tintas prontas','rinse');shot('enxague');press('Simular enxágue','cut');
   for i in range(n):
    before=int(p.locator('.tie-cena').get_attribute('data-ties'));bb=c.bounding_box();cx=bb['x']+bb['width']/2;cy=bb['y']+bb['height']/2
    for x,y in [(cx,cy),(cx,cy-20),(cx+20,cy),(cx-20,cy),(cx,cy+20),(cx-35,cy),(cx+35,cy),(cx,cy-35),(cx,cy+35)]:
     tap(x,y);p.wait_for_timeout(150)
     if int(p.locator('.tie-cena').get_attribute('data-ties'))<before:break
    assert int(p.locator('.tie-cena').get_attribute('data-ties'))<before,('cut',before)
    p.wait_for_timeout(900)
   shot('cortado');press('Fios cortados','unfold');bb=c.bounding_box();cx=bb['x']+bb['width']/2;cy=bb['y']+bb['height']/2;radius=min(bb['height'],bb['width'])*.06
   gesture([(cx+radius*math.cos(-i*.25),cy+radius*math.sin(-i*.25)) for i in range(28)]);p.wait_for_timeout(250);assert float(p.locator('.tie-cena').get_attribute('data-fold'))<.04;press('Peça aberta','reveal');shot('finalizado');p.get_by_role('button',name='Girar 360°').click();p.wait_for_timeout(1700);shot('giro');p.get_by_role('button',name='Pausar giro').click();p.get_by_role('button',name='Salvar criação',exact=True).click();p.wait_for_timeout(400)
   ops=p.evaluate('JSON.parse(localStorage.getItem("az-local-projetos"))[0].config.v35.operacoes');assert {"enrolar","amarrar","tingir","enxaguar","cortar","desenrolar"}<=set(x['acao'] for x in ops);render=p.locator('.tie-nota').inner_text();p.get_by_role('button',name='Próxima peça').click();assert p.locator('.tie-roupas').is_visible();p.locator('.tie-roupas button').nth(5).click();p.wait_for_timeout(200);assert p.locator('.tie-cena').get_attribute('data-mode')=='fold';assert p.locator('.tie-cena').get_attribute('data-fold')=='0.000';res.append({'viewport':[w,h],'mode':render,'flow':'ok','ops':len(ops),'ties':n,'touch':mobile,'errors':errs,'next':True})
  except Exception as e:res.append({'viewport':[w,h],'error':str(e),'errors':errs});shot('falha')
  p.close()
 b.close()
print(json.dumps(res,ensure_ascii=False,indent=2));(root/'tests/resultado_v38_browser.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
