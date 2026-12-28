import json,numpy as np,sys
def reihe(P,h):
    A=np.array(P,float); V=[]
    for j in range(len(A)):
        q=A[np.abs(A[:,0]-A[j,0])<=h]
        if len(q)<h+3: continue
        t=(q[:,0]-A[j,0])/30; px=np.polyfit(t,q[:,1],2); pz=np.polyfit(t,q[:,2],2); re=np.sqrt(np.mean((np.polyval(px,t)-q[:,1])**2+(np.polyval(pz,t)-q[:,2])**2))
        if re<.22: V.append((A[j,0],px[1],pz[1],2*px[0],2*pz[0]))
    return np.array(V)
def werte(S):
    v={'w':[],'g':[]}; an=[]; ab=[]; dr=[]; auf=[]; st=[]
    for T in S.values():
        for t in T:
            if t['k'] not in v or len(t['P'])<20: continue
            V=reihe(t['P'],6)
            if len(V)<12: continue
            s=np.hypot(V[:,1],V[:,2]); v[t['k']]+=s.tolist(); al=(V[:,1]*V[:,3]+V[:,2]*V[:,4])/np.maximum(s,.5); aq=np.abs(V[:,1]*V[:,4]-V[:,2]*V[:,3])/np.maximum(s,.5)
            m=(s>1.5)&(s<5); an+=al[m&(al>1)].tolist(); ab+=(-al[(s>1.5)&(al<-1)]).tolist(); g=s>3.5; dr+=np.degrees(aq[g]/s[g]).tolist()
            # Zeit von <1.5 auf >5.5
            i=0
            while i<len(s):
                if s[i]<1.5:
                    j=i
                    while j<len(s) and s[j]<5.5: 
                        if s[j]<1.5: i=j
                        j+=1
                    if j<len(s): auf.append((V[j,0]-V[i,0])/30)
                    i=j
                i+=1
    q=lambda L,p:[round(float(x),1) for x in np.percentile(L,p)] if len(L) else None; al=np.array(v['w']+v['g'])
    print(' Tempo Angreifer 25/50/75/90/97 ',q(v['w'],[25,50,75,90,97])); print(' Tempo Verteidiger              ',q(v['g'],[25,50,75,90,97])); print(' Anteile steht<1 geht1-3 trabt3-5 läuft5-6.5 sprintet>6.5 %',[round(100*float(np.mean((al>=a)&(al<b)))) for a,b in ((0,1),(1,3),(3,5),(5,6.5),(6.5,99))]); print(' Antritt m/s² 50/80/95',q(an,[50,80,95]),' Bremsen 50/80/95',q(ab,[50,80,95]),' Drehen Grad/s ab 3,5 m/s 50/80/95',q(dr,[50,80,95])); print(' Sekunden von Stand auf 5,5 m/s',q(auf,[25,50,75]),len(auf))
if __name__=='__main__':
    for n,f in (('FC MOBILE','laufwege_video.json'),('WIR',sys.argv[1] if len(sys.argv)>1 else 'unser.json')): print(n); werte(json.load(open(f)))
