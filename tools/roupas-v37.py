import json, math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]/'web/imagens/roupas';f=root/'garments.json';old=json.loads(f.read_text())['items'][:5]
# Normalized shapes; z positive in JSON points is the top of garment.
def shirt(sleeve=.35,neck=.13,v=False,body=.55,hem=.55):
 return [(-hem,-1),(hem,-1),(body,.33),(body+sleeve,.22),(min(1,body+sleeve),.8),(body,.95),(.20,1),(.16,.88),(0,.65 if v else .85),(-.16,.88),(-.20,1),(-body,.95),(-min(1,body+sleeve),.8),(-body-sleeve,.22),(-body,.33)]
def long(v=False,hood=False):
 return [(-.53,-1),(.53,-1),(.5,.35),(.72,-.62),(.96,-.6),(.90,.76),(.56,.95),(.24,.96),(.28,1.12 if hood else .98),(0,1.16 if hood else (.64 if v else .86)),(-.28,1.12 if hood else .98),(-.24,.96),(-.56,.95),(-.90,.76),(-.96,-.6),(-.72,-.62),(-.5,.35)]
def tank(hem=.5):return [(-hem,-1),(hem,-1),(.52,.48),(.32,.64),(.32,1),(.15,1),(.12,.77),(0,.72),(-.12,.77),(-.15,1),(-.32,1),(-.32,.64),(-.52,.48)]
def pants(w=.7,crotch=.25,flare=.7):return [(-flare,-1),(-.1,-1),(0,crotch),(.1,-1),(flare,-1),(w,1),(-w,1)]
def skirt(hem=.9):return [(-hem,-1),(hem,-1),(.4,1),(-.4,1)]
def dress(sleeve=True):return [(-.92,-1),(.92,-1),(.42,.05),(.36,.38),(.87,.40),(.88,.84),(.39,1),(.19,1),(.12,.82),(0,.78),(-.12,.82),(-.19,1),(-.39,1),(-.88,.84),(-.87,.40),(-.36,.38),(-.42,.05)] if sleeve else [(-.9,-1),(.9,-1),(.42,.05),(.38,.57),(.25,1),(.10,1),(0,.72),(-.10,1),(-.25,1),(-.38,.57),(-.42,.05)]
shapes=[('Camiseta gola V',72,69,shirt(v=True)),('Camiseta manga longa',100,72,long()),('Camiseta manga longa gola V',100,72,long(v=True)),('Regata',48,68,tank()),('Cropped',72,42,shirt(hem=.61)),('Polo',75,71,shirt(neck=.15,v=True)),('Moletom com capuz',100,86,long(hood=True)),('Suéter',100,75,long()),('Cardigã',100,78,long(v=True)),('Camisa de manga curta',80,76,shirt(body=.6,hem=.61)),('Camisa de manga longa',100,80,long()),('Calça pantalona',67,108,pants(.53,.32,.94)),('Calça justa',58,100,pants(.75,.31,.42)),('Bermuda',65,60,pants(.72,.08,.68)),('Saia reta',55,62,skirt(.48)),('Saia evasê',75,65,skirt()),('Vestido curto',80,89,dress()),('Vestido longo',84,130,dress(False)),('Avental',66,90,[(-.72,-1),(.72,-1),(.44,.48),(.25,1),(-.25,1),(-.44,.48)]),('Lenço quadrado',65,65,[(-1,-1),(1,-1),(1,1),(-1,1)]),('Toalha retangular',65,120,[(-1,-1),(1,-1),(1,1),(-1,1)])]
def inside(x,y,poly):
 c=False
 for a,b in zip(poly,poly[1:]+poly[:1]):
  if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:c=not c
 return c
def mesh(poly):
 # raster triangular topology, same structure and UV as the original catalog. 
 pts=[];ix=[];ids={};N=42
 def vid(x,y):
  k=(x,y)
  if k not in ids:ids[k]=len(pts)//2;pts.extend([round(-1+2*x/N,6),round(-1+2*y/N,6)])
  return ids[k]
 for y in range(N):
  for x in range(N):
   if inside(-1+2*(x+.5)/N,-1+2*(y+.5)/N,poly):
    a,b,c,d=vid(x,y),vid(x+1,y),vid(x+1,y+1),vid(x,y+1);ix.extend([a,c,b,a,d,c])
 n=len(pts)//2;front=len(ix)//3;edges={}
 for a,b,c in zip(ix[::3],ix[1::3],ix[2::3]):
  for u,v in [(a,b),(b,c),(c,a)]:
   k=tuple(sorted((u,v)));edges[k]=None if k in edges else (u,v)
 back=[]
 for a,b,c in zip(ix[::3],ix[1::3],ix[2::3]):back.extend([a+n,c+n,b+n])
 for e in edges.values():
  if e:
   a,b=e;back.extend([b,a,a+n,b,a+n,b+n])
 return pts,ix+back,front
for i,(name,w,h,poly) in enumerate(shapes,len(old)):
 pts,idx,ft=mesh(poly);old.append(dict(name=name,points=pts,indices=idx,frontTriangles=ft,width=w,height=h));im=Image.new('RGB',(320,320),'#efe4d4');d=ImageDraw.Draw(im);s=min(115,115*w/h);sy=min(115,115*h/w);p=[(160+x*s,155-y*sy) for x,y in poly];d.polygon([(x+5,y+7) for x,y in p],fill='#c9baad');d.polygon(p,fill='#fffdf5',outline='#b4a99b',width=2);d.line([(x,y) for x,y in p]+[p[0]],fill='#d5c9bb',width=2);im.save(root/f'garment_{i}.jpg',quality=91)
f.write_text(json.dumps({'items':old},ensure_ascii=False,separators=(',',':')));print(len(old),'roupas')
