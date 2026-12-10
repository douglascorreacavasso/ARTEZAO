from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import mimetypes,json
root=Path(__file__).resolve().parents[1];out=root/'docs/prints/atuais-v35';out.mkdir(exist_ok=True,parents=True)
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
  try:
   p.set_content((root/'index.html').read_text().replace('<base href="./web/">','<base href="https://artezao.test/artezao/web/">'),wait_until='domcontentloaded',timeout=10000)
   p.wait_for_function('document.querySelectorAll("#grade-atelies img").length===17 && Array.from(document.querySelectorAll("#grade-atelies img")).every(x=>x.complete&&x.naturalWidth>0)',timeout=10000)
   p.evaluate('Promise.all(Array.from(document.querySelectorAll("#grade-atelies img"), x=>x.decode()))');p.locator('#splash-v35').wait_for(state='hidden',timeout=6000);p.wait_for_timeout(500);p.screenshot(path=str(out/f'{w}x{h}-vitrine.png'),full_page=True)
   p.locator('#grade-atelies article').filter(has=p.get_by_role('heading',name='Tie-dye',exact=True)).get_by_role('button',name='Criação livre',exact=True).click();p.wait_for_selector('.tie-roupas button');p.screenshot(path=str(out/f'{w}x{h}-roupas.png'))
   p.locator('.tie-roupas button').first.click();p.wait_for_selector('.tie-cena canvas');p.wait_for_timeout(300);p.screenshot(path=str(out/f'{w}x{h}-mesa.png'))
   p.get_by_role('button',name='Enrolar',exact=True).click();p.wait_for_timeout(300);p.get_by_role('button',name='Ir para as tintas →').click();p.wait_for_timeout(200)
   c=p.locator('.tie-cena canvas');bb=c.bounding_box();x=bb['x']+bb['width']*(.34 if w>700 else .5);y=bb['y']+bb['height']*.46
   
   if w<500:p.touchscreen.tap(x,y)
   else:p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+15,y+5,steps=3);p.mouse.up()
   p.wait_for_timeout(450)
   # second, known table location; record spill independently.
   if w>700:p.mouse.click(bb['x']+bb['width']*.24,bb['y']+bb['height']*.78)
   else:p.touchscreen.tap(bb['x']+bb['width']*.25,bb['y']+bb['height']*.78)
   p.wait_for_timeout(350)
   p.screenshot(path=str(out/f'{w}x{h}-tintas.png'))
   p.get_by_role('button',name='Abrir peça',exact=True).click();p.wait_for_timeout(200);p.screenshot(path=str(out/f'{w}x{h}-revelar.png'))
   render=p.locator('.tie-nota').inner_text();p.get_by_role('button',name='Salvar criação',exact=True).click();p.wait_for_timeout(350);assert 'Criação salva' in p.locator('#aviso').inner_text(),p.locator('#aviso').inner_text();ops=p.evaluate('JSON.parse(localStorage.getItem("az-local-projetos"))[0].config.v35.operacoes');assert any(x.get('alvo')=='tecido' for x in ops);assert all(0<=v<=1 for x in ops if x.get('alvo')=='tecido' for v in x['uv']);p.get_by_role('button',name='← Ateliês').click();p.get_by_role('button',name='Minha galeria').click();p.get_by_role('button',name='Expor peça em 3D').first.click();p.wait_for_selector('.tie-cena canvas');p.wait_for_timeout(500);p.screenshot(path=str(out/f'{w}x{h}-galeria-3d.png'));res.append({'viewport':[w,h],'cards':17,'flow':'ok','save_reopen':True,'pintura_tecido':sum(x.get('alvo')=='tecido' for x in ops),'pintura_mesa':sum(x.get('alvo')=='mesa' for x in ops),'renderer':render,'errors':errs})
  except Exception as e:res.append({'viewport':[w,h],'error':str(e),'errors':errs});p.screenshot(path=str(out/f'{w}x{h}-falha.png'))
  p.close()
 b.close()
print(json.dumps(res,ensure_ascii=False,indent=2));(root/'tests/resultado_v35_browser.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
