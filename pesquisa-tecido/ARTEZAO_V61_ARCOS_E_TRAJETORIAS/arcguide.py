"""Ring-based arc-length guide. Arc length in angular direction only; radial strain audited separately."""
import numpy as np
from scipy.interpolate import RegularGridInterpolator

def arc_guide(xy, progress, rotation, ratio, folds, height, phase, twist, radial_wave=0.06):
    r=np.linalg.norm(xy,axis=1); a=np.mod(np.arctan2(xy[:,1],xy[:,0]),2*np.pi)
    grid=np.linspace(0,max(r)*1.001,128); th=np.linspace(0,2*np.pi,1025)
    rr=grid[:,None]; aa=th[None,:]; g=np.clip(progress,0,1)
    f=0.5+0.5*np.cos(folds*(aa+phase+twist*g*(1-rr/max(grid))))
    profile=1-(1-f)**2.2
    rad=rr*ratio*(1+radial_wave*g*(2*profile-1))
    angle=aa+rotation+twist*g*(1-rr/max(grid))
    X=rad*np.cos(angle);Y=rad*np.sin(angle)
    h2=np.diff(X,axis=1)**2+np.diff(Y,axis=1)**2; dz=np.diff(profile,axis=1)
    target=2*np.pi*grid; lo=np.zeros(len(grid));hi=grid*1.2+1e-9
    for _ in range(25):
        h=(lo+hi)*.5; length=np.sqrt(h2+(h[:,None]*dz)**2).sum(1)
        lo=np.where(length<target,h,lo);hi=np.where(length>=target,h,hi)
    amp=np.minimum((lo+hi)*.5,height);Z=.022+amp[:,None]*profile
    seg=np.sqrt(h2+np.diff(Z,axis=1)**2);arc=np.c_[np.zeros(len(grid)),np.cumsum(seg,axis=1)];arc=arc/np.maximum(arc[:,-1:],1e-12)*2*np.pi
    arr=np.zeros((len(grid),len(th),3))
    for i in range(1,len(grid)):
        for j,v in enumerate((X,Y,Z)):arr[i,:,j]=np.interp(th,arc[i],v[i])
    arr[0,:,2]=.022
    return RegularGridInterpolator((grid,th),arr,bounds_error=False,fill_value=None)(np.c_[r,a])
