import json, math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]/'web/imagens/roupas';f=root/'garments.json';old=json.loads(f.read_text())['items']
# Normalized shapes; z positive in JSON points is the top of garment.
def shirt(sleeve=.35,neck=.13,v=False,body=.55,hem=.55):
 return [(-hem,-1),(hem,-1),(body,.33),(body+sleeve,.22),(min(1,body+sleeve),.8),(body,.95),(.20,1),(.16,.88),(0,.65 if v else .85),(-.16,.88),(-.20,1),(-body,.95),(-min(1,body+sleeve),.8),(-body-sleeve,.22),(-body,.33)]
def long(v=False,hood=False):
 neck=[(.26,.95),(.24,1),(0,1),(-.24,1),(-.26,.95)] if hood else [(.24,.98),(.16,.94),(0,.64 if v else .85),(-.16,.94),(-.24,.98)]
 return [(-.53,-1),(.53,-1),(.5,.35),(.72,-.62),(.96,-.6),(.90,.76),(.56,.95)]+neck+[(-.56,.95),(-.90,.76),(-.96,-.6),(-.72,-.62),(-.5,.35)]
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
# V38: triangulação restrita ao contorno real; subdivisão conformante por pontos médios.
from shapely import Polygon, constrained_delaunay_triangles

def rounded(poly, rounds=2):
 for _ in range(rounds):
  poly=[p for a,b in zip(poly,poly[1:]+poly[:1]) for p in [(a[0]*.88+b[0]*.12,a[1]*.88+b[1]*.12),(a[0]*.12+b[0]*.88,a[1]*.12+b[1]*.88)]]
 return poly

def mesh(poly):
 polygon=Polygon(rounded(poly,1));assert polygon.is_valid and polygon.area>0
 triangles=[list(t.exterior.coords)[:3] for t in constrained_delaunay_triangles(polygon).geoms]
 def mid(a,b):return ((a[0]+b[0])/2,(a[1]+b[1])/2)
 for _ in range(3):
  nxt=[]
  for a,b,c in triangles:
   d,e,f=mid(a,b),mid(b,c),mid(c,a);nxt.extend([(a,d,f),(d,b,e),(f,e,c),(d,e,f)])
  triangles=nxt
 pts=[];ids={};ix=[]
 def vid(a):
  k=tuple(round(v,9) for v in a)
  if k not in ids:ids[k]=len(pts)//2;pts.extend(k)
  return ids[k]
 area=0
 for a,b,c in triangles:
  x=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);assert abs(x)>1e-12
  area+=abs(x)/2
  if x>0:b,c=c,b
  ix.extend(map(vid,[a,b,c]))
 assert abs(area-polygon.area)<1e-8
 n=len(pts)//2;front=len(ix)//3;edges={}
 for a,b,c in zip(ix[::3],ix[1::3],ix[2::3]):
  for u,v in [(a,b),(b,c),(c,a)]:
   k=tuple(sorted((u,v)));edges[k]=None if k in edges else (u,v)
 back=[]
 for a,b,c in zip(ix[::3],ix[1::3],ix[2::3]):back.extend([a+n,c+n,b+n])
 for edge in edges.values():
  if edge:
   a,b=edge;back.extend([b,a,a+n,b,a+n,b+n])
 return pts,ix+back,front

base=[('Camiseta',72,69,shirt()),('Blusa',84,70,shirt(body=.60,hem=.64)),('Calça',62,102,pants(.65,.26,.60)),('Shorts',65,46,pants(.75,.10,.72)),('Tecido',80,80,[(-1,-1),(1,-1),(1,1),(-1,1)])]
result=[]
for i,(name,w,h,poly) in enumerate(base+shapes):
 assert old[i]['name']==name,(i,old[i]['name'],name)
 print(i,name,flush=True);pts,idx,ft=mesh(poly);result.append(dict(name=name,points=pts,indices=idx,frontTriangles=ft,width=old[i]['width'],height=old[i]['height'],contornoV38=True))
f.write_text(json.dumps({'items':result},ensure_ascii=False,separators=(',',':')));print(len(result),'roupas trianguladas',sum(x['frontTriangles'] for x in result),'faces superiores')
