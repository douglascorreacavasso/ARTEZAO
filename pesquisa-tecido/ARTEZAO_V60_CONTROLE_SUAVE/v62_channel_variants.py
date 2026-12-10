import json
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
OUT=ROOT/'v62_channel_variants'
OUT.mkdir(exist_ok=True)

N=b.N; x=b.x; y=b.y; r=b.r; a=b.a; rho=b.rho; A=b.A
BASIS=b.basis; E=b.E; L=b.L; front=b.front; adj=b.adj
BASE=(18,8,.35,.004,.012,.2,.17,2.1)  # V60-V05 baseline

# New structural variants focused on: folds from boundary -> center, stable eye, funnel spiral.
VARIANTS=[
    dict(name='C1_CANAIS', note='Canais continuos da borda ao centro, centro travado.',
         folds=7, twist_gain=1.00, spiral_shift=0.18, channel_width=0.46, ridge_strength=0.070,
         valley_strength=0.038, center_lock=1.10, center_sink=0.12, eye_radius=0.085,
         core_compact=0.10, outer_pull=0.10, right_quiet=0.00, bottom_pull=0.00),
    dict(name='C2_FUNIL_FORTE', note='Funil espiralado mais forte, centro menor e mais afundado.',
         folds=7, twist_gain=1.03, spiral_shift=0.15, channel_width=0.42, ridge_strength=0.082,
         valley_strength=0.045, center_lock=1.25, center_sink=0.18, eye_radius=0.074,
         core_compact=0.16, outer_pull=0.12, right_quiet=0.00, bottom_pull=0.00),
    dict(name='C3_ETAPA10', note='Canal estrutural + correcao localizada na etapa 10.',
         folds=7, twist_gain=1.04, spiral_shift=0.14, channel_width=0.40, ridge_strength=0.084,
         valley_strength=0.046, center_lock=1.28, center_sink=0.19, eye_radius=0.072,
         core_compact=0.17, outer_pull=0.14, right_quiet=0.22, bottom_pull=0.09),
    dict(name='C4_CANAIS_LONGOS', note='Linhas mais longas vindo da periferia, com menos lobulos locais.',
         folds=8, twist_gain=0.98, spiral_shift=0.12, channel_width=0.39, ridge_strength=0.074,
         valley_strength=0.040, center_lock=1.22, center_sink=0.14, eye_radius=0.078,
         core_compact=0.12, outer_pull=0.17, right_quiet=0.00, bottom_pull=0.00),
]


def smoothstep(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)


def wrap(z):
    return np.arctan2(np.sin(z), np.cos(z))


def ang_gauss(theta, center, width):
    d=wrap(theta-center)
    return np.exp(-(d/width)**2)


def rough(q):
    tr=q[front]
    nn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0])
    nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True))
    ang=np.rad2deg(np.arccos(np.clip(np.sum(nn[adj[:,0]]*nn[adj[:,1]],axis=1),-1,1)))
    return float(np.quantile(ang,.95)), float(np.mean(ang>20))


def spoke_field(spec, i):
    g=m.prog[i]
    t=smoothstep((g-.20)/.80)
    folds=spec['folds']
    # Spiral channels rotate mostly near the center, but remain continuous to the border.
    phase = 2*np.pi*np.arange(folds)/folds + 0.34 + spec['spiral_shift']*t
    channel = np.zeros_like(r)
    ridge = np.zeros_like(r)
    valley = np.zeros_like(r)
    for ph in phase:
        centerline = ph + t*spec['twist_gain']*(1-np.clip(rho,0,1))**1.20
        d = wrap(a-centerline)
        w = spec['channel_width']*(0.85 + 0.30*np.clip(rho,0,1))
        line = np.exp(-(d/w)**2)
        channel = np.maximum(channel, line)
        # Ridges are broad and continuous from outer edge to center.
        ridge = np.maximum(ridge, line*(0.45 + 0.55*np.clip(rho,0,1)**0.35))
        # Valleys stay narrower between ridges.
        valley = np.maximum(valley, np.exp(-(d/(w*0.46))**2)*(0.30 + 0.70*np.clip(rho,0,1)**0.45))
    return t, channel, ridge, valley


def make_guide(spec):
    def guide(i, folds, height, phase, twist):
        g=m.prog[i]
        t, channel, ridge, valley = spoke_field(spec, i)
        # Stronger single eye in the center.
        eye=np.exp(-(rho/max(spec['eye_radius'],1e-6))**2)
        core=np.exp(-(rho/0.18)**2)
        twist_local = twist*spec['twist_gain']*(1-np.minimum(rho,1))**1.18
        aa = a + m.angles[i] + t*twist_local
        # Pull the outer cloth inward along the continuous channels.
        env_target = rho*b.lookup(m.env[i], aa)
        base_mix = smoothstep(g/.72)
        rr = (1-base_mix)*r + base_mix*env_target
        rr *= (1 - spec['outer_pull']*t*channel*(0.18 + 0.82*np.clip(rho,0,1)))
        rr *= (1 - spec['center_sink']*t*eye)
        rr *= (1 - spec['core_compact']*t*core*(0.45 + 0.55*channel))

        # Height field: wide ridges and narrower valleys, all continuous into the eye.
        ridge_h = spec['ridge_strength']*t*(0.22 + 0.78*np.sin(np.pi*np.clip(rho,0,1)*0.78)**0.95)*ridge
        valley_h = spec['valley_strength']*t*(0.16 + 0.84*np.sin(np.pi*np.clip(rho,0,1)*0.82)**1.05)*valley
        z = 0.020 + ridge_h - valley_h
        # Funnel eye: slightly lower center, while ridges rise around it.
        z -= spec['center_sink']*0.12*t*eye
        z += 0.018*t*core*channel

        q=np.c_[rr*np.cos(aa), rr*np.sin(aa), z]

        # Preserve some 2D alignment early on, but fade it out so it doesn't drag the eye away.
        if i in A:
            px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i]
            aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]]
            w = (1-smoothstep((g-.26)/.18)) * 0.65
            q[:,:2]=aff*w + q[:,:2]*(1-w)

        # Local correction near stage 10 (user feedback).
        if spec['right_quiet']>0 or spec['bottom_pull']>0:
            step=np.where(m.IDX==i)[0]
            if len(step):
                s=float(step[0]+1)
                mid=np.exp(-((s-10.0)/1.55)**2)
                if mid>1e-4:
                    right=ang_gauss(a, 0.58, 0.52)
                    bottom=ang_gauss(a, -1.44, 0.46)
                    q[:,2]-=spec['right_quiet']*mid*right*np.maximum(1-rho,0)**0.55*0.036
                    q[:,0]+=spec['right_quiet']*mid*right*0.012
                    q[:,1]-=spec['right_quiet']*mid*right*0.005
                    q[:,:2]*=(1 - (spec['bottom_pull']*mid*(bottom*np.maximum(1-rho,0))[:,None]*0.16))
                    q[:,2]+=spec['bottom_pull']*mid*bottom*np.maximum(1-rho,0)**0.85*0.018

        # Hard recentralization of the eye region.
        w=((1-np.clip(rho/0.42,0,1))**4)*(0.35+0.65*(channel>0.35))
        if np.sum(w)>1e-8:
            c=(q[:,:2]*w[:,None]).sum(0)/np.sum(w)
            q[:,:2]-=spec['center_lock']*t*c

        # Small explicit eye radius clamp, so the center stays tight.
        rad=np.linalg.norm(q[:,:2],axis=1)
        mask = eye > 0.22
        max_eye = spec['eye_radius']*(0.65 + 0.35*(1-t))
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
    C=C0.copy()
    q0,s0=mesh(C0)
    prev=q0.copy()
    rows=[]; poses=[]; controls=[]
    for j,i in enumerate(m.IDX):
        target=guide(i, spec['folds'], height, phase, twist)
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
                val=np.mean(np.sum(dd*dd,axis=1))/.15**2 + w*np.mean(s*s) + stiff*np.mean(np.sum(h*h,axis=1))/.06**2 + .050*np.mean(np.sum(tt*tt,axis=1))/.15**2
                gr=2*(B.T@dd)/(N*.15**2)+D.T@((2*w/len(E)*s/L/ll)[:,None]*d)+2*stiff*(H.T@h)/(H.shape[0]*.06**2)+.10*tt/(len(c)*.15**2)
                return val,gr.ravel()
            fit=sp.linalg.spsolve((B.T@B+.040*(H.T@H)+.001*sp.eye(n*n)).tocsc(),B.T@target+.001*C)
            seed=.32*C+.68*fit
            C=minimize(fun, seed.ravel(), jac=True, method='L-BFGS-B', options={'maxiter':80,'ftol':1e-8,'maxcor':12}).x.reshape(-1,3)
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
        if j in (3,9,19):
            print(spec['name'], j+1, round(iou,3), round(met['edge_mean'],3), round(p95,2), flush=True)
    np.savez_compressed(folder/'trajetoria.npz', positions=np.array(poses), controls=np.array(controls), frames=m.IDX)
    obj(folder/'final.obj',sv,m.SF,m.SU,m.SL)
    summary=dict(name=spec['name'], note=spec['note'], final_iou=rows[-1]['iou'], final_fold=rows[-1]['fold'],
                 final_edge_mean=rows[-1]['edge_mean'], final_rough=rows[-1]['normal_jump_p95_deg'],
                 mean_iou=float(np.mean([r['iou'] for r in rows])), mean_fold=float(np.mean([r['fold'] for r in rows])),
                 mean_edge=float(np.mean([r['edge_mean'] for r in rows])))
    (folder/'metricas.json').write_text(json.dumps(dict(summary=summary, rows=rows, spec=spec), indent=2))
    return summary


def montage():
    allsum=[]
    for spec in VARIANTS:
        with (OUT/spec['name']/'metricas.json').open() as f:
            allsum.append(json.load(f)['summary'])
    (OUT/'resumo_metricas.json').write_text(json.dumps(allsum, indent=2))

    names=['JOGO']+[v['name'] for v in VARIANTS]
    tw,th=140,136
    board=Image.new('RGB',(80+tw*20,32+len(names)*(th+18)),'#202833')
    dr=ImageDraw.Draw(board)
    dr.text((8,8),'ARTESAO V62 | canais borda->centro | nova leva calculada', fill='white')
    for c in range(20):
        dr.text((80+c*tw+52,20), f'{c+1:02}', fill='#d0d7e2')
    for rix,name in enumerate(names):
        y0=32+rix*(th+18)
        dr.text((4,y0+th//2-5), name, fill='white')
        for j in range(20):
            pic=Image.fromarray(m.refs[m.IDX[j]]) if name=='JOGO' else Image.open(OUT/name/f'{j+1:02}.png')
            board.paste(pic.resize((tw,th)), (80+j*tw, y0))
    board.save(OUT/'comparativo_20.png')

    for step,fname in [(10,'etapa10.png'),(12,'etapa12.png'),(20,'etapa20.png')]:
        card=Image.new('RGB',(320*len(names),330),'#202833')
        dr=ImageDraw.Draw(card)
        dr.text((8,8), f'Comparativo ampliado da etapa {step:02}', fill='white')
        for idx,name in enumerate(names):
            x0=idx*320
            pic=Image.fromarray(m.refs[m.IDX[step-1]]) if name=='JOGO' else Image.open(OUT/name/f'{step:02}.png')
            card.paste(pic.resize((300,280)), (x0+10,28))
            dr.text((x0+12,312), name, fill='white')
        card.save(OUT/fname)

    board=Image.new('RGB',(864*2, 860*len(VARIANTS)),'#202833')
    dr=ImageDraw.Draw(board)
    for idx,spec in enumerate(VARIANTS):
        vv=[]; ff=[]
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
        board.paste(top,(0,y)); board.paste(ob,(864,y))
        dr.text((8,y+836), spec['name'], fill='white')
    board.save(OUT/'vista3d_finais.png')

if __name__=='__main__':
    for spec in VARIANTS:
        print('running', spec['name'], flush=True)
        print(run_variant(spec), flush=True)
    montage()
    print('done', flush=True)