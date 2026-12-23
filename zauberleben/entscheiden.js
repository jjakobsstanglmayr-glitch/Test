// ---------- Entscheidungen: Ernährung, Fitness, Verwandlungszauber, Styling, Rückgängig ----------
const kopie=x=>JSON.parse(JSON.stringify(x));
/** Größe und Gewicht aus der Figur berechnet */
const cm3=k=>Math.round((istFem(k)?167:178)*(1+((k.gr||1)-1)*1.1)+((k.r||{}).beinl||0)*7),kg3=k=>Math.round((15.5+k.fett*.2+k.mus*.065)*(cm3(k)/100)**2);
/** Aussehen vor einer Entscheidung merken, damit man sie zurücknehmen kann */
function merkVor(was,k=s.koerper){s.vor??=[];s.vor.push([was,kopie(k)]);if(s.vor.length>8)s.vor.shift()}
const rund2=(t,l,z)=>wahl(t,l[0],[...l[1],['Zurück','',z]],false);
function mEnt(){const k=s.koerper;wahl('Entscheidungen',`${cm3(k)} cm, ${kg3(k)} kg, ${bauWort(k)}. ${trend(k)}`,[
  ['Ernährung',`${KOST[k.kost][0]}, ${(ESSART[k.essart]||ESSART.normal)[0]}`,mErn],
  ['Fitness',{fit:'Ausdauer und Fitness',muskel:'Muskelaufbau',true:'Muskelaufbau'}[s.plan]||'Kein Training',mFit],
  ['Schönheitschirurg','Körperform, Gewicht, Gesicht. Wirkt sofort',mZauberform,s.haft>0],
  ['Friseur','Frisur ab 15 G, Farbe 20 G',friseur,s.haft>0||s.geld<5],['Kleidung und Accessoires','Umziehen oder Neues kaufen',mAussehen],
  ['Rückgängig machen',s.vor?.length?`Zuletzt: ${s.vor.at(-1)[0]}`:'Noch nichts verändert',()=>{const[w,a]=s.vor.pop();setzK(a);zeigFigur('Rückgängig',`„${w}“ ist zurückgenommen. Bezahltes Geld bleibt weg.`,[]);speicher()},!s.vor?.length],
  ['Ursprüngliches Aussehen','So wie am ersten Tag',()=>wahl('Ursprüngliches Aussehen','Körper, Gesicht und Haare werden wie am Anfang. Kleidung bleibt.',[['Ja, zurückverwandeln','Kostenlos',()=>{merkVor('Ursprüngliches Aussehen');const a=kopie(s.urk),n=s.koerper;for(const f of ANZIEH)a[f]=n[f];a.kost=n.kost;a.essart=n.essart;setzK(a);zeigFigur('Wie am ersten Tag','Ein Wirbel aus Licht, und du bist wieder ganz die alte Person.',[]);speicher()}],['Nein','',mEnt]],false)],
  ['Zurück zur Figur','',mKoerper]])}
const ANZIEH=['outfit','ob','un','of','uf','um','sch','sf','ah','ak','at','akf','akf2','akf3','uh','brille'];
function setzK(a){const k=s.koerper;for(const f in k)delete k[f];for(const f in a)if(a[f]!==undefined)k[f]=a[f]}
function mErn(){const k=s.koerper,set=(f,v)=>()=>{k[f]=v;speicher();mErn()},i=['wenig','normal','viel','sehrviel'],n=i.indexOf(k.kost);wahl('Ernährung',`${KOST[k.kost][0]}, ${(ESSART[k.essart]||ESSART.normal)[0]}. ${trend(k)} Dein Körper passt sich Tag für Tag an.`,[
  ['Mehr essen',n>=3?'Mehr geht nicht':`Dann: ${KOST[i[n+1]]?.[0]}`,set('kost',i[n+1]),n>=3],['Weniger essen',n<=0?'Weniger wäre ungesund':`Dann: ${KOST[i[n-1]]?.[0]}`,set('kost',i[n-1]),n<=0],['Ernährung beibehalten','Alles bleibt, wie es ist',mEnt],
  ...Object.entries(ESSART).map(([v,[t,u]])=>[((k.essart||'normal')===v?'✓ ':'')+t,u,set('essart',v)]),['Jetzt etwas essen',`Heute ${s.satt||0} von 4 Mahlzeiten`,mEssen,s.haft>0],['Zurück','',mEnt]])}
function mFit(){const set=v=>()=>{s.plan=v;speicher();mFit()},p=s.plan===true?'muskel':s.plan;wahl('Fitness',`Muskeln: ${Math.round(s.koerper.mus)} von 100. ${p?'Training läuft jeden Tag mit.':'Ohne Training schwinden Muskeln langsam.'}`,[
  [(p==='muskel'?'✓ ':'')+'Muskelaufbau beginnen','Schultern, Arme und Beine werden über Wochen kräftiger',set('muskel')],[(p==='fit'?'✓ ':'')+'Fitness verbessern','Gesünder und schlanker, Muskeln wachsen langsam',set('fit')],
  ['Training reduzieren',p==='muskel'?'Von Muskelaufbau auf Fitness':p==='fit'?'Training beenden':'Du trainierst gerade nicht',set(p==='muskel'?'fit':false),!p],
  L('kraft','Heute hart trainieren','Minispiel, wirkt sofort ein bisschen',()=>{const k=s.koerper;k.mus=kl(k.mus+3*(1.1-k.mus/100));k.fett=kl(k.fett-.5,6,100);tu('kraft','Training',W('Du stemmst Kessel. Volle.',{h:4,g:2}))}),['Zurück','',mEnt]])}

// ---------- Verwandlungszauber ----------
const FORM_R=['brust','taille','huefte','bauch','beine','waden','arme','beinl'],GES_R=['nase','lippen','wangen','kinn','ohren'];
const formPreis=(a,b)=>200*(FORM_R.filter(f=>andersR(a,b,f)).length+((a.ds||0)!==(b.ds||0)?1:0)),gesPreis=(a,b)=>150*(GES_R.filter(f=>andersR(a,b,f)).length+(gl(a.nase||'gerade',b.nase||'gerade')?0:1));
function zauberEd(titel,tab,preis,text){const k=s.koerper,a=kopie(k);edR=tab;k.g??=s.g;editor({titel,k,haus:s.haus,nur:[tab],spanne:1,preis,geld:s.geld,verwerfen:mZauberform,fertig:()=>{const p=preis(a,k);if(!p)return mZauberform();merkVor(titel,a);zeige();zeigFigur(titel,text,wirke({geld:-p,h:-4,g:6,a:2}));speicher()}})}
function mZauberform(){const k=s.koerper,gew=(d,p)=>[d>0?`${d>12?'Kräftig':'Etwas'} zunehmen`:`${d<-12?'Kräftig':'Etwas'} abnehmen`,`${p} G, wirkt sofort`,()=>{merkVor('Gewichtszauber');const v=kg3(k);k.fett=kl(k.fett+d,12,95);k.basis=k.fett;zeige();zeigFigur('Gewichtszauber',`Ein Schnipsen, ein Plopp: ${v} kg werden zu ${kg3(k)} kg.`,wirke({geld:-p,h:-3}));speicher()},s.geld<p||d<0&&k.fett<20||d>0&&k.fett>92];
  wahl('Schönheitschirurg',`Hier wird gezaubert statt operiert. Du hast ${s.geld} Galleonen. Jeder Zauber lässt sich unter „Entscheidungen“ zurücknehmen.`,[
   ['Körperform-Zauber','Schultern, Taille, Hüfte, Beine. 200 G je Wert',()=>zauberEd('Körperform-Zauber','chirK',formPreis,'Der Spiegel beschlägt, dann bist du es, nur anders. „Interessante Wahl“, sagt er.'),s.geld<200],
   ['Gewichtszauber','Zu- oder abnehmen, ab 90 G',()=>rund2('Gewichtszauber',[`Jetzt ${kg3(k)} kg. ${k.fett<20?'Weniger wäre gefährlich, das verweigert der Zauber.':''}`,[gew(-9,90),gew(-20,180),gew(9,90),gew(20,180)]],mZauberform),s.geld<90],
   ['Gesichtszauber','Nase, Lippen, Kinn, Ohren. 150 G je Wert',()=>zauberEd('Gesichtszauber','chirG',gesPreis,'Es kitzelt, es knistert, und dein Spiegelbild blinzelt überrascht.'),s.geld<150],
   ['Aussehen wiederherstellen','Letzte Veränderung oder ganz zurück',mEnt],['Zurück','',mKoerper]])}

// ---------- Kleiderschrank: Grundausstattung frei, anderes einmal kaufen ----------
const FREI={outfit:[0,1,2,3,4,5,6,7],ob:[0,3,4,5,7],un:[0,3,4,7,9,10],sch:['leder','sneaker','barfuss'],um:[0,1]},PREIS={outfit:30,ob:12,un:12,sch:10,um:20,ah:8,ak:10,at:14};
const stueckPreis=(f,v)=>!PREIS[f]||v===''||v==null||FREI[f]?.some(x=>String(x)===String(v))||(s.schrank||[]).includes(f+':'+v)?0:PREIS[f];
const kleiderPreis=(a,b)=>Object.keys(PREIS).reduce((n,f)=>n+(gl(a[f],b[f])?0:stueckPreis(f,b[f])),0);
const besitzNeu=k=>{s.schrank??=[];for(const f in PREIS)if(k[f]!=null&&k[f]!==''&&!s.schrank.includes(f+':'+k[f]))s.schrank.push(f+':'+k[f])};
const kleidungFertig=a0=>()=>{const a=JSON.parse(a0),k=s.koerper,p=kleiderPreis(a,k);if(JSON.stringify(k)!==a0)merkVor('Kleidung',a);besitzNeu(k);if(p){zeige();zeigFigur('Neu im Schrank','Die Verkäuferin schnippt, und die Tüte packt sich selbst.',wirke({geld:-p,g:4,a:1}));speicher()}else{D().close();zeige();speicher()}};
