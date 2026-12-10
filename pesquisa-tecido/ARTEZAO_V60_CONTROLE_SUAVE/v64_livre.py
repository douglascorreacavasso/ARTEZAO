import json, os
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
OUT=Path(os.environ.get('ARTEZAO_V64_OUT', str(ROOT/'resultados64')))
OUT.mkdir(exist_ok=True)
VIDEO_FRAMES=[33,38,43,48,53,58,63,68,73,78,83,88,93,98,104,110,118,126,138,155]
VIDEO_DIR=Path(os.environ.get('ARTEZAO_VIDEO_FRAMES', str(ROOT/'frames_video_local')))

N=b.N; x=b.x; y=b.y; r=b.r; a=b.a; rho=b.rho; A=b.A
BASIS=b.basis; E=b.E; L=b.L; front=b.front; adj=b.adj
BASE=(18,8,.35,.004,.012,.2,.17,2.1)

VARIANTS=[
    dict(name='P1_PINCA_BASE', note='Captura central + 6 principais + 6 secundarias, compactacao moderada.',
         main=6, twist_gain=1.00, main_width=0.34, sec_width=0.22, main_height=0.090, sec_height=0.048,
         main_pull=0.18, sec_pull=0.07, center_lock=1.25, eye_radius=0.070, eye_sink=0.18,
         sec_stop=0.34, late_comp=0.10, late_flat=0.00, asym=0.00),
    dict(name='P2_COMPACTA', note='Compactacao final mais forte, centro menor.',
         main=6, twist_gain=1.05, main_width=0.32, sec_width=0.20, main_height=0.094, sec_height=0.045,
         main_pull=0.20, sec_pull=0.07, center_lock=1.35, eye_radius=0.062, eye_sink=0.22,
         sec_stop=0.36, late_comp=0.16, late_flat=0.02, asym=0.00),
    dict(name='P3_6M6S_ET12', note='Seis principais e seis secundarias com ajuste nas etapas 10-12.',
         main=6, twist_gain=1.03, main_width=0.31, sec_width=0.19, main_height=0.092, sec_height=0.044,
         main_pull=0.21, sec_pull=0.08, center_lock=1.38, eye_radius=0.064, eye_sink=0.21,
         sec_stop=0.38, late_comp=0.14, late_flat=0.00, asym=0.10),
    dict(name='P4_SEMIGRANDE', note='Canais principais um pouco mais largos e secundarios mais discretos.',
         main=6, twist_gain=0.98, main_width=0.36, sec_width=0.18, main_height=0.086, sec_height=0.038,
         main_pull=0.17, sec_pull=0.05, center_lock=1.22, eye_radius=0.075, eye_sink=0.16,
         sec_stop=0.32, late_comp=0.12, late_flat=0.01, asym=0.00),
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
    # 0..19 -> video-inspired phases
    t=step/19
    # buildup of twisting and later compaction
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
    # secondaries are structurally shorter: suppressed near the eye
    sec_mask=np.clip((rho-spec['sec_stop'])/(1-spec['sec_stop']+1e-9),0,1)
    for phi in sec_phis:
        d=wrap(a-phi)
        line=np.exp(-(d/sec_w)**2)*sec_mask
        secondary=np.maximum(secondary,line)
    return main, secondary, pinch, swirl, compact, settle


def make_guide(spec):
    def guide(i, folds,height,phase,twist):
        step=np.where(m.IDX==i)[0][0]
        main, secondary, pinch, swirl, compact, settle = make_channels(spec, step)
        eye=np.exp(-(rho/max(spec['eye_radius'],1e-6))**2)
        core=np.exp(-(rho/0.18)**2)
        aa = a + m.angles[i] + swirl*spec['twist_gain']*1.75*(1-np.minimum(rho,1))**1.14
        env_target = rho*b.lookup(m.env[i], aa)
        rr = (1-sm((step-1)/15))*r + sm((step-1)/15)*env_target
        # pull channels inward
        rr *= (1 - spec['main_pull']*pinch*main*(0.20+0.80*np.clip(rho,0,1)))
        rr *= (1 - spec['sec_pull']*pinch*secondary*(0.25+0.75*np.clip(rho,0,1)))
        # compact late like the hand squeezes and settles the bundle
        rr *= (1 - spec['late_comp']*compact*(0.45+0.55*(main+0.6*secondary)))
        rr *= (1 - spec['eye_sink']*pinch*eye)
        # height relief
        z = 0.020
        z += spec['main_height']*pinch*(0.18+0.82*np.sin(np.pi*np.clip(rho,0,1)*0.78)**0.95)*main
        z += spec['sec_height']*pinch*(0.16+0.84*np.sin(np.pi*np.clip(rho,0,1)*0.82)**0.90)*secondary
        # valleys between ridges and center funnel
        z -= 0.032*pinch*(main*0.55+secondary*0.30)*(1-np.clip(rho,0,1)*0.55)
        z -= spec['eye_sink']*0.12*pinch*eye
        z += 0.018*compact*core*main
        z -= spec['late_flat']*settle*np.clip(rho,0,1)*0.015
        q=np.c_[rr*np.cos(aa), rr*np.sin(aa), z]

        # Early loose alignment only, fade quickly so it doesn't force wrong petal geometry.
        if i in A:
            px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i]
            aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]]
            w=(1-swirl)*0.45
            q[:,:2]=aff*w + q[:,:2]*(1-w)

        # strong eye recentering
        w=((1-np.clip(rho/0.40,0,1))**4)*(0.35+0.65*(main>0.35))
        if np.sum(w)>1e-8:
            c=(q[:,:2]*w[:,None]).sum(0)/np.sum(w)
            q[:,:2]-=spec['center_lock']*pinch*c

        # clamp eye radius
        rad=np.linalg.norm(q[:,:2],axis=1)
        mask = eye > 0.22
        max_eye = spec['eye_radius']*(0.60 + 0.40*(1-pinch))
        if np.any(mask):
            scale=np.minimum(1.0, max_eye/np.maximum(rad[mask],1e-9))
            q[mask,:2]*=scale[:,None]
        return q
    return guide


def run_variant(spec):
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
    folder=OUT/spec['name']
    folder.mkdir(exist_ok=True)

    def mesh(c):
        mid=Bd@c
        normal=np.cross(dx@c,dy@c)
        normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12)
        q=mid+(m.V[:,2]-.017)[:,None]*normal
        sv=m.shell(q,th)
        lift=max(0.,.001-float(sv[:,2].min()))
        q[:,2]+=lift; sv[:,2]+=lift
        return q,sv

    guide=make_guide(spec)
    C=C0.copy(); q0,s0=mesh(C0); prev=q0.copy()
    rows=[]; poses=[]; ctrls=[]
    free=np.zeros(N) if spec.get('release',0)==0 else np.load(OUT/'material_mask.npy')
    edgefree=(free[E[:,0]]+free[E[:,1]])/2
    for j,i in enumerate(m.IDX):
        target=guide(i, spec['main'], height, phase, twist)
        last=C.copy()
        release=spec.get('release',0)*sm((j-4)/5)
        weight=1-release*free
        # Remove both planar and vertical guidance from the released material.
        edge_weight=w+spec.get('edge_boost',0)*sm((j-4)/5)*edgefree
        # Soft floor only, not a prescribed height in the released sector.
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
            fit=sp.linalg.spsolve((B.T@sp.diags(weight)@B+.040*(H.T@H)+.001*sp.eye(n*n)).tocsc(),B.T@(weight[:,None]*target)+.001*C)
            seed=.30*C+.70*fit
            C=minimize(fun, seed.ravel(), jac=True, method='L-BFGS-B', options={'maxiter':85,'ftol':1e-8,'maxcor':12}).x.reshape(-1,3)
        q,sv=mesh(C)
        im,mask=render(sv,m.SF,m.CAM)
        iou,fold=compare(im,mask,m.refs[i],m.masks[i])
        met=audit(q,m.F,q0,m.E)
        p95,frac=rough(q)
        rows.append(dict(variant=spec['name'], step=j+1, video_frame=VIDEO_FRAMES[j], iou=float(iou), fold=float(fold),
                         edge_mean=float(met['edge_mean']), edge_p95=float(met['edge_p95']), area_mean=float(met['area_mean']),
                         normal_jump_p95_deg=float(p95), normal_jump_over20=float(frac),
                         max_motion_m=float(np.max(np.linalg.norm(q-prev,axis=1))), guide_weight_free=float(np.mean(weight[free>.6])) if np.any(free>.6) else 1., local_edge_mean=float(np.average(np.abs(np.linalg.norm((B@C)[E[:,1]]-(B@C)[E[:,0]],axis=1)/L-1),weights=edgefree)) if edgefree.sum()>0 else None))
        prev=q.copy(); poses.append(sv.astype(np.float32)); ctrls.append(C.copy())
        if j==11:
            np.save(folder/'mid12.npy',B@C)
        Image.fromarray(im).save(folder/f'{j+1:02}.png')
        if j in (3,9,11,19):
            print(spec['name'], j+1, round(iou,3), round(met['edge_mean'],3), round(p95,2), flush=True)
    obj(folder/'final.obj',sv,m.SF,m.SU,m.SL)
    np.savez_compressed(folder/'trajetoria.npz',positions=np.array(poses),controls=np.array(ctrls),faces=m.SF,uv=m.SU,frames=m.IDX)
    summary=dict(name=spec['name'], note=spec['note'], final_iou=rows[-1]['iou'], final_fold=rows[-1]['fold'],
                 final_edge_mean=rows[-1]['edge_mean'], final_rough=rows[-1]['normal_jump_p95_deg'],
                 mean_iou=float(np.mean([r['iou'] for r in rows])), mean_fold=float(np.mean([r['fold'] for r in rows])),
                 mean_edge=float(np.mean([r['edge_mean'] for r in rows])))
    (folder/'metricas.json').write_text(json.dumps(dict(summary=summary, rows=rows, spec=spec), indent=2))
    return summary



if __name__=='__main__':
    import sys
    base=VARIANTS[0]
    if sys.argv[1]=='base':
        run_variant(dict(base,name='P1_CONTROLE'))
        q=np.load(OUT/'P1_CONTROLE/mid12.npy')
        # User's marked circles, mapped from first panel (8,10)-(159,153).
        px=q[:,0]*m.CAM[0]+m.CAM[2]; py=-q[:,1]*m.CAM[1]+m.CAM[3]
        centers=[((95-8)*288/151,(108-10)*278/143,15*288/151,12*278/143),((120-8)*288/151,(90-10)*278/143,13*288/151,15*278/143)]
        field=np.zeros(N)
        for cx,cy,rx,ry in centers:
            d=np.sqrt(((px-cx)/rx)**2+((py-cy)/ry)**2)
            field=np.maximum(field,1-sm((d-.55)/.95))
        field*=sm((rho-.24)/.20)
        np.save(OUT/'material_mask.npy',field)
        print('material',np.sum(field>.6),N,flush=True)
    else:
        cases=[dict(base,name='L1_LIBERACAO_SUAVE',release=.80,edge_boost=1.0),dict(base,name='L2_LIBERACAO_FORTE',release=.99,edge_boost=2.2),dict(base,name='L3_TECIDO_LIVRE',release=.99,edge_boost=5.0)]
        run_variant(cases[int(sys.argv[1])])