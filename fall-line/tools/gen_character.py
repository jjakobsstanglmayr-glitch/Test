"""Builds the rider: every garment is a smooth SDF, meshed separately, skinned to 16 bones, AO baked.
Rest pose: y up, facing +z, rider's left is +x."""
import numpy as np, json, base64, sys
from multiprocessing import Pool
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
V=lambda *a:np.array(a,np.float32)
ad=V(.70,-.714,0); 
J=dict(pelvis=V(0,.98,0),spine=V(0,1.12,-.005),chest=V(0,1.30,-.01),neck=V(0,1.52,-.005),top=V(0,1.76,.02))
for s,k in((1,'L'),(-1,'R')):
    m=V(s,1,1); sh=V(.185,1.455,-.01)
    J['sh'+k]=sh*m; J['el'+k]=(sh+ad*.285)*m; J['wr'+k]=(sh+ad*.545)*m; J['ha'+k]=(sh+ad*.65)*m
    J['hip'+k]=V(.095,.95,0)*m; J['kn'+k]=V(.125,.53,.015)*m; J['an'+k]=V(.14,.10,-.01)*m; J['to'+k]=V(.15,.05,.17)*m
BONES=[('pelvis','spine'),('spine','chest'),('chest','neck'),('neck','top')]
for k in 'LR': BONES+=[('sh'+k,'el'+k),('el'+k,'wr'+k),('wr'+k,'ha'+k)]
for k in 'LR': BONES+=[('hip'+k,'kn'+k),('kn'+k,'an'+k),('an'+k,'to'+k)]
def cap(p,a,b,ra,rb,sq=(1,1,1)):
    sq=V(*sq); q=p*sq; a=a*sq; b=b*sq; d=b-a; t=np.clip(((q-a)@d)/max(d@d,1e-9),0,1)
    return np.linalg.norm(q-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r):
    r=V(*r); q=(p-V(*c)); k=np.linalg.norm(q/r,axis=-1); g=np.linalg.norm(q/(r*r),axis=-1)+1e-6; return k*(k-1)/g
def box(p,c,h,r,tilt=0):
    q=p-V(*c); 
    if tilt: cs,sn=np.cos(tilt),np.sin(tilt); q=np.stack([q[...,0],q[...,1]*cs-q[...,2]*sn,q[...,1]*sn+q[...,2]*cs],-1)
    d=np.abs(q)-(V(*h)-r); return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r
def su(k,*ds):
    o=ds[0]
    for d in ds[1:]:
        h=np.clip(.5+.5*(d-o)/k,0,1); o=d*(1-h)+o*h-k*h*(1-h)
    return o
def noise(p,seed,f):
    r=np.random.default_rng(seed); o=0
    for i in range(7):
        k=r.normal(size=3); k*=f*(.7+.8*r.random())/np.linalg.norm(k); w=r.normal(size=3)*f*.5
        o=o+np.sin(p@k.astype(np.float32)+1.4*np.sin(p@w.astype(np.float32)+r.random()*6)+r.random()*6.28)
    return o/7
def folds(p,a,b,seed,amp,f=62):
    """cloth rings bunching around a limb, strongest toward b"""
    d=(b-a); L=np.linalg.norm(d); d=d/L; t=(p-a)@d; n=noise(p,seed,16)
    s=np.sin(t*f+5.5*n+3*noise(p,seed+9,9)); w=np.exp(-((t-L)/.10)**2)+.35*np.exp(-((t)/.12)**2)
    return amp*(np.abs(s)**1.5*np.sign(s))*np.clip(w,0,1)
def jacket(p):
    d=su(.07,ell(p,(0,1.34,-.005),(.205,.215,.142)),ell(p,(0,1.10,0),(.180,.25,.138)),ell(p,(0,.99,0),(.195,.14,.15)),ell(p,(0,1.44,-.015),(.212,.082,.110)),ell(p,(0,.92,-.005),(.190,.16,.150)))
    d=su(.04,d,cap(p,V(0,1.49,-.01),V(0,1.565,.005),.092,.082))
    d=su(.05,d,ell(p,(0,1.492,-.118),(.128,.092,.070)))      # hood, rolled
    w=.006*noise(p,3,26)+.004*noise(p,4,55)
    # waist gather and hem
    w=w+.007*np.sin(p[...,1]*85+5*noise(p,5,11))*np.exp(-((p[...,1]-.90)/.05)**2)
    for i,k in enumerate('LR'):
        a,b,c=J['sh'+k],J['el'+k],J['wr'+k]
        arm=su(.03,cap(p,a,b,.082,.071),cap(p,b,c,.072,.055))
        d=su(.055,d,arm); w=w+folds(p,a,b,20+i,.0075)*(np.abs(p[...,0])>.2)+folds(p,b,c,30+i,.006)*(arm<.05)
    d=d+w
    d=np.maximum(d,-(p[...,1]-.870-.014*np.cos(p[...,0]*9)))
    zip_=np.abs(p[...,0]); return d-.0035*np.exp(-(zip_/.008)**2)*(p[...,2]>0)
def pants(p):
    d=su(.05,ell(p,(0,.965,0),(.168,.12,.128)),ell(p,(0,.90,-.03),(.15,.10,.12))); w=.005*noise(p,6,24)+.0035*noise(p,7,52)
    for i,k in enumerate('LR'):
        a,b,c=J['hip'+k],J['kn'+k],J['an'+k]+V(0,.10,0)
        leg=su(.04,cap(p,a,b,.112,.095),cap(p,b,c,.094,.104)); m=(p[...,0]>0) if k=='L' else (p[...,0]<=0)
        d=su(.035,d,leg); w=w+(folds(p,a,b,40+i,.008,55)+folds(p,b,c,50+i,.014,48))*m
    d=np.maximum(d+w,.011-np.abs(p[...,0])-np.maximum(0,p[...,1]-.85)*.8)   # two legs, however baggy
    return np.maximum(d,-(p[...,1]-.175))
def gloves(p):
    o=1e3
    for k,s in(('L',1),('R',-1)):
        wr,ha=J['wr'+k],J['ha'+k]; d=(ha-wr)/np.linalg.norm(ha-wr); f=V(0,0,1); inn=np.cross(d,f)*s   # palm faces the body
        inn=inn if inn[0]*s<0 else -inn
        g=su(.02,cap(p,wr-d*.055,wr+d*.01,.050,.046),cap(p,wr+d*.01,wr+d*.07,.042,.044,))
        for i in range(4):
            z=f*(-.036+.024*i); a=wr+d*.085+z; b=a+d*.034+inn*.012; c=b+inn*.036-d*.006; e=c-d*.03+inn*.004
            g=su(.010,g,cap(p,a,b,.0145,.014),cap(p,b,c,.014,.0135),cap(p,c,e,.0135,.012))
        t=wr+d*.03+f*.036+inn*.012; g=su(.014,g,cap(p,t,t+d*.034+f*.012+inn*.022,.0165,.0145),cap(p,t+d*.034+f*.012+inn*.022,t+d*.055-f*.004+inn*.042,.0145,.012))
        o=np.minimum(o,g)
    return o+.0012*noise(p,8,120)
def boots(p):
    o=1e3
    for k in 'LR':
        a=J['an'+k]; t=J['to'+k]; m=V(a[0],0,0)
        shaft=cap(p,a+V(0,-.02,-.012),a+V(0,.20,.022),.064,.069,(1,1,.9))
        foot=su(.03,box(p,(a[0],.052,.055),(.050,.052,.150),.036),box(p,(a[0],.085,.02),(.047,.055,.085),.04,.35))
        b=su(.035,shaft,foot); b=np.maximum(b,p[...,1]-.33)
        for y,z in((.075,.105),(.105,.06),(.165,.0),(.225,.0)):
            r=box(p,(a[0]+(.045 if k=='L' else -.045),y,z+.03),(.022,.008,.030),.005); b=np.minimum(b,r)
        b=np.minimum(b,box(p,(a[0],.010,.050),(.044,.012,.155),.006)); o=np.minimum(o,b)
    return o
def helmet(p):
    d=su(.03,ell(p,(0,1.685,-.012),(.118,.128,.142)),ell(p,(0,1.63,-.045),(.108,.10,.108)))
    cut=box(p,(0,1.605,.11),(.105,.088,.115),.05); d=np.maximum(d,-cut)
    d=su(.012,d,box(p,(0,1.700,.112),(.075,.008,.030),.008,-.25))
    for x in(-.055,-.02,.02,.055): d=np.maximum(d,-ell(p,(x,1.80-abs(x)*.35,-.03),(.008,.03,.045)))
    ear=np.minimum(ell(p,(.112,1.625,-.005),(.028,.055,.048)),ell(p,(-.112,1.625,-.005),(.028,.055,.048)))
    strap=np.maximum(np.abs(ell(p,(0,1.672,-.008),(.124,.155,.150)))-.004,np.abs(p[...,1]-1.652+.1*np.minimum(p[...,2],0)*.3)-.019)
    return np.minimum(su(.012,d,ear),np.maximum(strap,p[...,2]-.075))
def beanie(p):
    a=np.arctan2(p[...,0],p[...,2]+.02); tilt=p[...,1]+.22*np.minimum(p[...,2],.03)
    d=su(.03,ell(p,(0,1.685,-.014),(.103,.116,.119)),ell(p,(0,1.782,-.052),(.058,.034,.058)))-.0022*np.sin(a*46)
    d=np.maximum(d,-(tilt-1.688)); cuff=np.maximum(np.abs(ell(p,(0,1.685,-.014),(.109,.140,.125)))-.0075-.002*np.sin(a*46),np.abs(tilt-1.700)-.024)
    strap=np.maximum(np.abs(ell(p,(0,1.672,-.008),(.124,.155,.150)))-.004,np.abs(p[...,1]-1.652+.1*np.minimum(p[...,2],0)*.3)-.019)
    return np.minimum(su(.006,d,cuff),np.maximum(strap,p[...,2]-.075))
def goggles(p): 
    l=np.maximum(ell(p,(0,1.648,.040),(.102,.062,.092)),-(p[...,2]-.045)); n=cap(p,V(0,1.575,.155),V(0,1.60,.125),.016,.022); return np.maximum(l,-n)
def frame(p):
    o=ell(p,(0,1.648,.030),(.108,.070,.092)); return np.maximum(np.maximum(o,-(p[...,2]-.03)),p[...,2]-.085)
def face(p):
    return su(.02,ell(p,(0,1.62,.005),(.080,.105,.100)),ell(p,(0,1.575,.075),(.045,.045,.045)),ell(p,(0,1.590,.112),(.016,.024,.020)),cap(p,V(0,1.50,0),V(0,1.57,.0),.072,.072))+.0025*np.sin(p[...,1]*190+3*noise(p,2,18))*(p[...,1]<1.57)
def pack(p):
    d=su(.03,box(p,(0,1.27,-.180),(.118,.190,.055),.045),box(p,(0,1.20,-.222),(.088,.085,.022),.02))+.003*noise(p,12,34)
    for s in(1,-1):
        a=V(s*.095,1.478,-.12); pts=[a,V(s*.105,1.548-.01,-.02),V(s*.108,1.44,.112),V(s*.112,1.30,.150),V(s*.15,1.16,.115),V(s*.19,1.12,-.03),V(s*.12,1.10,-.16)]
        for u,v in zip(pts,pts[1:]): d=np.minimum(d,cap(p,u,v,.017,.017))
    return np.minimum(d,cap(p,V(-.112,1.36,.142),V(.112,1.36,.142),.010,.010))
PARTS=[('jacket',jacket,(-.68,.76,-.26),(.68,1.62,.22),.0085,[0,1,2,4,5,7,8,10,13]),('pants',pants,(-.32,.15,-.23),(.32,1.11,.23),.0085,[0,10,11,13,14]),
 ('gloves',gloves,(-.72,.90,-.10),(.72,1.18,.10),.0055,[5,6,8,9]),('boots',boots,(-.24,-.02,-.16),(.24,.35,.24),.0075,[11,12,14,15]),
 ('helmet',helmet,(-.17,1.48,-.2),(.17,1.85,.19),.0065,[3]),('lens',goggles,(-.13,1.55,.03),(.13,1.74,.16),.005,[3]),('frame',frame,(-.13,1.55,.0),(.13,1.75,.15),.0055,[3]),
 ('face',face,(-.11,1.42,-.12),(.11,1.75,.16),.0075,[3]),('pack',pack,(-.24,1.0,-.33),(.24,1.60,.2),.0085,[2]),('beanie',beanie,(-.17,1.58,-.2),(.17,1.86,.17),.0050,[3])]
SOLID=[jacket,pants,gloves,boots,helmet,face,pack]
def grid(lo,hi,s): 
    ax=[np.arange(l,h+s,s,dtype=np.float32) for l,h in zip(lo,hi)]; return ax,np.stack(np.meshgrid(*ax,indexing='ij'),-1)
def build(i):
    name,f,lo,hi,s,bones=PARTS[i]; s*=1.33; _,g=grid(lo,hi,s); d=f(g)
    v,t,_,_=marching_cubes(d,0,spacing=(s,)*3); v=(v+np.array(lo)).astype(np.float32); t=t[:,::-1]
    # drop hidden specks/degenerates
    e=.004; n=np.stack([f(v+V(*(e*(j==c) for c in range(3))))-f(v-V(*(e*(j==c) for c in range(3)))) for j in range(3)],-1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (fn*n[t[:,0]]).sum()<0: t=t[:,::-1]
    ao=np.ones(len(v))
    for r,w in((.015,.35),(.04,.35),(.09,.35)):
        q=v+n*r; m=np.min([h(q) for h in SOLID],axis=0); ao-=w*np.clip(1-m/r,0,1)
    W=np.zeros((len(v),16)); 
    for b in bones:
        a,c=J[BONES[b][0]],J[BONES[b][1]]; W[:,b]=1/(np.maximum(cap(v,a,c,0,0),.012)**5)
    if name=='jacket':  # torso must not follow the arms
        x=np.abs(v[:,0]); k=np.clip((x-.15)/.10,0,1)[:,None]; W/=W.sum(1,keepdims=True); W[:,[4,5,7,8]]*=k**1.3; W[:,[0,1,2]]*=(1-k*.0)
        for bs,s0 in(([4,5],1),([7,8],-1)): W[np.ix_(v[:,0]*s0<0,bs)]=0
        leg=v[:,1]<.97; W[np.ix_(~leg,[10,13])]=0; W[:,[10,13]]*=np.clip((.99-v[:,1])/.16,0,1)[:,None]*.42; W[:,0]+=W.sum(1)*.35*leg
        for b,s0 in((10,1),(13,-1)): W[v[:,0]*s0<-.02,b]=0
        far=x>.27; W[np.ix_(far,[0,1,2])]=0
    if name in('pants','boots','gloves'):
        side=v[:,0]>0
        for L,R in(([5,6],[8,9]),([10,11,12],[13,14,15])): W[np.ix_(side,R)]=0; W[np.ix_(~side,L)]=0
    W/=W.sum(1,keepdims=True)+1e-12; o=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True)
    wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1)
    return i,v,n,np.clip(ao,.12,1),o.astype(np.uint8),wq.astype(np.uint8),t
if __name__=='__main__':
    with Pool(4) as P: R=P.map(build,range(len(PARTS)),chunksize=1)
    # everything from the hips up a little smaller: long legs, small head, easy shoulders
    SC=.925; O=np.array([0,.95,0],np.float32)
    def shrink(i,v):
        if PARTS[i][0]=='boots': return v
        k=np.clip((v[:,1]-.86)/.10,0,1)[:,None] if PARTS[i][0]=='pants' else 1.0
        return (O+(v-O)*(1+(SC-1)*k)).astype(np.float32)
    R=[(i,shrink(i,v),n,ao,o,w,t) for i,v,n,ao,o,w,t in R]
    for k in J:
        if k[:2] in('pe','sp','ch','ne','to','sh','el','wr','ha') and k not in('toL','toR'): J[k]=O+(J[k]-O)*SC
    base=0; A=[[] for _ in range(7)]
    for i,v,n,ao,o,w,t in R:
        print(PARTS[i][0],len(v),len(t)); 
        for a,x in zip(A,(v,n,ao,o,w,t+base,np.full(len(v),i,np.uint8))): a.append(x)
        base+=len(v)
    v,n,ao,o,w,t,m=[np.concatenate(a) for a in A]; print('total',len(v),len(t))
    b=lambda a:base64.b64encode(a.tobytes()).decode()
    json.dump(dict(count=len(v),scale=2/32767,parts=[p[0] for p in PARTS],bones=[[J[a].tolist(),J[c].tolist()] for a,c in BONES],
      pos=b(np.round(v/2*32767).astype('<i2')),nrm=b(np.round(n*127).astype(np.int8)),ao=b(np.round(ao*255).astype(np.uint8)),mat=b(m),bi=b(o),bw=b(w),idx=b(t.astype('<u4' if len(v)>65535 else '<u2'))),open(sys.argv[1]+'/rider.json','w'))
