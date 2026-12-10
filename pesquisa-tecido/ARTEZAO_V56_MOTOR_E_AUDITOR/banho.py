"""Prototype material-space wash; no arbitrary spiral texture. Arrays store pigment mass, not RGB colour."""
import numpy as np
class Banho:
    def __init__(self,n,channels=3):
        self.surface=np.zeros((n,channels));self.absorbed=np.zeros_like(self.surface);self.water=np.zeros(n);self.bath=np.zeros(channels);self.progress=0.;self.dips=0;self._entered=False
    def apply(self,ids,mass):
        mass=np.asarray(mass,float)
        if np.any(mass<0) or not np.isfinite(mass).all():raise ValueError('massa invalida')
        np.add.at(self.surface,ids,mass)
    def step(self,depth,dt,edges=(),contacts=(),wash=0.65,absorb=.25,diffuse=.1):
        """depth: fraction of each material sample submerged; contacts: pairs of actual touching samples."""
        d=np.asarray(depth,float)
        if d.shape!=self.water.shape or not np.isfinite(d).all() or np.any((d<0)|(d>1)) or not np.isfinite(dt) or dt<0 or min(wash,absorb,diffuse)<0:raise ValueError('entrada invalida')
        submerged=float(d.mean());self.progress=min(1.,self.progress+dt*submerged/3.)
        if submerged>=.65:self._entered=True
        if self._entered and submerged<=.05:self.dips+=1;self._entered=False
        self.water=np.clip(self.water+(1-self.water)*(1-np.exp(-2*d*dt))-self.water*(1-np.exp(-.3*(1-d)*dt)),0,1)
        fixed=self.surface*(1-np.exp(-absorb*self.water[:,None]*dt));self.surface-=fixed;self.absorbed+=fixed
        removed=self.surface*(1-np.exp(-wash*d[:,None]*dt));self.surface-=removed;self.bath+=removed.sum(0)
        # Pairwise conservative diffusion of mobile pigment; no bridge across unconnected panels except explicit contact.
        for pairs,k in [(edges,diffuse),(contacts,diffuse*.35)]:
            for i,j in pairs:
                if i==j:continue
                alpha=.5*(1-np.exp(-k*dt*min(self.water[i],self.water[j])));delta=(self.surface[i]-self.surface[j])*alpha;self.surface[i]-=delta;self.surface[j]+=delta
    def total(self):return self.surface.sum(0)+self.absorbed.sum(0)+self.bath
if __name__=='__main__':
    s=Banho(4);s.apply([0],[[1.,2.,3.]]);initial=s.total().copy()
    for _ in range(3):
        for i in range(10):s.step(np.ones(4),.1,[(0,1),(2,3)],[(1,2)])
        s.step(np.zeros(4),.1)
    assert s.dips==3 and np.allclose(s.total(),initial) and np.min(s.surface)>=0 and s.bath.sum()>0 and s.surface[3].sum()>0
    print('OK: 3 mergulhos, conservacao de pigmento, difusao e transferencia por contato')
