"""Original, offline illustrative catalog renders, not photographs or Unity screenshots."""
import json,math,random
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageColor
R=Path(__file__).resolve().parents[1]/'Assets/Resources/Artezao'; W,H=850,650
r=np.random.default_rng(32)
def rgb(c):
 try:return np.array(ImageColor.getrgb(c),float)
 except:return np.array((183,132,91),float)
def shade(c,k):return tuple(np.clip(rgb(c)*k,0,255).astype(int))
def backdrop():
 yy,xx=np.mgrid[:H,:W]; g=np.clip(1-((xx-W*.48)**2/(W*.8)**2+(yy-H*.42)**2/(H*.75)**2),0,1); base=np.array([199,177,153])+g[...,None]*np.array([45,43,40]);base+=r.normal(0,1.4,(H,W,1));return Image.fromarray(np.uint8(np.clip(base,0,255)))
def rot(v,angles):
 x,y,z=angles; a=np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]]);b=np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]]);c=np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]]);return np.asarray(v)@(c@b@a).T

def art(item,i):
 name=item['name']; geom=[]; pts=[]
 def line(v,c,r):
  v=np.asarray(v,float);pts.extend(v);geom.append(('line',v,c,r))
 def poly(v,c):
  v=np.asarray(v,float);pts.extend(v);geom.append(('poly',v,c,0))
 def sphere(c,r,col):pts.extend([np.asarray(c)+r,np.asarray(c)-r]);geom.append(('sphere',np.array([c]),col,r))
 def shape(f):
  k=f['tipo'];c=f.get('cor','#a48067');a=np.array(f.get('c',[0,0,0]));
  if k=='poligono':poly(f['pts'],c)
  elif k=='cilindro':line([f['a'],f['b']],c,f['r'])
  elif k=='tubo':line(f.get('pts',f.get('pontos',[])),c,f.get('r',.1))
  elif k=='esfera':sphere(a,f['r'],c)
  elif k=='toro':
   v=np.array([[f['R']*math.cos(t),f['R']*math.sin(t),0] for t in np.linspace(0,2*math.pi,81)]);line(rot(v,f.get('rot',[0,0,0]))+a,c,f['r'])
  elif k=='caixa':
   s=np.array(f['s'])/2;v=np.array([[x,y,z] for x,y,z in [(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)]])*s+a
   for j in [(0,1,2,3),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:poly(v[list(j)],c)
 for f in item['forms']:shape(f)
 for f in item['fibers']:
  if len(f['pts'])>1:line(f['pts'],f['cor'],f['raio'])
 if not pts:raise ValueError(name)
 angle=(.22,-.30,.05) if name in ('Cerâmica','Torno','Amigurumi','Wire wrapping') else (.20,-.16,-.06)
 p=rot(pts,angle); mn=p.min(0);mx=p.max(0);center=(mn+mx)/2; scale=min(660/max(mx[0]-mn[0],.1),490/max(mx[1]-mn[1],.1));
 def project(v):
  p=rot(v,angle);p[:,:2]-=center[:2]; p[:,0]=W/2+p[:,0]*scale;p[:,1]=H/2-p[:,1]*scale;return p
 im=backdrop(); shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow);sd.ellipse((W*.2,H*.76,W*.8,H*.90),fill=(54,39,26,75));im=Image.alpha_composite(im.convert('RGBA'),shadow.filter(ImageFilter.GaussianBlur(24)));d=ImageDraw.Draw(im);objects=[]
 for kind,v,col,ra in geom:
  p=project(v)
  if kind=='line':
   for a,b in zip(p,p[1:]):objects.append(((a[2]+b[2])/2,kind,np.array([a,b]),col,max(2,ra*scale)))
  else:objects.append((p[:,2].mean(),kind,p,col,ra*scale))
 for _,k,p,c,rad in sorted(objects,key=lambda x:x[0]):
  xy=[tuple(v[:2]) for v in p]
  if k=='line':
   width=max(2,int(rad*2));d.line(xy,fill=shade(c,.66),width=width);d.line([(x,y-.18*rad) for x,y in xy],fill=shade(c,1.13),width=max(1,int(width*.58)))
   if width>6:d.line([(x,y-.42*rad) for x,y in xy],fill=shade(c,1.35),width=max(1,width//5))
  elif k=='poly':
   n=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(n);light=.8+.24*abs(n[2])/l if l else 1;d.polygon(xy,fill=shade(c,light))
  elif k=='sphere':
   x,y=xy[0];d.ellipse((x-rad,y-rad,x+rad,y+rad),fill=shade(c,.7));
   for t in np.linspace(.9,.08,24):
    rr=rad*t;u=x-rad*.20*(1-t);v=y-rad*.25*(1-t);d.ellipse((u-rr,v-rr,u+rr,v+rr),fill=shade(c,1.35-.6*t))
 return im.convert('RGB')
# Shirt and garment artwork: smooth masks based on shape outlines, illustrated pigment, no photos claimed.
from importlib.util import spec_from_file_location,module_from_spec
# data is triangulated in this package. Rasterize silhouettes with triangles.
garments=json.loads((R/'garments.json').read_text())['items']
def garment(g,colored=False):
 p=np.array(g['points']).reshape(-1,2); sx=min(640/max(np.ptp(p[:,0]),.1),490/max(np.ptp(p[:,1]),.1)); # preserve nominal aspect
 p[:,0]*=g['width']/100;p[:,1]*=g['height']/100;sx=min(650/max(np.ptp(p[:,0]),.1),490/max(np.ptp(p[:,1]),.1));p[:,0]=W/2+p[:,0]*sx;p[:,1]=H/2-p[:,1]*sx
 mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask);idx=g['indices'][:g['frontTriangles']*3];
 for j in range(0,len(idx),3):d.polygon([tuple(p[k]) for k in idx[j:j+3]],fill=255)
 im=backdrop();sh=Image.new('RGB',(W,H),(102,75,50));m=Image.new('L',(W,H));m.paste(mask,(8,13));im.paste(sh,(0,0),m.filter(ImageFilter.GaussianBlur(14)).point(lambda x:int(x*.44)))
 y,x=np.mgrid[:H,:W];u=(x-W/2)/240;v=(y-H/2)/240;wave=.96+.045*np.cos(14*u+2*np.sin(v*8))+.025*np.sin(v*23+u*6)
 if colored:
  a=np.arctan2(v,u)+np.hypot(u,v)*8+ .22*np.sin(u*18)*np.sin(v*12); palette=np.array([[221,105,103],[229,185,91],[61,150,157],[113,91,151],[221,105,103]],float); z=(a/(2*np.pi)%1)*4; k=np.floor(z).astype(int); f=z-k; c=palette[k]*(1-f[...,None])+palette[k+1]*f[...,None]
 else:c=np.broadcast_to(np.array([247,242,228],float),(H,W,3))
 c=c*wave[...,None]+r.normal(0,1.5,(H,W,1));im.paste(Image.fromarray(np.uint8(np.clip(c,0,255))),(0,0),mask);return im
for i,g in enumerate(garments):garment(g).save(R/f'garment_{i}.jpg',quality=91)
items=json.loads((Path(__file__).parent/'catalog_source.json').read_text());
for i,item in enumerate(items):
 im=garment(garments[0],True) if i==0 else art(item,i);im.save(R/f'card_{i:02d}.jpg',quality=91)
print('17 catalog cards + 5 garment cards rendered')
