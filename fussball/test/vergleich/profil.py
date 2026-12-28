import json,numpy as np,sys
from collections import defaultdict
# gemeinsames Format: Bilder mit 10 Hz: {i: {'b':(u,x),'o':0/1 Besitz, 0:[(id,u,x,vu,vx)],1:[...]}}, u = Weg zum Gegnertor aus Sicht des Menschen (Team 0)
def glatt(P,h=4,rate=30):
    A=np.array(P,float); O=[]
    for j in range(len(A)):
        q=A[np.abs(A[:,0]-A[j,0])<=h*3+.5]
        if len(q)<h+1: continue
        t=(q[:,0]-A[j,0])/rate; px=np.polyfit(t,q[:,1],1); py=np.polyfit(t,q[:,2],1); O.append((int(A[j,0]),px[1],py[1],px[0],py[0]))
    return O
def video():
    W=json.load(open('wege.json')); B={b[0]:(b[1],b[2]) for b in json.load(open('ball.json'))}; F=defaultdict(lambda:{0:[],1:[]})
    for s,n in ((0,'k'),(1,'t')):
        for id_,P in enumerate(W[n]):
            for i,x,y,vx,vy in glatt(P): F[i][s].append((id_,x,y,vx,vy))
    O={}
    for i,f in F.items():
        if i not in B or len(f[0])<8 or len(f[1])<8: continue
        links=min(f[0],key=lambda p:p[1])[1]; rechts=max(f[0],key=lambda p:p[1])[1]; l1=min(f[1],key=lambda p:p[1])[1]; r1=max(f[1],key=lambda p:p[1])[1]
        O[i]=dict(d=(l1-links)+(r1-rechts),f=f,b=B[i])
    ks=np.array(sorted(O)); D=np.array([O[i]['d'] for i in ks]); R={}
    for i in ks:
        s=1 if np.median(D[np.abs(ks-i)<600])>0 else -1   # eigene Torwartseite links -> Angriff nach rechts
        w=lambda p:(p[0],p[1] if s>0 else 105-p[1],(p[2]-34)*s,p[3]*s,p[4]*s); f=O[i]['f']; b=O[i]['b']; R[int(i)]={0:[w(p) for p in f[0]],1:[w(p) for p in f[1]],'b':(b[0] if s>0 else 105-b[0],(b[1]-34)*s)}
    I=sorted(R); KN={a[0]:a[1:] for a in json.load(open('knopf_roh.json'))}
    for i in I:
        v=[1 if KN[j][0]>55 else 0 for j in range(i-6,i+7,3) if j in KN and KN[j][1]>25 or j in KN and KN[j][0]>55]; R[i]['o']=int(np.median(v)) if v else None
        o=R[i]['o']; f=R[i]; b=f['b']
        if o is not None and min([9]+[np.hypot(p[1]-b[0],p[2]-b[1]) for p in f[o]])>2.2 and len(f[o])<11:
            j=[k for k in (i-3,i+3) if k in R]; V=[((R[k]['b'][0]-b[0])/((k-i)/30),(R[k]['b'][1]-b[1])/((k-i)/30)) for k in j]; v=np.mean(V,0) if V else (0,0)
            if np.hypot(*v)<8.5: f[o]=f[o]+[(-1,b[0],b[1],float(v[0]),float(v[1]))]
    # ohne Torhüter
    for i in I:
        for s in (0,1):
            L=R[i][s]; g=min(L,key=lambda p:p[1]) if s==0 else max(L,key=lambda p:p[1]); R[i][s]=[p for p in L if p is not g]
    return R
def kennz(R,n):
    M=defaultdict(list); lauf=defaultdict(list)
    for i,f in R.items():
        if f['o'] is None: continue
        o=f['o']; bu,bx=f['b']; att=f[o]; de=f[1-o]
        if o==1: bu=105-bu; att=[(p[0],105-p[1],p[2],-p[3],p[4]) for p in att]; de=[(p[0],105-p[1],p[2],-p[3],p[4]) for p in de]
        w=('Du' if o==0 else 'Gegner'); z='h' if bu<40 else 'm' if bu<68 else 'v'; k=lambda s,v:M[(w,s,z)].append(v)
        d=sorted((np.hypot(p[1]-bu,p[2]-bx),p) for p in att); O=d[0][1]
        if d[0][0]>3: continue
        rest=[p for _,p in d[1:]]
        if len(rest)<7 or len(de)<7: continue
        v=[np.hypot(p[3],p[4]) for p in rest]; k('Mitspieler Tempo mittel',np.mean(v)); k('Mitspieler: Anteil über 5 m/s %',100*np.mean(np.array(v)>5)); k('Mitspieler: Anteil unter 1,5 m/s %',100*np.mean(np.array(v)<1.5))
        k('Mitspieler vorwärts über 4 m/s (Anzahl)',sum(p[3]>4 for p in rest)); k('davon vor dem Ball',sum(p[3]>4 and p[1]>bu for p in rest)); k('Mitspieler im 15-m-Kreis',sum(x<15 for x,_ in d[1:])); k('1. Mitspieler m',d[1][0]); k('2. Mitspieler m',d[2][0]); k('3. Mitspieler m',d[3][0])
        frei=0
        for x,p in d[1:]:
            if x>28: continue
            g=min(np.hypot(q[1]-p[1],q[2]-p[2]) for q in de); l=max(x,.1); weg=min([9]+[abs((q[1]-bu)*(p[2]-bx)-(q[2]-bx)*(p[1]-bu))/l for q in de if 0<((q[1]-bu)*(p[1]-bu)+(q[2]-bx)*(p[2]-bx))/l<l]); frei+=g>2.5 and weg>1.5
        k('frei anspielbar bis 28 m',frei); k('Mitspieler vor dem Ball',sum(p[1]>bu+2 for p in rest)); us=[p[1] for p in att]; xs=[p[2] for p in att]; k('Angriff Länge',np.percentile(us,95)-np.percentile(us,5)); k('Angriff Breite',max(xs)-min(xs))
        dd=sorted(np.hypot(p[1]-bu,p[2]-bx) for p in de); k('Verteidiger 1 m',dd[0]); k('Verteidiger 2 m',dd[1]); k('Verteidiger im 10-m-Kreis',sum(x<10 for x in dd)); vd=[np.hypot(p[3],p[4]) for p in de]; k('Verteidiger Tempo mittel',np.mean(vd)); k('Verteidiger über 5 m/s %',100*np.mean(np.array(vd)>5)); ud=sorted([p[1] for p in de],reverse=True); k('letzte Kette vor Ball m',np.mean(ud[:4])-bu); k('Block Länge',ud[0]-ud[-1]); k('höchster Stürmer zu Abseitslinie',max(us)-ud[0]); k('Verteidiger hinter Ball',sum(u>bu for u in ud)); k('Ballführer Tempo',np.hypot(O[3],O[4]))
    return M
if __name__=='__main__':
    V={int(k):{0:v['0'],1:v['1'],'b':v['b'],'o':v['o']} for k,v in json.load(open('spiel_video.json')).items()}; print(len(V),'Bilder; Besitz Du',sum(f['o']==0 for f in V.values()),'Gegner',sum(f['o']==1 for f in V.values()))
    A=kennz(V,'v'); U=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'unser.json')); U={int(k):{0:v['0'],1:v['1'],'b':v['b'],'o':v['o']} for k,v in U.items()}; C=kennz(U,'u')
    for w in ('Du','Gegner'):
        print(f'\n{w} am Ball: FC Mobile | wir (hinten, Mitte, vorne); n =',[len(A[(w,"1. Mitspieler m",z)]) for z in 'hmv'],[len(C[(w,"1. Mitspieler m",z)]) for z in 'hmv'])
        for s in dict.fromkeys(k[1] for k in A):
            f=lambda M,z:f'{np.mean(M[(w,s,z)]):5.1f}' if M[(w,s,z)] else '  -  '
            print(f'  {s:38}',' '.join(f'{f(A,z)} |{f(C,z)}   ' for z in 'hmv'))
