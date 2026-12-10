"""ARTEZAO V53-A: Newton 1.8.0 / VBD, experimental central twist."""
import argparse, json, os, sys, math, zipfile, hashlib, traceback
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'V53_progresso'

def atomic_npz(path, **kw):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.tmp')
    with tmp.open('wb') as f:
        np.savez_compressed(f,**kw); f.flush(); os.fsync(f.fileno())
    os.replace(tmp,path)

def edges(f):
    return np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1),axis=0,return_counts=True)

def garment():
    d=np.load(ROOT/'data/camiseta.npz'); r=d['rest']; f=d['faces']; n=len(r)
    e,c=edges(f); b=e[c==1]; x,z=r[b].mean(1)[:,[0,2]].T
    # Approximate classification of openings on the inherited silhouette. In source coordinates.
    opening=(z<-1.015)|((abs(x)<.235)&(z>.79))|((abs(x)>.94)&(z>.43)&(z<.79))
    seam=np.unique(b[~opening]); op=b[opening]
    # Separate front/back sheets and join only boundary seam edges with narrow strips.
    # Orient boundary edges by original face winding, so the seam is manifold.
    oriented=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); seam_keys=set(map(tuple,b[~opening]))
    directed=np.array([q for q in oriented if tuple(sorted(q)) in seam_keys],dtype=np.int32)
    dist=np.sqrt(((r[:,None,[0,2]]-r[seam][None,:,[0,2]])**2).sum(2)).min(1)*.30
    gap=.002+.004*np.minimum(dist/.018,1.)
    xy=r[:,[0,2]]*.30
    bot=np.c_[xy,.004+np.zeros(n)]; top=np.c_[xy,.004+gap]
    a,b=directed.T
    strips=np.r_[np.c_[a,b,b+n],np.c_[a,b+n,a+n]]
    v=np.r_[top,bot].astype(np.float32); ff=np.r_[f[:,::-1],f+n,strips].astype(np.int32)
    uv=np.r_[d['uv'],d['uv']]; layer=np.r_[np.zeros(n),np.ones(n)].astype(np.int8)
    face_layer=np.r_[np.zeros(len(f)),np.ones(len(f)),np.full(len(strips),2)].astype(np.int8)
    return v,ff,uv,layer,face_layer,seam,op,len(seam)

def audit(v,f,base,e):
    l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1); l0=np.linalg.norm(base[e[:,0]]-base[e[:,1]],axis=1)
    a=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1); a0=np.linalg.norm(np.cross(base[f[:,1]]-base[f[:,0]],base[f[:,2]]-base[f[:,0]]),axis=1)
    err=np.abs(l/np.maximum(l0,1e-10)-1)
    return dict(edge_mean=float(err.mean()),edge_p95=float(np.quantile(err,.95)),area_mean=float(np.mean(abs(a/np.maximum(a0,1e-12)-1))),degenerate=int(sum(a<1e-10)),height_m=float(np.ptp(v[:,2])),below_ground=int(sum(v[:,2]<-.001)))

def obj(path,v,f,uv,face_layer):
    with path.open('w') as o:
        for x,y,z in v:o.write(f'v {x:.8f} {z:.8f} {-y:.8f}\n') # right handed, Unity Y-up
        for u,w in uv:o.write(f'vt {u:.8f} {w:.8f}\n')
        for k,name in [(0,'frente'),(1,'costas'),(2,'costuras')]:
            o.write('g '+name+'\n')
            for a,b,c in f[face_layer==k]+1:o.write(f'f {a}/{a} {b}/{b} {c}/{c}\n')

def cases():
    # Material ranges are hypotheses, not measurements. 12 independent runs.
    return [dict(id=f'{i+1:02}',radius=r,bend=b,mu=m,turns=t,grip=g,ke=k) for i,(r,b,m,t,g,k) in enumerate([
        (.025,.002,.35,1.,'both',3000),(.035,.006,.5,1.,'both',6000),(.045,.015,.65,1.,'both',10000),
        (.025,.006,.65,1.5,'both',6000),(.035,.015,.35,1.5,'both',10000),(.045,.002,.5,1.5,'both',6000),
        (.025,.015,.5,1.,'front',10000),(.035,.002,.65,1.,'front',6000),(.045,.006,.35,1.,'front',3000),
        (.025,.006,.35,2.,'both',10000),(.035,.015,.65,2.,'both',10000),(.045,.006,.5,2.,'front',6000)])]

def run_case(c,frames,substeps,device,smoke=False):
    import warp as wp
    import newton
    from newton import ParticleFlags
    v,f,uv,layer,fl,_,_,_=garment(); e,_=edges(f)
    folder=OUT/('teste' if smoke else 'casos')/c['id']; folder.mkdir(parents=True,exist_ok=True)
    sig=hashlib.sha256(json.dumps([c,frames,substeps,'v53a2'],sort_keys=True).encode()+v.tobytes()+f.tobytes()).hexdigest()
    with wp.ScopedDevice(device):
        builder=newton.ModelBuilder(gravity=(0.,0.,-9.81))
        builder.add_cloth_mesh(pos=wp.vec3(0.,0.,0.),rot=wp.quat_identity(),scale=1.,vel=wp.vec3(0.,0.,0.),vertices=[wp.vec3(*map(float,p)) for p in v],indices=f.reshape(-1),density=.25,tri_ke=c['ke'],tri_ka=c['ke'],tri_kd=.001,edge_ke=c['bend'],edge_kd=.01,particle_radius=.0008)
        builder.add_ground_plane(); builder.color(); model=builder.finalize()
        model.soft_contact_ke=1.e4; model.soft_contact_kd=.1; model.soft_contact_mu=c['mu']
        grip=np.flatnonzero((np.linalg.norm(v[:,:2],axis=1)<=c['radius']) & ((layer==0) if c['grip']=='front' else True)).astype(np.int32)
        if len(grip)<3: raise RuntimeError('Captura insuficiente')
        flags=model.particle_flags.numpy(); flags[grip] &= np.bitwise_not(np.asarray(int(ParticleFlags.ACTIVE),dtype=flags.dtype)); model.particle_flags=wp.array(flags,dtype=model.particle_flags.dtype)
        solver=newton.solvers.SolverVBD(model,iterations=8,particle_enable_self_contact=True,particle_self_contact_margin=.0018,particle_self_contact_gap=.0012,particle_vertex_contact_buffer_size=64,particle_edge_contact_buffer_size=128)
        a,b=model.state(),model.state(); control=model.control(); pipeline=newton.CollisionPipeline(model); contacts=pipeline.contacts()
        # Resume most recent intact frame, including velocity. Solver caches are rebuilt.
        start=0
        for p in sorted(folder.glob('frame_*.npz'),reverse=True):
            try:
                with np.load(p,allow_pickle=False) as ck:
                    if str(ck['sig'])!=sig: continue
                    pos=ck['pos']; vel=ck['vel']; frame=int(ck['frame'])
                    if pos.shape!=v.shape or vel.shape!=v.shape or not np.isfinite(pos).all() or not np.isfinite(vel).all() or not 0<=frame<=frames: continue
                    for st in (a,b): st.particle_q.assign(pos); st.particle_qd.assign(vel)
                    start=frame; break
            except (OSError,ValueError,KeyError,zipfile.BadZipFile,EOFError): continue
        print(f'Caso {c["id"]}: {len(v)} vertices, {len(grip)} capturados, retomada {start}/{frames}',flush=True)
        dt=1/(60*substeps); ids=wp.array(grip,dtype=wp.int32); roots=wp.array(v[grip],dtype=wp.vec3)
        # Warp updates only captured material, never scales or directly moves ungripped vertices.
        from kernels import rotate_grip
        for frame in range(start+1,frames+1):
            for s in range(substeps):
                t=((frame-1)*substeps+s+1)/(frames*substeps); angle=2*math.pi*c['turns']*(t*t*(3-2*t))
                a.clear_forces(); wp.launch(rotate_grip,dim=len(grip),inputs=[ids,roots,float(angle),a.particle_q,b.particle_q,a.particle_qd,b.particle_qd]); pipeline.collide(a,contacts); solver.rebuild_bvh(a); solver.step(a,b,control,contacts,dt); a,b=b,a
            pos=a.particle_q.numpy(); vel=a.particle_qd.numpy()
            if not np.isfinite(pos).all() or not np.isfinite(vel).all() or np.max(np.abs(pos))>5: raise RuntimeError(f'Instabilidade no quadro {frame}')
            atomic_npz(folder/f'frame_{frame:05}.npz',pos=pos,vel=vel,frame=frame,sig=sig)
            if frame%10==0 or frame==frames: print(f'{frame}/{frames} | {audit(pos,f,v,e)}',flush=True)
        pos=a.particle_q.numpy(); obj(folder/'final.obj',pos,f,uv,fl)
        (folder/'resultado.json').write_text(json.dumps(dict(config=c,frames=frames,metrics=audit(pos,f,v,e),grip_vertices=len(grip)),indent=2),encoding='utf8')

def report(smoke=False):
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
    from PIL import Image
    v,f,uv,layer,fl,seam,op,n=garment(); e,_=edges(f)
    folder=OUT/('teste' if smoke else 'casos'); folder.mkdir(parents=True,exist_ok=True)
    rows=[]; results=[]
    for case in sorted(folder.glob('*')):
        if not case.is_dir(): continue
        for p in sorted(case.glob('frame_*.npz'),reverse=True):
            try:
                with np.load(p) as ck: pos=ck['pos']; frame=int(ck['frame'])
                if pos.shape!=v.shape or not np.isfinite(pos).all(): continue
                rows.append((case.name,frame,pos)); results.append(dict(case=case.name,frame=frame,**audit(pos,f,v,e))); break
            except Exception: continue
    if not rows:return
    fig,axs=plt.subplots(math.ceil((len(rows)+1)/4),4,figsize=(14,3.6*math.ceil((len(rows)+1)/4)),squeeze=False)
    for ax in axs.flat:ax.axis('off')
    axs.flat[0].imshow(Image.open(ROOT/'data/referencia.webp')); axs.flat[0].set_title('Referencia original')
    for ax,(name,fr,p) in zip(list(axs.flat)[1:],rows):
        tri=p[f]; order=np.argsort(tri[:,:,2].mean(1)); normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12); shade=.45+.5*np.abs(normal@np.array([.3,-.4,.866])); colors=np.repeat(shade[:,None],3,axis=1)
        ax.add_collection(PolyCollection(tri[order,:,:2],facecolors=colors[order],edgecolors='none')); ax.set_xlim(-.36,.36); ax.set_ylim(-.36,.36); ax.set_aspect('equal'); ax.set_title(f'Caso {name} - quadro {fr}')
    fig.tight_layout(); fig.savefig(folder/'comparativo.png',dpi=150); plt.close(fig)
    (folder/'metricas.json').write_text(json.dumps(results,indent=2),encoding='utf8')
    # Export only report + latest states, not potentially gigabytes of intermediate frames.
    output=ROOT/('ARTEZAO_V53_RELATORIO_TESTE.zip' if smoke else 'ARTEZAO_V53_RELATORIO.zip'); tmp=output.with_suffix('.tmp')
    with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
        for p in [folder/'comparativo.png',folder/'metricas.json',ROOT/'data/referencia.webp',ROOT/'data/camiseta.npz']:
            z.write(p,p.name)
        for case in folder.iterdir():
            if not case.is_dir():continue
            for p in [case/'final.obj',case/'resultado.json']+sorted(case.glob('frame_*.npz'),reverse=True)[:2]:
                if p.is_file():z.write(p,str(p.relative_to(folder)))
    os.replace(tmp,output)

def main():
    p=argparse.ArgumentParser(); p.add_argument('--geometry',action='store_true'); p.add_argument('--smoke',action='store_true'); p.add_argument('--report',action='store_true'); p.add_argument('--frames',type=int,default=480); p.add_argument('--substeps',type=int,default=10); p.add_argument('--device',default='cuda:0'); args=p.parse_args()
    if args.geometry:
        v,f,uv,layer,fl,seam,op,n=garment(); e,c=edges(f); print('vertices',len(v),'triangles',len(f),'seam',n,'boundary',sum(c==1),'nonmanifold',sum(c>2)); assert not np.any(c>2); assert np.all(np.isfinite(v)); assert len(op)>0; obj(ROOT/'camiseta_dupla_aberta.obj',v,f,uv,fl); return
    if args.report:report(args.smoke); return
    import warp as wp
    wp.init(); dev=wp.get_device(args.device)
    if not dev.is_cuda: raise RuntimeError('GPU CUDA obrigatoria; sem fallback CPU')
    OUT.mkdir(exist_ok=True)
    # OS-level lock automatically releases even after power failure/process death.
    with (OUT/'execucao.lock').open('a+b') as lock:
        if os.name=='nt':
            import msvcrt; lock.seek(0); lock.write(b'0'); lock.flush(); lock.seek(0); msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        else:
            import fcntl; fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        try:
            for c in cases()[:1 if args.smoke else 12]:
                run_case(c,8 if args.smoke else args.frames,args.substeps,args.device,args.smoke); report(args.smoke)
        except BaseException:
            traceback.print_exc(); report(args.smoke); raise
if __name__=='__main__':main()
