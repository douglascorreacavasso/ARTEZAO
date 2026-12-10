import json, math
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
OUT=ROOT/'feedback_variants'
OUT.mkdir(exist_ok=True)

# Reuse topology, bases, and helpers from v60.py.
N=b.N; x=b.x; y=b.y; r=b.r; a=b.a; rho=b.rho; A=b.A
BASIS=b.basis; E=b.E; L=b.L; front=b.front; adj=b.adj
FACES=m.F; SHELL_FACES=m.SF

# Start from V60-V05, which the user judged visually closest.
BASE=(18,8,.35,.004,.012,.2,.17,2.1)

VARIANTS=[
    dict(name='BASE_V05', note='Referencia V60-V05 sem alteracoes estruturais.',
         radial_phase=0.38, center_lock=0.0, center_sink=0.0, core_ridge=0.0, core_radius=0.18,
         right_quiet=0.0, bottom_pull=0.0, twist_gain=1.0),
    dict(name='F1_CENTRO', note='Recentraliza o olho do furacao e reduz a deriva do nucleo.',
         radial_phase=0.34, center_lock=0.70, center_sink=0.06, core_ridge=0.015, core_radius=0.18,
         right_quiet=0.0, bottom_pull=0.0, twist_gain=1.00),
    dict(name='F2_FUNIL', note='Mantem o centro no meio, afunila o olho e prolonga as linhas principais ate o centro.',
         radial_phase=0.27, center_lock=0.85, center_sink=0.11, core_ridge=0.030, core_radius=0.20,
         right_quiet=0.0, bottom_pull=0.0, twist_gain=1.03),
    dict(name='F3_ETAPA10', note='Ajuste localizado no padrao do meio: abaixa a dobra alta da direita e alonga a dobra inferior para o centro.',
         radial_phase=0.25, center_lock=0.95, center_sink=0.13, core_ridge=0.035, core_radius=0.21,
         right_quiet=0.28, bottom_pull=0.07, twist_gain=1.04),
]


def smoothstep(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)


def wrap_angle(z):
    return np.arctan2(np.sin(z), np.cos(z))


def ang_gauss(theta, center, width):
    d=wrap_angle(theta-center)
    return np.exp(-(d/width)**2)


def rough(q):
    tr=q[front]
    nn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0])
    nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True))
    ang=np.rad2deg(np.arccos(np.clip(np.sum(nn[adj[:,0]]*nn[adj[:,1]],axis=1),-1,1)))
    return float(np.quantile(ang,.95)), float(np.mean(ang>20))


def make_guide(spec):
    def guide(i,folds,height,phase,twist):
        g=m.prog[i]
        t=smoothstep((g-.23)/.77)
        # Slightly lower radial drift in the fold phase keeps spokes more connected to the core.
        phi=folds*(a+phase+spec['radial_phase']*t*rho)
        mount=(.5+.5*np.cos(phi))**.72
        # Central funnel: the core sinks slightly while outer spiral mounds rise over it.
        core=np.exp(-(rho/max(spec['core_radius'],1e-6))**2)
        aa=a+m.angles[i]+t*(twist*spec['twist_gain'])*(1-np.minimum(rho,1))**1.15+t*.13*mount*np.minimum(rho*4,1)
        rr=(1-smoothstep(g/.8))*r+smoothstep(g/.8)*rho*b.lookup(m.env[i],aa)
        rr=rr*(1-spec['center_sink']*t*core)
        z=.020+t*height*np.sin(np.pi*np.clip(rho,0,1)*.77)**1.05*mount
        z=z + t*spec['core_ridge']*core*mount
        q=np.c_[rr*np.cos(aa),rr*np.sin(aa),z]

        # Retain the original V60 affine guidance but softly reduce its freedom later.
        if i in A:
            px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i]
            aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]]
            w=smoothstep((g-.39)/.20)
            q[:,:2]=aff*(1-w)+q[:,:2]*w

        # Optional local correction around stage 10 requested by the user.
        if spec['right_quiet']>0 or spec['bottom_pull']>0:
            step=np.where(m.IDX==i)[0]
            if len(step):
                s=float(step[0]+1)
                mid=np.exp(-((s-10.0)/1.7)**2)
                if mid>1e-4:
                    right=ang_gauss(a, 0.55, 0.55)      # right / upper-right sector
                    bottom=ang_gauss(a, -1.45, 0.50)    # lower sector
                    # Reduce height and inward dominance of the tall right fold.
                    q[:,2]-=spec['right_quiet']*mid*right*np.maximum(1-rho,0)**0.5*0.045
                    q[:,0]+=spec['right_quiet']*mid*right*0.015
                    q[:,1]-=spec['right_quiet']*mid*right*0.006
                    # Pull the bottom fold longer and thinner toward the center.
                    q[:,:2]*=(1 - (spec['bottom_pull']*mid*(bottom*np.maximum(1-rho,0))[:,None]*0.18))
                    q[:,2]+=spec['bottom_pull']*mid*bottom*np.maximum(1-rho,0)**0.8*0.018

        # Final core recentralization: keep the eye near the global center.
        if spec['center_lock']>0:
            w=((1-np.clip(rho,0,1))**4)*(0.2+0.8*mount)
            if np.sum(w)>1e-8:
                c=(q[:,:2]*w[:,None]).sum(0)/np.sum(w)
                q[:,:2]-=spec['center_lock']*t*c
        return q
    return guide


def run_variant(spec):
    n,folds,w,stiff,th,phase,height,twist=BASE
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
    C=C0.copy()
    q0,s0=mesh(C0)
    prev=q0.copy()
    rows=[]; poses=[]; controls=[]
    for j,i in enumerate(m.IDX):
        target=guide(i,folds,height,phase,twist)
        last=C.copy()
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
                # Extra regularization on frame-to-frame change to suppress micro-fold tremor.
                val=np.mean(np.sum(dd*dd,axis=1))/.15**2 + w*np.mean(s*s) + stiff*np.mean(np.sum(h*h,axis=1))/.06**2 + .040*np.mean(np.sum(tt*tt,axis=1))/.15**2
                gr=2*(B.T@dd)/(N*.15**2)+D.T@((2*w/len(E)*s/L/ll)[:,None]*d)+2*stiff*(H.T@h)/(H.shape[0]*.06**2)+.08*tt/(len(c)*.15**2)
                return val,gr.ravel()
            seed=C.copy()
            fit=sp.linalg.spsolve((B.T@B+.035*(H.T@H)+.001*sp.eye(n*n)).tocsc(),B.T@target+.001*C)
            seed=.35*C+.65*fit
            C=minimize(fun, seed.ravel(), jac=True, method='L-BFGS-B', options={'maxiter':70,'ftol':1e-8,'maxcor':10}).x.reshape(-1,3)
        q,sv=mesh(C)
        im,mask=render(sv,m.SF,m.CAM)
        iou,fold=compare(im,mask,m.refs[i],m.masks[i])
        met=audit(q,m.F,q0,m.E)
        p95,frac=rough(q)
        rows.append(dict(variant=spec['name'], step=j+1, frame=int(i+150), iou=float(iou), fold=float(fold),
                         edge_mean=float(met['edge_mean']), edge_p95=float(met['edge_p95']), area_mean=float(met['area_mean']),
                         normal_jump_p95_deg=float(p95), normal_jump_over20=float(frac),
                         max_motion_m=float(np.max(np.linalg.norm(q-prev,axis=1)))))
        prev=q.copy(); poses.append(sv.astype(np.float32)); controls.append(C.copy())
        Image.fromarray(im).save(folder/f'{j+1:02}.png')
    np.savez_compressed(folder/'trajetoria.npz', positions=np.array(poses), controls=np.array(controls), frames=m.IDX)
    obj(folder/'final.obj',sv,m.SF,m.SU,m.SL)
    summary=dict(name=spec['name'], note=spec['note'],
                 final_iou=rows[-1]['iou'], final_fold=rows[-1]['fold'], final_edge_mean=rows[-1]['edge_mean'], final_rough=rows[-1]['normal_jump_p95_deg'],
                 mean_iou=float(np.mean([r['iou'] for r in rows])), mean_fold=float(np.mean([r['fold'] for r in rows])), mean_edge=float(np.mean([r['edge_mean'] for r in rows])))
    (folder/'metricas.json').write_text(json.dumps(dict(summary=summary, rows=rows, spec=spec), indent=2))
    return summary, rows


def montage():
    # summary json
    allsum=[]
    for spec in VARIANTS:
        with (OUT/spec['name']/'metricas.json').open() as f:
            allsum.append(json.load(f)['summary'])
    (OUT/'resumo_metricas.json').write_text(json.dumps(allsum, indent=2))

    # Full 20-step board: rows = JOGO + variants
    names=['JOGO']+[v['name'] for v in VARIANTS]
    tw,th=140,136
    board=Image.new('RGB',(tw*20,32+len(names)*(th+18)),'#202833')
    dr=ImageDraw.Draw(board)
    dr.text((8,8),'ARTESAO | feedback do usuario aplicado sobre V60-V05 | JOGO + subvariacoes calculadas', fill='white')
    for c in range(20):
        dr.text((c*tw+50,20), f'{c+1:02}', fill='#d0d7e2')
    for rix,name in enumerate(names):
        y0=32+rix*(th+18)
        dr.text((4,y0+th//2-5), name, fill='white')
        for j in range(20):
            if name=='JOGO':
                pic=Image.fromarray(m.refs[m.IDX[j]])
            else:
                pic=Image.open(OUT/name/f'{j+1:02}.png')
            board.paste(pic.resize((tw,th)), (80+j*tw, y0))
    board.save(OUT/'comparativo_feedback_20.png')

    # Highlight stage 10 and final stage enlarged
    for step, fname in [(10,'destaque_etapa10.png'), (20,'destaque_etapa20.png')]:
        card=Image.new('RGB',(320*len(names),330),'#202833')
        dr=ImageDraw.Draw(card)
        dr.text((8,8), f'Comparativo ampliado da etapa {step:02}', fill='white')
        for idx,name in enumerate(names):
            x0=idx*320
            if name=='JOGO':
                pic=Image.fromarray(m.refs[m.IDX[step-1]])
            else:
                pic=Image.open(OUT/name/f'{step:02}.png')
            card.paste(pic.resize((300,280)), (x0+10,28))
            dr.text((x0+12,312), name, fill='white')
        card.save(OUT/fname)

    # Oblique/final proof for each calculated variant
    board=Image.new('RGB',(864*2, 860*len(VARIANTS)),'#202833')
    dr=ImageDraw.Draw(board)
    for idx,spec in enumerate(VARIANTS):
        vv=[];ff=[]
        with (OUT/spec['name']/'final.obj').open() as f:
            for line in f:
                if line.startswith('v '):
                    x,y,z=map(float,line.split()[1:]); vv.append((x,-z,y))
                elif line.startswith('f '):
                    ff.append([int(a.split('/')[0])-1 for a in line.split()[1:]])
        vv=np.array(vv); ff=np.array(ff)
        top=proof(vv,ff,False,True)
        ob=proof(vv,ff,True,True)
        y=idx*860
        board.paste(top,(0,y))
        board.paste(ob,(864,y))
        dr.text((8,y+836), spec['name'], fill='white')
    board.save(OUT/'prova_obliqua_finais.png')

if __name__=='__main__':
    summaries=[]
    for spec in VARIANTS:
        print('running', spec['name'], flush=True)
        s,_ = run_variant(spec)
        summaries.append(s)
        print(s, flush=True)
    montage()
    print('done', flush=True)