// ---------- Fünf Leben: jedes hat einen eigenen Speicherplatz, im Browser und im Claude-Konto ----------
const PLAETZE=5,PK=n=>n===1?KEY:KEY+n;let platz=1,lager={},doks=null,wartet={},laedtHoch=false,uhrH=0;
const merkAktiv=()=>{try{localStorage.setItem(KEY+'-aktiv',platz)}catch{}};
/** Inhalt eines Platzes lesen: {s,jahrStand,...} oder null */
const lies=n=>{try{const o=JSON.parse(lager[n].stand);return o.s?.v===2?o:null}catch{return null}};
function schreib(n,p){lager[n]=p;try{localStorage.setItem(PK(n),JSON.stringify(p))}catch{}wartet[n]=p;if(doks){clearTimeout(uhrH);uhrH=setTimeout(hoch,1200)}}
speicher=function(){schreib(platz,paket());merkAktiv()};
hoch=async function(){if(laedtHoch||!doks)return;laedtHoch=true;let fehl=0;for(const n of Object.keys(wartet)){const p=wartet[n];delete wartet[n];try{await doks[n].set(p)}catch{fehl=1;wartet[n]??=p}}laedtHoch=false;if(Object.keys(wartet).length){clearTimeout(uhrH);uhrH=setTimeout(hoch,fehl?4000:300)}};
/** Einen Platz auf den Bildschirm holen */
function oeffne(n){platz=n;merkAktiv();plan=[];if(D().open)D().close();const o=lies(n);s=o?o.s:null;jahrStand=o?.jahrStand||null;neu=null;schSaat='';SCH=[];if(s)ergaenze();$('#app').innerHTML='';zeige();if(s?.tot)ende()}
function wechsle(n){if(n===platz&&s)return schliess();if(s){speicher();hoch()}oeffne(n)}
const freierPlatz=()=>{for(let n=1;n<=PLAETZE;n++)if(n!==platz&&!lies(n))return n;return 0};
const lebenText=x=>`${x.tot?'Verstorben':`${x.alter} Jahre`}, ${x.haus||'noch kein Haus'}, ${x.tot?'Leben abgeschlossen':!x.haus?'kurz vor Hogwarts':x.schule&&x.alter<25?'in Hogwarts':'nach Hogwarts'}`;
los=async function(){
  $('#app').innerHTML='<div class=start><h1>Zauberleben</h1><p role=status>Deine Leben werden geladen.</p></div>';
  const alle=Array.from({length:PLAETZE},(_,i)=>i+1);for(const n of alle)try{lager[n]=JSON.parse(localStorage.getItem(PK(n)))||undefined}catch{}
  let akt=0;try{akt=+localStorage.getItem(KEY+'-aktiv')||0}catch{}
  const cl=window.claude;
  if(cl?.use){cl.use('sample').then(x=>{sample=x}).catch(()=>{});
    const k=await Promise.race([(async()=>{const[db,u]=await Promise.all([cl.use('db'),cl.use('user')]),id=await u?.id();if(!db||!id)return null;const d={},v={};await Promise.all(alle.map(async n=>{d[n]=db.doc(`data/users/${id}/leben${n===1?'':n}`);const x=await d[n].get();if(!x.exists&&x.metadata?.fromCache)throw 0;v[n]=x.exists?x.data():null}));return{d,v}})().catch(()=>null),new Promise(r=>setTimeout(()=>r(null),8000))]);
    if(k){doks=k.d;for(const n of alle){const c=k.v[n],l=lager[n];if(c&&(!l||c.zeit>l.zeit)){lager[n]=c;try{localStorage.setItem(PK(n),JSON.stringify(c))}catch{}}else if(l&&(!c||l.zeit>c.zeit))wartet[n]=l}if(Object.keys(wartet).length)uhrH=setTimeout(hoch,1500)}}
  // Frühere Leben und KI-Schalter vom neuesten Stand übernehmen
  const nach=alle.filter(n=>lager[n]).sort((a,b)=>lager[b].zeit-lager[a].zeit);for(const n of nach)try{const o=JSON.parse(lager[n].stand);ahnen=o.ahnen||[];kiAn=!!o.kiAn;break}catch{}
  if(!akt||!lies(akt))akt=nach.find(n=>lies(n))||akt||1;oeffne(akt)};

mNeu=function(){const alt=jahrStand&&(()=>{try{return JSON.parse(jahrStand)}catch{return null}})();if(s)speicher();
  wahl('Meine Leben',`Du kannst bis zu ${PLAETZE} Leben gleichzeitig spielen und jederzeit wechseln. Jedes wird für sich gespeichert.`,[
   ...Array.from({length:PLAETZE},(_,i)=>i+1).map(n=>{const x=n===platz?s:lies(n)?.s;return x?[`${n===platz?'▶ ':''}${x.name}`,(n===platz?'Spielst du gerade. ':'')+lebenText(x),()=>wechsle(n)]:[`Platz ${n}: neues Leben`,'In Hogwarts oder danach, du entscheidest',()=>wechsle(n)]}),
   ...(alt&&alt.haus&&schule()?[[`${sj()}. Schuljahr noch einmal spielen`,'Zurück zum 1. September dieses Jahres',()=>wahl('Dieses Schuljahr zurücksetzen?','Alles seit dem 1. September dieses Jahres geht verloren.',[['Ja, zurück an den Anfang','',()=>{D().close();plan=[];s=alt;ergaenze();zeige();speicher()}],['Doch nicht','',mNeu]],false)]]:[]),
   ...(s?[['Dieses Leben löschen',`Macht Platz ${platz} wieder frei`,()=>wahl('Wirklich löschen?',`Das Leben von ${s.name} ist dann unwiderruflich weg. Die anderen Leben bleiben.`,[['Ja, löschen','',loesche],['Doch nicht','',mNeu]],false)]]:[])]);
  D().querySelectorAll('.di>.o[data-i]').forEach((b,i)=>{const x=i<PLAETZE&&(i+1===platz?s:lies(i+1)?.s);if(!x)return;const e=b.querySelector('.sy');if(e){e.outerHTML=`<span class=lk>${kopf({g:x.g,...x.koerper},x.haus,52)}</span>`}})};
function loesche(){s=null;jahrStand=null;plan=[];speicher();const n=[1,2,3,4,5].find(n=>n!==platz&&lies(n));if(D().open)D().close();if(n)oeffne(n);else{$('#app').innerHTML='';zeige()}}
/** Auf der Startseite zu vorhandenen Leben zurück */
const startAlt=start;start=function(){startAlt();const l=[1,2,3,4,5].filter(n=>n!==platz&&lies(n));if(!l.length)return;const e=document.createElement('div');e.className='andere';e.innerHTML=`<b>Weiterspielen</b>${l.map(n=>{const x=lies(n).s;return`<button class="o mitbild" data-pl=${n}>${kopf({g:x.g,...x.koerper},x.haus,46)}<span>${esc(x.name)}<small>${esc(lebenText(x))}</small></span></button>`}).join('')}`;$('.start .trio').before(e);e.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>oeffne(+b.dataset.pl))};
const endeAlt=ende;ende=function(){endeAlt();const l=[1,2,3,4,5].some(n=>n!==platz&&lies(n));if(!l||!D().open)return;const b=document.createElement('button');b.className='o';b.innerHTML='Anderes Leben spielen<small>Zu deinen gespeicherten Leben</small>';b.onclick=mNeu;D().querySelector('.di').append(b)};

// ---------- Als Kind spielen, während der Elternteil weiterlebt ----------
const erbeAlt=erbeStart,alsKindAlt=alsKind;let beide=0;
erbeStart=function(k){beide=0;if(k.platz&&lies(k.platz)?.s?.name===k.name)return wahl(k.name,`${k.name.split(' ')[0]} hat schon ein eigenes Leben.`,[['Dorthin wechseln',lebenText(lies(k.platz).s),()=>wechsle(k.platz)],['Zurück','',()=>s.tot?ende():mFamilie()]],false);if(s.tot)return erbeAlt(k);
  const p=freierPlatz(),N=k.name.split(' ')[0];wahl(`Als ${N} spielen`,`Was passiert mit deinem Leben als ${s.name}?`,[['Beide Leben behalten',p?`${s.name.split(' ')[0]} lebt weiter. ${N} bekommt Platz ${p} und einen Teil deines Geldes`:`Alle ${PLAETZE} Plätze sind belegt. Lösche zuerst ein Leben`,()=>{beide=p;erbeAlt(k)},!p],['Alles vererben',`Du spielst nur noch als ${N}, mit halbem Geld und deinem Besitz`,()=>erbeAlt(k)],['Abbrechen','',mFamilie]],false)};
alsKind=function(k,gen,orient){if(!beide)return alsKindAlt(k,gen,orient);const p=beide,alt=s;beide=0;const gabe=Math.max(20,Math.min(2000,Math.round(Math.max(0,alt.geld)*.2))),b=alt.besitz,g=alt.geld,t=alt.testament,d=alt.dinge,z=alt.gezaehlt;
  k.platz=p;alt.geld=Math.max(0,g-gabe);speicher();
  // Für den Start des Kindes: nur die Gabe, kein Besitz, keine Gegenstände
  alt.geld=gabe*2;alt.besitz=[];alt.testament=[];alt.gezaehlt=1;platz=p;merkAktiv();const kk=kopie(k);delete kk.platz;const vorigeKinder=alt.kinder;alt.kinder=alt.kinder.map(x=>x===k?kk:x);alsKindAlt(kk,gen,orient);alt.kinder=vorigeKinder;alt.geld=g;alt.besitz=b;alt.testament=t;alt.dinge=d;alt.gezaehlt=z;
  s.eltern=1;sag(`${alt.name.split(' ')[0]} lebt weiter. Oben links unter „Neu“ kannst du jederzeit wechseln.`);zeige();speicher()};
