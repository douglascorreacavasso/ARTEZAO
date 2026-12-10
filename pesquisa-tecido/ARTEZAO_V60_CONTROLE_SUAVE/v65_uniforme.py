import json, sys, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import minimize
import scipy.sparse as sp

import v60 as b
import v58 as m
from bancada import audit, obj
from pinca_v56 import render, compare
from relevo import proof

ROOT=Path(__file__).resolve().parent
OUT=Path(os.environ.get('ARTEZAO_V65_OUT', str(ROOT/'resultados65')))
OUT.mkdir(exist_ok=True)
VIDEO_FRAMES=[33,38,43,48,53,58,63,68,73,78,83,88,93,98,104,110,118,126,138,155]
VIDEO_DIR=Path(os.environ.get('ARTEZAO_VIDEO_FRAMES', str(ROOT/'frames_video_local')))

N=b.N; x=b.x; y=b.y; r=b.r; a=b.a; rho=b.rho; A=b.A
BASIS=b.basis; E=b.E; L=b.L; front=b.front; adj=b.adj
BASE=(18,8,.35,.004,.012,.2,.17,2.1)

BASE_SPEC=dict(name='BASE_CONTROLE', note='Base com zonas livres aprovadas como ponto de partida.',
    main=6, twist_gain=1.00, main_width=0.34, sec_width=0.22, main_height=0.090, sec_height=0.048,
    main_pull=0.18, sec_pull=0.07, center_lock=1.25, eye_radius=0.070, eye_sink=0.18,
    sec_stop=0.34, late_comp=0.10, late_flat=0.00, asym=0.00, release=.92, edge_boost=2.5,
    radial_comp=0.0, radial_profile=1.0, radial_start=0.45, radial_end=0.92,
    free_preserve=0.6, align_gain=0.0)

VARS=[
    dict(BASE_SPEC, name='V65_01_LEVE', note='Aperto leve uniforme.', radial_comp=0.055, radial_profile=1.00, radial_start=0.42, radial_end=0.92, free_preserve=0.70, align_gain=0.01),
    dict(BASE_SPEC, name='V65_02_MEDIO', note='Aperto medio uniforme.', radial_comp=0.085, radial_profile=1.00, radial_start=0.40, radial_end=0.92, free_preserve=0.70, align_gain=0.015),
    dict(BASE_SPEC, name='V65_03_FORTE', note='Aperto forte uniforme.', radial_comp=0.115, radial_profile=1.00, radial_start=0.38, radial_end=0.92, free_preserve=0.74, align_gain=0.02),
    dict(BASE_SPEC, name='V65_04_PROGRESSIVO', note='Aperto progressivo, mais forte no fim.', radial_comp=0.105, radial_profile=1.65, radial_start=0.50, radial_end=0.98, free_preserve=0.68, align_gain=0.02),
    dict(BASE_SPEC, name='V65_05_PONTAS_LIVRES', note='Aperto medio com maior preservacao das pontas livres.', radial_comp=0.090, radial_profile=1.10, radial_start=0.42, radial_end=0.92, free_preserve=0.88, align_gain=0.015),
    dict(BASE_SPEC, name='V65_06_ALINHADO', note='Aperto medio + alinhamento das pregas.', radial_comp=0.095, radial_profile=1.15, radial_start=0.40, radial_end=0.94, free_preserve=0.78, align_gain=0.04),
]


def sm(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)

def wrap(z):
    return np.arctan2(np.sin(z), np.cos(z))

def rough(q):
    tr=q[front]
    nn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0])
    nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True))
    ang=np.rad2deg(np.arccos(np.clip(np.sum(nn[adj[:,0]]*nn[adj[:,1]],axis=1),-1,1)))
    return float(np.quantile(ang,.95)), float(np.mean(ang>20))

def stage_params(step):
    t=step/19
    pinch = sm((t-0.02)/0.55)
    swirl = sm((t-0.12)/0.42)
    compact = sm((t-0.55)/0.35)
    settle = sm((t-0.72)/0.25)
    return pinch, swirl, compact, settle

def make_channels(spec, step):
    pinch, swirl, compact, settle = stage_params(step)
    n=spec['main']
    base0=0.12
    main_phis=[]; sec_phis=[]
    for k in range(n):
        base = base0 + 2*np.pi*k/n
        centerline = base + swirl*spec['twist_gain']*(1-np.clip(rho,0,1))**1.10 + spec['asym']*0.04*np.sin(3*base)
        main_phis.append(centerline)
        sec_phis.append(centerline + np.pi/n)
    main=np.zeros_like(r)
    secondary=np.zeros_like(r)
    main_w = spec['main_width']*(0.82+0.40*np.clip(rho,0,1))
    sec_w = spec['sec_width']*(0.85+0.30*np.clip(rho,0,1))
    for phi in main_phis:
        d=wrap(a-phi)
        line=np.exp(-(d/main_w)**2)
        main=np.maximum(main,line)
    sec_mask=np.clip((rho-spec['sec_stop'])/(1-spec['sec_stop']+1e-9),0,1)
    for phi in sec_phis:
        d=wrap(a-phi)
        line=np.exp(-(d/sec_w)**2)*sec_mask
        secondary=np.maximum(secondary,line)
    return main, secondary, pinch, swirl, compact, settle

def base_target(spec, i):
    step=np.where(m.IDX==i)[0][0]
    main, secondary, pinch, swirl, compact, settle = make_channels(spec, step)
    eye=np.exp(-(rho/max(spec['eye_radius'],1e-6))**2)
    core=np.exp(-(rho/0.18)**2)
    aa = a + m.angles[i] + swirl*spec['twist_gain']*1.75*(1-np.minimum(rho,1))**1.14
    env_target = rho*b.lookup(m.env[i], aa)
    rr = (1-sm((step-1)/15))*r + sm((step-1)/15)*env_target
    rr *= (1 - spec['main_pull']*pinch*main*(0.20+0.80*np.clip(rho,0,1)))
    rr *= (1 - spec['sec_pull']*pinch*secondary*(0.25+0.75*np.clip(rho,0,1)))
    rr *= (1 - spec['late_comp']*compact*(0.45+0.55*(main+0.6*secondary)))
    rr *= (1 - spec['eye_sink']*pinch*eye)
    z = 0.020
    z += spec['main_height']*pinch*(0.18+0.82*np.sin(np.pi*np.clip(rho,0,1)*0.78)**0.95)*main
    z += spec['sec_height']*pinch*(0.16+0.84*np.sin(np.pi*np.clip(rho,0,1)*0.82)**0.90)*secondary
    z -= 0.032*pinch*(main*0.55+secondary*0.30)*(1-np.clip(rho,0,1)*0.55)
    z -= spec['eye_sink']*0.12*pinch*eye
    z += 0.018*compact*core*main
    z -= spec['late_flat']*settle*np.clip(rho,0,1)*0.015
    q=np.c_[rr*np.cos(aa), rr*np.sin(aa), z]
    if i in A:
        px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i]
        aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]]
        w=(1-swirl)*0.45
        q[:,:2]=aff*w + q[:,:2]*(1-w)
    w=((1-np.clip(rho/0.40,0,1))**4)*(0.35+0.65*(main>0.35))
    if np.sum(w)>1e-8:
        c=(q[:,:2]*w[:,None]).sum(0)/np.sum(w)
        q[:,:2]-=spec['center_lock']*pinch*c
    rad=np.linalg.norm(q[:,:2],axis=1)
    mask = eye > 0.22
    max_eye = spec['eye_radius']*(0.60 + 0.40*(1-pinch))
    if np.any(mask):
        scale=np.minimum(1.0, max_eye/np.maximum(rad[mask],1e-9))
        q[mask,:2]*=scale[:,None]
    return q, dict(main=main, secondary=secondary, pinch=pinch, swirl=swirl, compact=compact, settle=settle)

# Prepare base geometry helpers once
n,folds_base,w,stiff,th,phase,height,twist=BASE
B,g=BASIS(b.xy,n)
Bd,_=BASIS(m.V[:,:2],n)
eps=.0001
dx=(BASIS(m.V[:,:2]+[eps,0],n)[0]-BASIS(m.V[:,:2]-[eps,0],n)[0])/(2*eps)
dy=(BASIS(m.V[:,:2]+[0,eps],n)[0]-BASIS(m.V[:,:2]-[0,eps],n)[0])/(2*eps)
D=(B[E[:,1]]-B[E[:,0]]).tocsr()
xx,yy=np.meshgrid(g,g,indexing='ij')
C0=np.c_[xx.ravel(),yy.ravel(),np.full(n*n,.020)]
ii=np.arange(n*n).reshape(n,n)
ids=np.r_[np.stack([ii[:-2,:],ii[1:-1,:],ii[2:,:]],-1).reshape(-1,3),np.stack([ii[:,:-2],ii[:,1:-1],ii[:,2:]],-1).reshape(-1,3)]
H=sp.csr_matrix((np.tile([1,-2,1],len(ids)),(np.repeat(np.arange(len(ids)),3),ids.ravel())),shape=(len(ids),n*n))

def mesh(c):
    mid=Bd@c
    normal=np.cross(dx@c,dy@c)
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12)
    q=mid+(m.V[:,2]-.017)[:,None]*normal
    sv=m.shell(q,th)
    lift=max(0.,.001-float(sv[:,2].min()))
    q[:,2]+=lift; sv[:,2]+=lift
    return q,sv


def ensure_mask():
    mask_path=OUT/'material_mask.npy'
    if mask_path.exists():
        return np.load(mask_path)
    # base control to estimate projection of user-marked free tips at step 12
    target,_=base_target(BASE_SPEC, m.IDX[11])
    px=target[:,0]*m.CAM[0]+m.CAM[2]; py=-target[:,1]*m.CAM[1]+m.CAM[3]
    # copied from prior approved free-tip marking
    centers=[((95-8)*288/151,(108-10)*278/143,15*288/151,12*278/143),((120-8)*288/151,(90-10)*278/143,13*288/151,15*278/143)]
    field=np.zeros(N)
    for cx,cy,rx,ry in centers:
        d=np.sqrt(((px-cx)/rx)**2+((py-cy)/ry)**2)
        field=np.maximum(field,1-sm((d-.55)/.95))
    field*=sm((rho-.24)/.20)
    np.save(mask_path, field)
    return field

FREE=ensure_mask()
EDGEFREE=(FREE[E[:,0]]+FREE[E[:,1]])/2


def make_target(spec, i):
    q, aux = base_target(spec, i)
    step=np.where(m.IDX==i)[0][0]
    # uniform radial compression while rotating, preserve free zones partially
    rc = spec['radial_comp']
    t=step/19
    phase=sm((t-spec['radial_start'])/max(spec['radial_end']-spec['radial_start'],1e-6))
    phase = phase**spec['radial_profile']
    preserve=(1 - spec['free_preserve']*FREE)
    # compress more in main body and somewhat less near eye to avoid overpinching
    radial_field=(0.35 + 0.65*np.clip(rho,0,1))*(1-0.15*np.exp(-(rho/0.16)**2))
    shrink = 1 - rc*phase*preserve*radial_field
    q[:,:2]*=shrink[:,None]
    # additional late alignment around spokes: reduce angular drift relative to the nearest main spoke
    if spec['align_gain']>0:
        main=aux['main']; swirl=aux['swirl']; compact=aux['compact']
        n=spec['main']; base0=0.12
        phis=[]
        for k in range(n):
            base = base0 + 2*np.pi*k/n
            centerline = base + swirl*spec['twist_gain']*(1-np.clip(rho,0,1))**1.10 + spec['asym']*0.04*np.sin(3*base)
            phis.append(centerline)
        phis=np.stack(phis,axis=1)
        d=wrap(a[:,None]-phis)
        nearest=np.argmin(np.abs(d),axis=1)
        phi=phis[np.arange(N), nearest]
        ang = np.arctan2(q[:,1], q[:,0])
        delta=wrap(ang-phi)
        relax = spec['align_gain']*phase*(0.35+0.65*main)*(1-0.6*FREE)
        new_ang = ang - relax*delta
        rad=np.linalg.norm(q[:,:2],axis=1)
        q[:,0]=rad*np.cos(new_ang)
        q[:,1]=rad*np.sin(new_ang)
        q[:,2]+=0.010*phase*main*(1-0.4*FREE)
    return q, aux


def run_variant(spec):
    folder=OUT/spec['name']; folder.mkdir(exist_ok=True)
    C=C0.copy(); q0,s0=mesh(C0); prev=q0.copy(); rows=[]; poses=[]; ctrls=[]
    for j,i in enumerate(m.IDX):
        target, aux = make_target(spec, i)
        last=C.copy()
        release=spec.get('release',0)*sm((j-4)/5)
        weight=1-release*FREE
        edge_weight=w+spec.get('edge_boost',0)*sm((j-4)/5)*EDGEFREE
        rot=m.angles[i]; co,si=np.cos(rot),np.sin(rot)
        rigid=C0.copy(); rigid[:,:2]=C0[:,:2]@np.array([[co,si],[-si,co]])
        if j:
            def fun(flat):
                c=flat.reshape(-1,3)
                dd=B@c-target
                d=D@c
                ll=np.maximum(np.linalg.norm(d,axis=1),1e-10)
                s=ll/L-1
                h=H@(c-rigid)
                tt=c-last
                val=np.mean(weight*np.sum(dd*dd,axis=1))/.15**2 + np.mean(edge_weight*s*s) + stiff*np.mean(np.sum(h*h,axis=1))/.06**2 + .055*np.mean(np.sum(tt*tt,axis=1))/.15**2
                gr=2*(B.T@(weight[:,None]*dd))/(N*.15**2)+D.T@((2*edge_weight/len(E)*s/L/ll)[:,None]*d)+2*stiff*(H.T@h)/(H.shape[0]*.06**2)+.11*tt/(len(c)*.15**2)
                return val,gr.ravel()
            M=(B.T@sp.diags(weight)@B+.040*(H.T@H)+.001*sp.eye(n*n)).tocsc()
            rhs=B.T@(weight[:,None]*target)+.001*C
            fit=sp.linalg.spsolve(M, rhs)
            seed=.30*C+.70*fit
            C=minimize(fun, seed.ravel(), jac=True, method='L-BFGS-B', options={'maxiter':90,'ftol':1e-8,'maxcor':12}).x.reshape(-1,3)
        q,sv=mesh(C)
        im,mask=render(sv,m.SF,m.CAM)
        iou,fold=compare(im,mask,m.refs[i],m.masks[i])
        met=audit(q,m.F,q0,m.E)
        p95,frac=rough(q)
        # approximate radius of active structure (non-background garment bbox is not readily available, use centroid radius)
        centroid=np.mean(q[:,:2],axis=0)
        mean_rad=float(np.mean(np.linalg.norm(q[:,:2]-centroid,axis=1)))
        rows.append(dict(variant=spec['name'], step=j+1, video_frame=VIDEO_FRAMES[j], iou=float(iou), fold=float(fold),
                         edge_mean=float(met['edge_mean']), edge_p95=float(met['edge_p95']), area_mean=float(met['area_mean']),
                         normal_jump_p95_deg=float(p95), normal_jump_over20=float(frac), mean_radius=mean_rad,
                         max_motion_m=float(np.max(np.linalg.norm(q-prev,axis=1)))))
        prev=q.copy(); poses.append(sv.astype(np.float32)); ctrls.append(C.copy())
        Image.fromarray(im).save(folder/f'{j+1:02}.png')
        if j in (9,11,15,19):
            print(spec['name'], j+1, round(iou,3), round(met['edge_mean'],3), round(mean_rad,3), flush=True)
    obj(folder/'final.obj',sv,m.SF,m.SU,m.SL)
    np.savez_compressed(folder/'trajetoria.npz', positions=np.array(poses), controls=np.array(ctrls), frames=m.IDX)
    summary=dict(name=spec['name'], note=spec['note'], final_iou=rows[-1]['iou'], final_fold=rows[-1]['fold'],
                 final_edge_mean=rows[-1]['edge_mean'], final_rough=rows[-1]['normal_jump_p95_deg'], final_mean_radius=rows[-1]['mean_radius'],
                 mean_iou=float(np.mean([r['iou'] for r in rows])), mean_fold=float(np.mean([r['fold'] for r in rows])), mean_edge=float(np.mean([r['edge_mean'] for r in rows])))
    (folder/'metricas.json').write_text(json.dumps(dict(summary=summary, rows=rows, spec=spec), indent=2))
    return summary


def make_boards():
    allsum=[]
    for spec in VARS:
        with (OUT/spec['name']/'metricas.json').open() as f:
            allsum.append(json.load(f)['summary'])
    (OUT/'resumo_metricas.json').write_text(json.dumps(allsum, indent=2))

    names=['VIDEO']+[v['name'] for v in VARS]
    steps=[10,12,16,20]
    card=Image.new('RGB',(320*len(names), 330*len(steps)),'#202833')
    dr=ImageDraw.Draw(card)
    for ridx,step in enumerate(steps):
        dr.text((8, ridx*330+8), f'Etapa {step:02}', fill='white')
        for idx,name in enumerate(names):
            x0=idx*320; y0=ridx*330+28
            if name=='VIDEO':
                pic=Image.open(VIDEO_DIR/f'frame_{VIDEO_FRAMES[step-1]:03d}.jpg').convert('RGB')
            else:
                pic=Image.open(OUT/name/f'{step:02}.png').convert('RGB')
            card.paste(pic.resize((300,280)), (x0+10,y0))
            dr.text((x0+12,y0+284), name, fill='white')
    card.save(OUT/'comparativo_foco.png')

    # full sequence grouped 5 by 5 for all variants
    for a,b,fn in [(1,5,'etapas_01_05.png'),(6,10,'etapas_06_10.png'),(11,15,'etapas_11_15.png'),(16,20,'etapas_16_20.png')]:
        cols=(b-a+1); rows=len(VARS)
        board=Image.new('RGB',(260*cols, 230*rows+30),'#202833')
        dr=ImageDraw.Draw(board); dr.text((8,6), f'ARTESAO V65 | etapas {a:02}-{b:02}', fill='white')
        for ridx,spec in enumerate(VARS):
            dr.text((4,30+ridx*230+95), spec['name'], fill='white')
            for c,step in enumerate(range(a,b+1)):
                pic=Image.open(OUT/spec['name']/f'{step:02}.png').convert('RGB').resize((220,205))
                x=40+c*260; y=25+ridx*230
                board.paste(pic,(x,y)); dr.text((x+90,y+208), f'{step:02}', fill='white')
        board.save(OUT/fn)

    # stage 12/20 detailed comparison emphasizing free zones and center tightening
    for step,fn in [(12,'etapa12_variacoes.png'),(20,'etapa20_variacoes.png')]:
        board=Image.new('RGB',(320*len(names),330),'#202833')
        dr=ImageDraw.Draw(board); dr.text((8,6), f'ARTESAO V65 | etapa {step:02}', fill='white')
        for idx,name in enumerate(names):
            x0=idx*320
            if name=='VIDEO':
                pic=Image.open(VIDEO_DIR/f'frame_{VIDEO_FRAMES[step-1]:03d}.jpg').convert('RGB')
            else:
                pic=Image.open(OUT/name/f'{step:02}.png').convert('RGB')
            board.paste(pic.resize((300,280)), (x0+10,28))
            dr.text((x0+12,312), name, fill='white')
        board.save(OUT/fn)

    # 3D final board
    board=Image.new('RGB',(864*2, 860*len(VARS)),'#202833')
    dr=ImageDraw.Draw(board)
    for idx,spec in enumerate(VARS):
        vv=[]; ff=[]
        with (OUT/spec['name']/'final.obj').open() as f:
            for line in f:
                if line.startswith('v '):
                    X,Y,Z=map(float,line.split()[1:]); vv.append((X,-Z,Y))
                elif line.startswith('f '):
                    ff.append([int(a.split('/')[0])-1 for a in line.split()[1:]])
        vv=np.array(vv); ff=np.array(ff)
        top=proof(vv,ff,False,True); ob=proof(vv,ff,True,True)
        y=idx*860; board.paste(top,(0,y)); board.paste(ob,(864,y)); dr.text((8,y+836), spec['name'], fill='white')
    board.save(OUT/'vista3d_finais.png')

if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='run':
        for spec in VARS:
            print(run_variant(spec), flush=True)
        make_boards()
    else:
        print('usage: python v65_uniforme.py run')