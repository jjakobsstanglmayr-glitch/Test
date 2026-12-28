import json,numpy as np,sys
from tempo import reihe
def kurven(S,n):
    zeit=0; hoch=[]; runter=[]; w=[]; wechsel=0
    for T in S.values():
        for t in T:
            if t['k'] not in 'wg' or len(t['P'])<20: continue
            V=reihe(t['P'],5)
            if len(V)<15: continue
            i=V[:,0].astype(int); s=np.hypot(V[:,1],V[:,2]); F=np.arange(i[0],i[-1]+1); s=np.interp(F,i,s); s=np.convolve(np.pad(s,2,'edge'),np.ones(5)/5,'valid'); zeit+=len(s)/30
            for a,b,L in ((2,4.5,hoch),(4.5,2,runter)):
                j=0
                while j<len(s)-1:
                    if (a<b and s[j]<=a<s[j+1]) or (a>b and s[j]>=a>s[j+1] and False): 
                        k=j
                        while k<len(s) and s[k]<b and s[k]>a-.3: k+=1
                        if k<len(s) and s[k]>=b: L.append(np.pad(s[j:j+31],(0,max(0,31-len(s[j:j+31]))),constant_values=np.nan)); j=k
                    if a>b and s[j]>=a>s[j+1]:
                        k=j+1
                        while k<len(s) and s[k]>b and s[k]<a+.3: k+=1
                        if k<len(s) and s[k]<=b: L.append(np.pad(s[j:j+31],(0,max(0,31-len(s[j:j+31]))),constant_values=np.nan)); j=k
                    j+=1
            # Tempowechsel: Ausschläge über 2 m/s hin und zurück
            e=s[0]; r=0
            for x in s:
                if r>=0 and x<e-2: wechsel+=1; r=-1; e=x
                elif r<=0 and x>e+2: wechsel+=1; r=1; e=x
                elif (r>0 and x>e) or (r<0 and x<e): e=x
    f=lambda L:' '.join(f'{x:.1f}' for x in np.nanmedian(np.array(L),0)[::3]) if L else '-'
    print(n,f'{zeit:.0f} Spieler-Sekunden | Antritte je Spieler-Minute {60*len(hoch)/zeit:.1f} | Tempowechsel je Minute {60*wechsel/zeit:.0f}\n  Anlaufen ab 2 m/s, alle 0,1 s: {f(hoch)} (n={len(hoch)})\n  Abbremsen ab 4,5: {f(runter)} (n={len(runter)})')
for n,f in (('FC MOBILE','laufwege_video.json'),('WIR',sys.argv[1] if len(sys.argv)>1 else 'unser.json')): kurven(json.load(open(f)),n)
