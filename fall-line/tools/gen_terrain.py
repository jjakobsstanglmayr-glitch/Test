"""Bakes the mountain: stream-power erosion -> rock relief -> snowpack relaxation.
Everything wraps, so the world tiles endlessly. Output PNG: R,G = height (16 bit), B = snow depth."""
import numpy as np, sys
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
SIZE=8192.0; HMAX=3000.0
rng=np.random.default_rng(11)

def spec_noise(n,beta,lo,hi,seed):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); 
    # spectrum laid out on low frequencies first so every resolution sees the same shape
    m=256; g=np.fft.fftfreq(m)*m; base=r.normal(size=(m,m))+1j*r.normal(size=(m,m))
    F=np.zeros((n,n),complex); idx=(g.astype(int))%n; F[np.ix_(idx,idx)]=base
    k[0,0]=1; A=k**(-beta); A[(k<lo)|(k>hi)]=0; F*=A
    x=np.fft.ifft2(F).real; return (x-x.mean())/x.std()

@njit(cache=True)
def fastscape(h,U,K,fixed,dx,dt,m,smax,its):
    n=h.shape[0]; N=n*n
    dxs=np.array([1,1,0,-1,-1,-1,0,1]); dys=np.array([0,1,1,1,0,-1,-1,-1])
    H=h.ravel().copy(); rec=np.empty(N,np.int64); L=np.empty(N); A=np.empty(N)
    Uf=U.ravel(); Kf=K.ravel(); fx=fixed.ravel(); sm=smax.ravel()
    for it in range(its):
        for i in range(N):
            if not fx[i]: H[i]+=Uf[i]*dt
        for y in range(n):
            for x in range(n):
                i=y*n+x; best=0.0; rec[i]=i; L[i]=1.0
                if fx[i]: continue
                for d in range(8):
                    j=((y+dys[d])%n)*n+(x+dxs[d])%n
                    l=dx*(1.41421356 if d&1 else 1.0); s=(H[i]-H[j])/l*(0.85+0.3*np.random.random())
                    if s>best: best=s; rec[i]=j; L[i]=l
        order=np.argsort(H)
        A[:]=dx*dx
        for q in range(N-1,-1,-1):
            i=order[q]
            if rec[i]!=i: A[rec[i]]+=A[i]
        for q in range(N):
            i=order[q]; r=rec[i]
            if r!=i:
                f=Kf[i]*dt*A[i]**m/L[i]
                H[i]=(H[i]+f*H[r])/(1+f)
                lim=H[r]+sm[i]*L[i]
                if H[i]>lim: H[i]=lim
    return H.copy().reshape(n,n)

@njit(parallel=True,cache=True)
def snowpack(R,S,dx,rep,its,fall):
    n=R.shape[0]
    for it in range(its):
        T=R+S; D=np.zeros_like(S)
        for y in prange(n):
            for x in range(n):
                acc=0.0; c=T[y,x]
                for dy in (-1,0,1):
                    for dxx in (-1,0,1):
                        if dy==0 and dxx==0: continue
                        yy=(y+dy)%n; xx=(x+dxx)%n; l=dx*(1.41421356 if dy and dxx else 1.0)
                        df=c-T[yy,xx]; ex=abs(df)-rep*l
                        fl=0.0
                        if ex>0: fl=ex*0.11
                        fl+=abs(df)*0.012                      # wind smoothing
                        if df>0: acc-=min(fl,S[y,x]*0.12)
                        else: acc+=min(fl,S[yy,xx]*0.12)
                D[y,x]=acc
        S+=D
        if it<its//2: S+=fall/(its//2)
    return S

def up(a): 
    n=a.shape[0]; p=np.pad(a,4,mode='wrap'); z=zoom(p,2,order=3,grid_mode=True,mode='nearest'); return z[8:8+2*n,8:8+2*n]

def params(n):
    y,x=np.meshgrid(np.arange(n)/n,np.arange(n)/n,indexing='ij')
    wx=x+0.035*spec_noise(n,1.9,1,24,1); wy=y+0.035*spec_noise(n,1.9,1,24,2)
    d=np.minimum(np.abs(wx-np.round(wx)),np.abs(wy-np.round(wy)))      # distance to valley net
    fixed=d<0.012
    U=0.55+0.45*np.clip(d/0.4,0,1)**0.8+0.12*spec_noise(n,1.4,2,20,3)
    K=np.exp(0.35*spec_noise(n,1.0,3,60,4))
    sm=1.12+0.28*spec_noise(n,0.9,3,90,5); sm=np.clip(sm,0.72,2.6)
    return fixed,np.clip(U,.2,2),K,sm
n=512; fixed,U,K,sm=params(n)
yy,xx=np.meshgrid(np.arange(n)/n,np.arange(n)/n,indexing='ij')
h=900*np.minimum(np.abs(xx-np.round(xx)),np.abs(yy-np.round(yy)))+4*spec_noise(n,1.2,2,60,6)  # drains everywhere, no craters
h=np.maximum(h,0); h[fixed]=0
kk=2.3e-3
h=fastscape(h,U*6,K*kk*6,fixed,SIZE/n,1.0,0.42,sm,420); print('512',h.max(),h.mean())
for its in (50,12):
    h=up(h); n*=2; fixed,U,K,sm=params(n)
    h+=spec_noise(n,0.8,60,127,7+n)*2.2; h=np.maximum(h,0)
    h=fastscape(h,U*6,K*kk*6,fixed,SIZE/n,1.0,0.42,sm,its); print(n,h.max(),h.mean())
dx=SIZE/n
g=lambda a,s:gaussian_filter(a,s,mode='wrap')
h=g(h,0.7)
# glacial widening of the valley floor
v=70+22*spec_noise(n,1.7,2,30,9); k=60.; h=k*np.logaddexp(h/k,v/k)
# craggy rock relief where it is steep, with tilted strata
gy,gx=np.gradient(np.pad(g(h,2),1,mode='wrap'),dx); sl=np.hypot(gx,gy)[1:-1,1:-1]
st=np.clip((sl-0.85)/0.5,0,1)
yy,xx=np.meshgrid(np.arange(n)*dx,np.arange(n)*dx,indexing='ij')
band=(h+18*spec_noise(n,1.2,3,100,12))/46.0; f=band-np.floor(band); terr=(np.clip((f-0.5)/0.32,0,1)-f)*46.0
h=h+st*(0.42*terr+3.4*spec_noise(n,0.45,50,127,13)); 
h=np.maximum(h*min(1,2750/h.max()),1)
S=np.zeros_like(h); S=snowpack(h,S,dx,0.98,170,7.5); T=h+S
T=np.where(S>1.5,g(T,1.0),g(T,0.45)); 
gy,gx=np.gradient(np.pad(T,1,mode='wrap'),dx); sl=np.degrees(np.arctan(np.hypot(gx,gy)))[1:-1,1:-1]
hi=T>900
print('max',T.max(),'slope pct',np.percentile(sl[hi],[10,25,50,75,90,97]),'snowfree',(S[hi]<0.8).mean())
H16=np.clip(T/HMAX*65535,0,65535).astype(np.uint16); B=np.clip(S/12*255,0,255).astype(np.uint8)
Image.fromarray(np.dstack([(H16>>8).astype(np.uint8),(H16&255).astype(np.uint8),B])).save(sys.argv[1]+'/terrain.png',optimize=True)
# preview
L=np.array([.6,.45,.45]); L/=np.linalg.norm(L); nz=1/np.sqrt(1+(gx**2+gy**2))[1:-1,1:-1]
sh=np.clip((-gx[1:-1,1:-1]*L[0]-gy[1:-1,1:-1]*L[1]+L[2])*nz,0,1)
c=np.where(S<0.8,0.45,1.0)*sh; Image.fromarray((c*255).astype(np.uint8)).save(sys.argv[2]+'/prev.png')
Image.fromarray((c*255).astype(np.uint8)[700:1300,700:1300]).resize((1000,1000)).save(sys.argv[2]+'/prev_zoom.png')
