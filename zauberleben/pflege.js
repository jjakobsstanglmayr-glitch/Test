// ---------- Aussehen im laufenden Leben: Friseur, Schönheitschirurgie, Ratschläge an den Partner ----------
const gl=(a,b)=>String(a??'')===String(b??''),rw=(k,f)=>+(k.r?.[f]??0),andersR=(a,b,f)=>Math.abs(rw(a,f)-rw(b,f))>.001;
const FRISEUR=['haare','farbe','bart','brauen'];
/** Friseurpreis: nur was sich wirklich geändert hat */
const friseurPreis=(a,b)=>(!gl(a.frisur,b.frisur)||andersR(a,b,'hlang')||andersR(a,b,'hvol')?15:0)+(!gl(a.haar,b.haar)?20:0)+(!gl(a.haarw,b.haarw)||b.haarw&&!gl(a.haar2,b.haar2)?15:0)+(!gl(a.bart,b.bart)?5:0)+(!gl(a.brauen,b.brauen)||!gl(a.brf,b.brf)||andersR(a,b,'braued')||andersR(a,b,'braueh')?5:0);
function friseur(){const k=s.koerper;edR='haare';k.g??=s.g;const a=JSON.parse(JSON.stringify(k));editor({titel:'Friseur',k,haus:s.haus,nur:FRISEUR,preis:friseurPreis,geld:s.geld,verwerfen:mKoerper,fertig:()=>{const p=friseurPreis(a,k);if(!p){mKoerper();return}merkVor('Friseur',a);zeige();zeigFigur('Friseur','„Fertig!“ Die Schere verbeugt sich, der Spiegel pfeift anerkennend.',wirke({geld:-p,g:5,a:1}));speicher()}})}
// ---------- Partner ----------
/** Körper des Partners und eine Funktion, die Änderungen dauerhaft speichert */
function partnerK(pa){const x=pa.sid&&st(pa.sid);if(x)return{k:x.k,x,merk(f){Object.assign(x.k,f);const m=smw(x);m.k={...(m.k||{}),...f}}};pa.k??=neuerKoerper(pa.g);return{k:pa.k,merk(f){Object.assign(pa.k,f)}}}
/** Komplettes Aussehen des Partners setzen und dauerhaft speichern */
function setzP(pa,a){const p=partnerK(pa),k=p.k;for(const f in k)delete k[f];Object.assign(k,kopie(a));if(p.x)smw(p.x).k=kopie(a)}
/** Jeden Tag ein kleines Stück, solange ein Rat gilt */
function partnerTag(){const pa=paarVon(s);if(!pa||!pa.ess&&!pa.plan&&!pa.essart)return;const{k,merk}=partnerK(pa),v=bauWort(k),N=pa.name.split(' ')[0],m0=k.mus??25,f0=k.fett??35,
    f=kl(f0+(pa.ess||0)*.45+({suess:.12,gruen:-.1}[pa.essart]||0)-(pa.plan==='fit'?.12:0),Math.min(22,f0),Math.max(88,f0)),m=kl(m0+(pa.plan==='muskel'?.85:pa.plan==='fit'?.35:0)*(pa.essart==='protein'?1.35:1)*(1.1-m0/100),4,100),r=x=>Math.round(x*100)/100;
  merk({fett:r(f),mus:r(m)});const n=bauWort(k);if(v!==n)sag(`${N} hat sich verändert: jetzt ${n}.`,1);if(pa.ess&&(f<=22||f>=88)){pa.ess=0;sag(`${N} findet: „So, jetzt reicht es aber.“ Und isst wieder normal.`)}}
const koerperVon=pa=>pa.g==='w'?'Ihr Körper':pa.g==='m'?'Sein Körper':`Körper von ${pa.name.split(' ')[0]}`;
function ratschlaege(pa){const{k}=partnerK(pa);return[[koerperVon(pa),`${cm3(k)} cm, ${kg3(k)} kg, ${bauWort(k)}. Essen, Training, Friseur, Zauber`,()=>mPartnerK(pa)]]}
/** Alles, was du bei dir selbst ändern kannst, hier als Rat. Die andere Person entscheidet. */
function mPartnerK(pa){
  const{k,x}=partnerK(pa),N=pa.name.split(' ')[0],haus=x?x.haus:null,zu=s.haft>0,key=q=>q+pa.id,zur=()=>mPartnerK(pa),m=(t,r=[])=>wahl(pa.name,t+(r.length?'\n'+r.map(([a,b])=>[a,Math.round(b)]).filter(([,b])=>b).map(([a,b])=>`${a} ${b>0?'+':'−'}${Math.abs(b)}`).join(', '):''),[['Weiter','',zur]],false);
  pa.urk??=kopie(k);pa.vor??=[];const vorher=(was,a=k)=>{pa.vor.push([was,kopie(a)]);if(pa.vor.length>6)pa.vor.shift()};
  /** Rat geben: einmal am Tag je Thema; leicht 0..1 */
  const rat=(q,t,u,leicht,nein,ja,sp)=>L(key(q),t,u,()=>{tat(key(q));if(!ch(kl(leicht+pa.n/130,.05,.95))){naeher(pa,-7);return m(nein,wirke({g:-3}))}ja()},sp||zu);
  const pl={muskel:'Muskelaufbau',fit:'Ausdauer'}[pa.plan],art=ESSART[pa.essart]||ESSART.normal,
  laden=(titel,nur,preis,extra,text)=>{const q=kopie(k),a=kopie(k);edR=nur[0];editor({titel,k:q,haus,nur,preis,geld:s.geld,...extra,verwerfen:zur,fertig:()=>{const p=preis(a,q);if(JSON.stringify(q)===JSON.stringify(a))return zur();vorher(titel,a);setzP(pa,q);naeher(pa,6);m(text,wirke({geld:-p,g:4}));speicher()}})},
  gew=(d,p)=>[`${Math.abs(d)>12?'Kräftig':'Etwas'} ${d>0?'zunehmen':'abnehmen'}`,`${p} G, wirkt sofort`,()=>{vorher('Gewichtszauber');const v=kg3(k);partnerK(pa).merk({fett:kl((k.fett??35)+d,22,88)});m(`Ein Schnipsen, ein Plopp: Aus ${v} kg werden ${kg3(k)} kg. ${N} dreht sich staunend im Kreis.`,wirke({geld:-p,g:3}));speicher()},s.geld<p||d<0&&(k.fett??35)<=24||d>0&&(k.fett??35)>=86];
  wahl(koerperVon(pa),`${N} ist ${cm3(k)} cm groß, wiegt ${kg3(k)} kg und ist ${bauWort(k)}. ${pa.ess>0?'Isst gerade mehr. ':pa.ess<0?'Isst gerade weniger. ':''}${pl?`Trainiert: ${pl}. `:''}Du kannst nur raten, ${N} entscheidet selbst.`,[
   ['Körperfülle','',()=>{},true,k.fett??35],['Muskeln','',()=>{},true,k.mus??25],
   rat('rmehr','Rate, mehr zu essen',pa.ess>0?`${N} isst schon mehr`:'Wirkt über Wochen',.25,`„Wie bitte?“ ${N} isst aus Protest genau wie vorher.`,()=>{pa.ess=1;m(`„Gute Idee!“ ${N} nimmt ab heute immer Nachschlag.`)},pa.ess>0||k.fett>=86),
   rat('rwen','Rate, weniger zu essen',pa.ess<0?`${N} isst schon weniger`:k.fett<30?'Das wäre nicht gesund':'Wirkt über Wochen',.2,`${N} hebt eine Augenbraue. „Mein Teller, meine Sache.“`,()=>{pa.ess=-1;m(`${N} überlegt. „Na gut, einen Nachtisch weniger.“`)},pa.ess<0||k.fett<30),
   ...(pa.ess?[L(key('rso'),'Ernährung beibehalten',`Sag: „Du bist genau richtig so“`,()=>{tat(key('rso'));pa.ess=0;naeher(pa,8);m(`${N} strahlt und isst wieder ganz normal.`,wirke({g:4}))},zu)]:[]),
   ['Ernährungsweise vorschlagen',art[0],()=>wahl('Ernährungsweise',`Was schlägst du ${N} vor?`,[...Object.entries(ESSART).map(([v,[t,u]])=>rat('rart',((pa.essart||'normal')===v?'✓ ':'')+t,u,.4,`${N} schaut auf den Teller. „Danke, ich bleibe dabei.“`,()=>{pa.essart=v==='normal'?null:v;m(`${N} probiert es aus: ${t}.`)},(pa.essart||'normal')===v)),['Zurück','',zur]],false),zu],
   ['Training vorschlagen',pl||'Kein Training',()=>wahl('Training',`Wozu rätst du ${N}?`,[rat('rtr','Muskelaufbau','Wird über Wochen kräftiger',.3,`„Gewichte? Ich hebe schon Bücher.“`,()=>{pa.plan='muskel';m(`${N} stemmt ab heute Kessel. Volle.`)},pa.plan==='muskel'),rat('rtr','Ausdauer und Fitness','Schlanker und fitter',.4,`„Laufen? Wovor denn?“`,()=>{pa.plan='fit';m(`${N} dreht jetzt jeden Morgen Runden um den See.`)},pa.plan==='fit'),rat('rtr','Training beenden','Einfach mal ausruhen',.7,`„Aber es macht mir gerade Spaß!“`,()=>{pa.plan=null;m(`${N} legt die Füße hoch.`)},!pa.plan),['Zurück','',zur]],false),zu],
   L(key('rzus'),'Zusammen trainieren','Gut für euch beide, wirkt sofort ein bisschen',()=>{tat(key('rzus'));for(const q of[k,s.koerper])q.mus=kl((q.mus??25)+2.5*(1.1-(q.mus??25)/100));partnerK(pa).merk({mus:k.mus});naeher(pa,6);m(`${N} gewinnt das Wettrennen. Um eine Nasenlänge, sagst du. Um zwanzig Meter, sagt ${N}.`,wirke({h:3,g:4}))},zu),
   rat('rfri','Rate zum Friseur',`Du lädst ein. Frisur ab 15 G`,.3,`${N} fasst sich in die Haare. „Was stimmt damit nicht?“`,()=>laden('Friseur',FRISEUR,friseurPreis,{},`${N} dreht sich vor dem Spiegel hin und her. „Oh! Das bin ja ich, nur besser.“`),s.geld<15),
   ['Kleidung schenken','Outfits, Schuhe, Jacken, Accessoires',()=>laden('Geschenk',['outfit','ober','unter','kleid','schuhe','jacke','acc'],geschenkPreis,{laden:(f,v)=>v===''||v==null?0:PREIS[f]||0},`${N} zieht es sofort an und will es nie wieder ausziehen.`),zu||s.geld<8],
   rat('rform','Rate zum Körperform-Zauber','Statt Chirurg. Du zahlst, 200 G je Wert',.05,`${N} verschränkt die Arme. „Ich mag mich, wie ich bin.“`,()=>laden('Körperform',['chirK'],formPreis,{spanne:1},`Es knistert, dann schaut ${N} in den Spiegel. „Ungewohnt. Aber schön!“`),s.geld<200),
   rat('rges','Rate zum Gesichtszauber','Du zahlst, 150 G je Wert',.05,`${N} sieht dich lange an. „Mein Gesicht bleibt, wo es ist.“`,()=>laden('Gesichtszauber',['chirG'],gesPreis,{spanne:1},`${N} blinzelt. Das Spiegelbild blinzelt anders zurück.`),s.geld<150),
   rat('rgew','Rate zum Gewichtszauber','Wirkt sofort, ab 90 G',.05,`„Mit Zauberei? An mir? Vergiss es.“`,()=>wahl('Gewichtszauber',`Jetzt ${kg3(k)} kg. Womit ist ${N} einverstanden?`,[gew(-9,90),gew(-20,180),gew(9,90),gew(20,180),['Doch nicht','',zur]],false),s.geld<90),
   ['Rückgängig machen',pa.vor.length?`Zuletzt: ${pa.vor.at(-1)[0]}`:'Noch nichts verändert',()=>{const[w,a]=pa.vor.pop();setzP(pa,a);m(`„${w}“ ist zurückgenommen. Bezahltes Geld bleibt weg.`);speicher()},!pa.vor.length],
   ['Ursprüngliches Aussehen',`${N} so wie am Anfang`,()=>{vorher('Ursprüngliches Aussehen');const a=kopie(pa.urk);for(const f of ANZIEH)if(k[f]!==undefined)a[f]=k[f];else delete a[f];setzP(pa,a);pa.ess=0;m(`Ein Wirbel aus Licht, und ${N} sieht aus wie am Anfang.`);speicher()}],
   ['Zurück','',()=>mPerson(pa)]]);
  const e=D().querySelector('.di');e.classList.add('fig');e.insertAdjacentHTML('afterbegin',bildKopf(k,haus))}
const geschenkPreis=(a,b)=>Object.keys(PREIS).reduce((n,f)=>n+(gl(a[f],b[f])||b[f]==null||b[f]===''?0:PREIS[f]),0);
