// ---------- Entscheidungen: Ernährung, Fitness, Schönheitsklinik, Styling, Rückgängig ----------
const kopie=x=>JSON.parse(JSON.stringify(x));
/** Größe und Gewicht aus der Figur berechnet */
const cm3=k=>Math.round((istFem(k)?167:178)*(1+((k.gr||1)-1)*1.1)+((k.r||{}).beinl||0)*7),kg3=k=>Math.round((15.5+k.fett*.2+Math.max(0,k.fett-40)*.62+Math.max(0,k.fett-150)*.9+k.mus*.065)*(cm3(k)/100)**2);
/** Aussehen vor einer Entscheidung merken, damit man sie zurücknehmen kann */
function merkVor(was,k=s.koerper){s.vor??=[];s.vor.push([was,kopie(k)]);if(s.vor.length>8)s.vor.shift()}
const rund2=(t,l,z)=>wahl(t,l[0],[...l[1],['Zurück','',z]],false);
function mEnt(){const k=s.koerper;wahl('Entscheidungen',`${cm3(k)} cm, ${kg3(k)} kg, ${bauWort(k)}. ${trend(k)}`,[
  ['Ernährung',`${KOST[k.kost][0]}, ${(ESSART[k.essart]||ESSART.normal)[0]}`,mErn],
  ['Fitness',{fit:'Ausdauer und Fitness',muskel:'Muskelaufbau',true:'Muskelaufbau'}[s.plan]||'Kein Training',mFit],
  ['Schönheitschirurg','Körperform, Gewicht, Gesicht. Wirkt sofort',mKlinik,s.haft>0],
  ['Friseur','Frisur ab 35 €, Farbe 60 €',friseur,s.haft>0||s.geld<5],['Kleidung und Accessoires','Umziehen oder Neues kaufen',mAussehen],
  ['Rückgängig machen',s.vor?.length?`Zuletzt: ${s.vor.at(-1)[0]}`:'Noch nichts verändert',()=>{const[w,a]=s.vor.pop();setzK(a);zeigFigur('Rückgängig',`„${w}“ ist zurückgenommen. Bezahltes Geld bleibt weg.`,[]);speicher()},!s.vor?.length],
  ['Ursprüngliches Aussehen','So wie am ersten Tag',()=>wahl('Ursprüngliches Aussehen','Körper, Gesicht und Haare werden wie am Anfang. Kleidung bleibt.',[['Ja, zurückverwandeln','Kostenlos',()=>{merkVor('Ursprüngliches Aussehen');const a=kopie(s.urk),n=s.koerper;for(const f of ANZIEH)a[f]=n[f];a.kost=n.kost;a.essart=n.essart;setzK(a);zeigFigur('Wie am ersten Tag','Viel Geduld, und du bist wieder ganz die alte Person.',[]);speicher()}],['Nein','',mEnt]],false)],
  ['Zurück zur Figur','',mKoerper]])}
const ANZIEH=['outfit','ob','un','of','uf','um','sch','sf','ah','ak','at','akf','akf2','akf3','uh','brille'];
function setzK(a){const k=s.koerper;for(const f in k)delete k[f];for(const f in a)if(a[f]!==undefined)k[f]=a[f]}
function mErn(){const k=s.koerper,set=(f,v)=>()=>{k[f]=v;speicher();mErn()},i=['wenig','normal','viel','sehrviel','riesig'],n=i.indexOf(k.kost);wahl('Ernährung',`${KOST[k.kost][0]}, ${(ESSART[k.essart]||ESSART.normal)[0]}. ${trend(k)} Dein Körper passt sich Tag für Tag an.`,[
  ['Mehr essen',n>=4?'Mehr geht nicht':`Dann: ${KOST[i[n+1]]?.[0]}`,set('kost',i[n+1]),n>=4],['Weniger essen',n<=0?'Weniger wäre ungesund':`Dann: ${KOST[i[n-1]]?.[0]}`,set('kost',i[n-1]),n<=0],['Ernährung beibehalten','Alles bleibt, wie es ist',mEnt],
  ...Object.entries(ESSART).map(([v,[t,u]])=>[((k.essart||'normal')===v?'✓ ':'')+t,u,set('essart',v)]),['Jetzt etwas essen',`Heute ${s.satt||0} von 4 Mahlzeiten`,mEssen,s.haft>0],['Zurück','',mEnt]])}
function mFit(){const set=v=>()=>{s.plan=v;speicher();mFit()},p=s.plan===true?'muskel':s.plan;wahl('Fitness',`Muskeln: ${Math.round(s.koerper.mus)} von 100. ${p?'Training läuft jeden Tag mit.':'Ohne Training schwinden Muskeln langsam.'}`,[
  [(p==='muskel'?'✓ ':'')+'Muskelaufbau beginnen','Schultern, Arme und Beine werden über Wochen kräftiger',set('muskel')],[(p==='fit'?'✓ ':'')+'Fitness verbessern','Gesünder und schlanker, Muskeln wachsen langsam',set('fit')],
  ['Training reduzieren',p==='muskel'?'Von Muskelaufbau auf Fitness':p==='fit'?'Training beenden':'Du trainierst gerade nicht',set(p==='muskel'?'fit':false),!p],
  L('kraft','Heute hart trainieren','Minispiel, wirkt sofort ein bisschen',()=>{const k=s.koerper;k.mus=kl(k.mus+3*(1.1-k.mus/100));k.fett=kl(k.fett-.5,6,100);tu('kraft','Training',W('Du stemmst Hanteln. Volle.',{h:4,g:2}))}),['Zurück','',mEnt]])}

// ---------- Schönheitsklinik ----------
const FORM_R=['po','vorn','brust','taille','huefte','bauch','beine','waden','arme','hals','beinl'],GES_R=['nase','lippen','wangen','kinn','ohren'];
const formPreis=(a,b)=>Math.min(15000,4500*(FORM_R.filter(f=>andersR(a,b,f)).length+((a.ds||0)!==(b.ds||0)?1:0)+(Math.abs((a.gr||1)-(b.gr||1))>.001?1:0))),gesPreis=(a,b)=>3500*(GES_R.filter(f=>andersR(a,b,f)).length+(gl(a.nase||'gerade',b.nase||'gerade')?0:1));
function zauberEd(titel,tab,preis,text){const k=s.koerper,a=kopie(k);edR=tab;k.g??=s.g;editor({titel,k,haus:s.haus,nur:[tab],ow:oberweiteGeht(k),pw:nachSchule(),spanne:tab==='chirP'?0:1,preis,geld:s.geld,verwerfen:mKlinik,fertig:()=>{const p=preis(a,k);if(!p){speicher();return mKlinik()}merkVor(titel,a);zeige();zeigFigur(titel,text,wirke({geld:-p,h:-4,g:6,a:2}));speicher()}})}
/** Oberweite gibt es nur für erwachsene Figuren nach der Schulzeit */
const nachSchule=x=>s.alter>=18,oberweiteGeht=(k,x)=>nachSchule(x)&&istFem(k);
function mKlinik(){const k=s.koerper,gew=(d,p)=>[d>0?`${d>30?'Gewaltig':d>12?'Kräftig':'Etwas'} zunehmen`:`${d<-12?'Kräftig':'Etwas'} abnehmen`,`${eur(p)}, wirkt sofort`,()=>{merkVor('Fettabsaugung und Aufbau');const v=kg3(k);k.fett=kl(k.fett+d,12,FMAX);k.basis=k.fett;zeige();zeigFigur('Fettabsaugung und Aufbau',`Nach dem Eingriff: Aus ${v} kg werden ${kg3(k)} kg.`,wirke({geld:-p,h:-3}));speicher()},s.geld<p||d<0&&k.fett<20||d>0&&k.fett>FMAX-3];
  wahl('Schönheitschirurg',`Weiße Wände, leise Musik, sehr teure Zeitschriften. Du hast ${eur(s.geld)}. Jeder Eingriff lässt sich unter „Entscheidungen“ zurücknehmen.`,[
   ['Körperformung',nachSchule()?'Oberweite, Po, Schultern, Taille, Hüfte, Beine. 4.500 € je Wert, höchstens 15.000':'Schultern, Taille, Hüfte, Beine. 4.500 € je Wert',()=>zauberEd('Körperformung','chirK',formPreis,'Zwei Wochen Schonung, dann fällt der Verband. Du bist es, nur anders.'),s.geld<4500],
   ...(oberweiteGeht(k)?[['Oberweite ändern','Größe A bis H, 4.500 €',()=>zauberEd('Oberweite','chirB',formPreis,'Ein paar Wochen Ruhe, dann sitzt das Oberteil anders. Du nickst dir im Spiegel zu.'),s.geld<4500]]:[]),
   ...(nachSchule()?[['Po ändern','Kleiner oder größer, 4.500 €',()=>zauberEd('Po','chirP',formPreis,'Es zwickt kurz, dann sitzt die Hose anders. Sitzen ist erst einmal gestrichen.'),s.geld<4500]]:[]),
   ['Fettabsaugung und Aufbau','Zu- oder abnehmen, ab 2.500 €',()=>rund2('Fettabsaugung und Aufbau',[`Jetzt ${kg3(k)} kg. ${k.fett<20?'Weniger wäre gefährlich, das macht die Klinik nicht.':''}`,[gew(-9,2500),gew(-20,4800),gew(9,2500),gew(20,4800),gew(40,8000)]],mKlinik),s.geld<2500],
   ['Gesichts-OP','Nase, Lippen, Kinn, Ohren. 3.500 € je Wert',()=>zauberEd('Gesichts-OP','chirG',gesPreis,'Die Schwellung geht zurück, und dein Spiegelbild blinzelt überrascht.'),s.geld<3500],
   ['Aussehen wiederherstellen','Letzte Veränderung oder ganz zurück',mEnt],['Zurück','',mKoerper]])}

// ---------- Kleiderschrank: Grundausstattung frei, anderes einmal kaufen ----------
const FREI={outfit:[0,1,2,3,4,5,6,7],ob:[0,3,4,5,7],un:[0,3,4,7,9,10],sch:['leder','sneaker','barfuss'],um:[0,1]},PREIS={outfit:30,ob:12,un:12,sch:10,um:20,ah:8,ak:10,at:14};
const stueckPreis=(f,v)=>!PREIS[f]||v===''||v==null||FREI[f]?.some(x=>String(x)===String(v))||(s.schrank||[]).includes(f+':'+v)?0:PREIS[f];
const kleiderPreis=(a,b)=>Object.keys(PREIS).reduce((n,f)=>n+(gl(a[f],b[f])?0:stueckPreis(f,b[f])),0);
const besitzNeu=k=>{s.schrank??=[];for(const f in PREIS)if(k[f]!=null&&k[f]!==''&&!s.schrank.includes(f+':'+k[f]))s.schrank.push(f+':'+k[f])};
const kleidungFertig=a0=>()=>{const a=JSON.parse(a0),k=s.koerper,p=kleiderPreis(a,k);if(JSON.stringify(k)!==a0)merkVor('Kleidung',a);besitzNeu(k);if(p){zeige();zeigFigur('Neu im Schrank','Die Verkäuferin faltet alles sehr ordentlich. Zu Hause ist es sofort zerknittert.',wirke({geld:-p,g:4,a:1}));speicher()}else{D().close();zeige();speicher()}};
