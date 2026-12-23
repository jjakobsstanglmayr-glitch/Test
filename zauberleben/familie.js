// ---------- Zurück nach Hogwarts ----------
const darfZurueck=()=>!s.schule&&s.flog&&s.alter<25&&s.haus&&!s.haft&&!s.tot;
function zurueckGespraech(){
  const portraet=s.dtot||s.gen,wer=portraet?'McGonagall':'Dumbledore';s.zg=s.tag;
  wahl(`Gespräch mit ${wer}`,`${portraet?'McGonagall sieht dich über den Schreibtisch hinweg an. Neben ihr lauscht Dumbledores Porträt.':'Dumbledore schiebt dir eine Schale Zitronenbrausebonbons hin. Fawkes legt den Kopf schief.'} „Du möchtest also zurück. Sag mir zuerst: Was hast du verstanden?“`,[['„Ich habe Menschen wehgetan. Das will ich nie wieder.“','aufrichtig',.0],['„Ich brauche diese Schule.“','ehrlich',.1],['„Es war nicht meine Schuld.“','trotzig',.35]].map(([t,u,sch])=>[t,u,async()=>{const ok=await mini('quiz',{n:5,schwer:.2+sch});
    if(!ok)return meld(`Gespräch mit ${wer}`,'„Noch nicht“, sagt die Stimme sanft. „Lies, denk nach, und komm in drei Tagen wieder.“',wirke({k:2,g:-4}));
    s.schule=true;s.flog=0;s.durch=0;s.verweise=Math.min(s.verweise||0,1);s.d=kl(s.d-12);sag('Du bist wieder in Hogwarts aufgenommen!',1);meld('Willkommen zurück',`„Jeder verdient eine zweite Chance“, sagt ${wer}. „Manche sogar eine dritte.“ Dein Bett im Schlafsaal ist frisch bezogen, und jemand hat ein Bonbon aufs Kissen gelegt.`,wirke({g:18,ruf:2}))}]).concat([['Lieber nicht zurück','Du lebst draußen weiter',()=>meld('Abschied','„Die Tür bleibt offen, solange du jung genug für Hausaufgaben bist.“')]]),false)}

// ---------- Kinder ----------
const kAlter=k=>s.alter-k.geb,elter=()=>s.g==='w'?'Mutter':s.g==='m'?'Vater':'Elternteil';
function neuesKind(name){const g=aus(['w','m']),pa=paarVon(s),px=pa?.sid&&st(pa.sid),k={name:(name||aus(NAMEN[g]))+' '+s.name.split(' ').at(-1),g,geb:s.alter,n:70,tal:{k:0,m:0,h:0},p:pa?{name:pa.name,g:pa.g,alter:pa.alter}:null,koerper:{...neuerKoerper(g),haut:aus([s.koerper.haut,px?px.k.haut:s.koerper.haut]),haar:aus([s.koerper.gefaerbt?'#6b4528':s.koerper.haar,px?px.k.haar:s.koerper.haar])}};s.kinder.push(k);return k}
function mFamilie(){const pa=paarVon(s),l=s.kinder;wahl('Familie',`${l.length?`Du hast ${l.length} ${l.length===1?'Kind':'Kinder'}.`:'Noch hast du keine Kinder.'} Ab 18 kommt der Brief aus Hogwarts, dann kannst du als dein Kind weiterspielen. Eigene Kinder bekommst du nach Hogwarts mit deinem Partner, unter „Liebe machen“.`,[
  ...l.map(k=>[k.name,`${kAlter(k)} Jahre`,()=>mKind(k),false,k.n]),
  ...(s.schwanger?.weiss?[['Baby unterwegs',`Noch etwa ${Math.max(1,TRAGZEIT-s.tag+s.schwanger.tag)} Tage`,()=>{},true]]:[]),
  kindWeg(),
  ['Ein Kind adoptieren',s.alter<25?'Erst nach Hogwarts':l.length>=6?'Ihr seid schon genug':s.kindT&&s.tag-s.kindT<100?'Einmal im Jahr':'Allein oder zu zweit',adoption,s.alter<25||s.haft>0||l.length>=6||!!s.kindT&&s.tag-s.kindT<100],
  ...(1?[['Testament',s.testament?`Vererbt: ${s.testament.map(d=>DINGE[d]?.n).filter(Boolean).join(', ')||'nur Geld und Besitz'}`:'Wähle, was dein Kind einmal bekommt',mTestament]]:[]),[`Als ${verwandter().name} weiterspielen`,s.alter<25?'Erst nach Hogwarts':`${verwandter().art}. Vererbe alles und beginne Hogwarts neu, auch ohne eigene Kinder`,()=>erbeStart(verwandter()),s.alter<25],['Zurück','',mLeute]])}
function mKind(k){const N=k.name.split(' ')[0],q=x=>x+k.name;wahl(k.name,`${kAlter(k)} Jahre. Talente: Klugheit +${k.tal.k}, Magie +${k.tal.m}, Gesundheit +${k.tal.h}.`,[['Verhältnis','',()=>{},true,k.n],
  L(q('ks'),'Zeit zusammen verbringen','',()=>{tat(q('ks'));k.n=kl(k.n+7);meld(k.name,aus([`${N} und du baut eine Burg aus Kissen. Sie hält sogar einem Drachen stand.`,`Ihr fahrt mit dem Fahrenden Ritter bis zur Endstation und zurück, nur zum Spaß.`]),wirke({g:6}))}),
  ...[['k','Zusammen lesen','memory','Klugheit'],['m','Kleine Zauber zeigen','spur','Magie'],['h','Zusammen trainieren','kraft','Gesundheit']].map(([w,t,a,x])=>L(q('kt'+w),t,`Minispiel, ${x} wird vererbt`,async()=>{tat(q('kt'+w));const ok=await mini(a,{schwer:.2});if(ok)k.tal[w]=Math.min(15,k.tal[w]+2);k.n=kl(k.n+4);meld(k.name,ok?`${N} hat gut aufgepasst. Das bleibt fürs Leben.`:`Ihr lacht so viel, dass keiner mehr weiß, was ihr üben wolltet.`,wirke({g:4}))},k.tal[w]>=15)),
  [`Als ${N} weiterspielen`,s.alter<25?'Erst wenn du mit Hogwarts fertig bist':kAlter(k)>=18?'Der Brief aus Hogwarts ist da!':`${18-kAlter(k)} Jahre vergehen im Flug, bis der Brief kommt`,()=>erbeStart(k),s.alter<25&&!s.flog],['Zurück','',mFamilie]])}
function mTestament(){s.testament??=s.dinge.slice(0,3);wahl('Testament',`Geld, Besen und Häuser gehen immer mit. Dazu bis zu 3 besondere Gegenstände (${s.testament.length} von 3).`,[...s.dinge.map(d=>[`${s.testament.includes(d)?'✓ ':''}${DINGE[d].n}`,DINGE[d].t,()=>{s.testament=s.testament.includes(d)?s.testament.filter(x=>x!==d):[...s.testament,d].slice(-3);mTestament()}]),['Fertig','',mFamilie]])}
function erbeStart(k){const N=k.name.split(' ')[0],wohin=gen=>wahl('In wen verliebt sich '+N+'?','Das kannst du später unter Dating ändern.',[['Frauen','frauen'],['Männer','maenner'],['Alle','alle'],['Niemanden','niemand']].map(([t,o])=>[t,'',()=>alsKind(k,gen,o)]),false);
  wahl(`Weiter als ${N}`,`${N} ist ${Math.max(18,kAlter(k))}, und die Eule klopft ans Fenster. Hogwarts beginnt wieder bei Tag 1. Welche Zeit möchtest du erleben?`,[['Neue Generation','Mit Albus Potter, Rose Weasley, Scorpius Malfoy und vielen neuen Leuten',()=>wohin(1)],['Harrys Zeit noch einmal','Ein alter Zeitumkehrer bringt dich zu Harry, Ron und Hermine und in alle sieben Bücher',()=>wohin(0)],['Abbrechen','',()=>s.tot?ende():mFamilie()]],false)}
function alsKind(k,gen,orient){
  const alt=s,warten=Math.max(0,18-kAlter(k)),pa=paarVon(s),alter=alt.alter+warten,test=(alt.testament||alt.dinge.slice(0,3)).filter(d=>alt.dinge.includes(d)).slice(0,3),lebt=!alt.tot&&alter<96;
  if(k.art)alt.neffe=null;if(!alt.gezaehlt)ahnen.unshift({n:alt.name,a:alt.alter,h:alt.haus||'',t:alt.tot?'Unvergessen':'Lebt weiter als Elternteil',j:`${alt.jahrgang}–`});ahnen.length=Math.min(30,ahnen.length);
  D().close();plan=[];$('#app').innerHTML='';jahrStand=null;
  geburt({name:k.name,g:k.g,orient,blut:alt.blut==='Muggelstämmig'?'Halbblut':alt.blut,ort:alt.ort,jahrgang:alt.jahrgang+alter-18});
  s.gen=gen;schSaat=null;s.sm={};schule_bauen();s.ohneSpiel=alt.ohneSpiel;s.stufe=alt.stufe;s.koerper=k.koerper;s.sicht=k.koerper.brille?1:0;
  s.geld=Math.max(20,Math.round(alt.geld*(alt.tot?.9:.5)));s.dinge=[...test];s.besitz=alt.besitz.filter(b=>b[3]!=='t');s.besen=alt.besen||0;for(const w in k.tal)s.w[w]=kl(s.w[w]+k.tal[w]);
  s.ruhm=Math.round((alt.ruhm||0)*.25);const e=person(k.art==='Patenkind'?'Patentante oder Patenonkel':k.art?(alt.g==='w'?'Tante':alt.g==='m'?'Onkel':'Familie'):elterVon(alt.g),alter,alt.g);e.name=alt.name;e.n=kl(k.n);e.lebt=lebt;s.leute=[e];if(k.art){const g2=k.von?k.vg:'w',q=person(elterVon(g2),Math.max(40,alter-rnd(-3,5)),g2);q.name=k.von||aus(NAMEN.w)+' '+k.name.split(' ').at(-1);q.n=rnd(65,90);s.leute.push(q)}const p2=k.art?null:k.p||(pa?{name:pa.name,g:pa.g,alter:pa.alter}:null);if(p2){const p=person(elterVon(p2.g),p2.alter+(alter-alt.alter)+(k.p?alt.alter-k.geb:0),p2.g);p.name=p2.name;p.n=rnd(55,85);p.lebt=p.alter<96;s.leute.push(p)}
  for(const b of k.art?[]:alt.kinder)if(b!==k&&alter-b.geb>=18){const q=person(b.g==='w'?'Schwester':'Bruder',alter-b.geb,b.g);q.name=b.name;s.leute.push(q)}
  s.log=[{a:'Kurz nach deinem 18. Geburtstag',z:[{t:`Du bist ${k.name}, ${k.art||'Kind'} von ${alt.name}${p2?` und ${p2.name}`:''}.`,gross:1},{t:`${lebt?`${alt.name.split(' ')[0]} gibt dir zum Abschied mit`:'Du erbst'}: ${s.geld} Galleonen${test.length?`, ${test.map(d=>DINGE[d].n).join(', ')}`:''}${s.besitz.length?` und ${s.besitz.map(b=>b[1]).join(', ')}`:''}.`},{t:gen?'Es ist eine neue Zeit in Hogwarts. Auf dem Bahnsteig winken Eltern, die du aus Geschichten kennst.':'Beim Packen dreht sich ein alter Zeitumkehrer dreimal zu oft. Als du die Augen öffnest, ist Harry Potters Jahrgang gerade angekommen.'}]}];
  if(gen&&s.haus===null)s.buch=[];zeige();speicher()}
const elterVon=g=>g==='w'?'Mutter':g==='m'?'Vater':'Elternteil';
/** Nach dem Abschluss: weiterleben oder gleich zur nächsten Generation. */
function nachHogwarts(){wahl('Wie geht es weiter?','Hogwarts liegt hinter dir. Vor dir liegt alles andere.',[['In der Zauberwelt weiterleben','Beruf, Haus, Liebe. Wer ein Kind bekommt, kann später als dieses Kind weiterspielen. Auch Hermine, Harry, Ginny und die anderen sind jetzt erwachsen',()=>meld('Ein neues Kapitel','Du atmest tief ein. Kein Stundenplan mehr. Such dir unter „Beruf“ eine Stelle.')],...s.kinder.map(k=>[`Als ${k.name.split(' ')[0]} weiterspielen`,'Dein Kind',()=>erbeStart(k)]),[`Alles an ${verwandter().name} weitergeben`,`${verwandter().art}. Als ${verwandter().art} weiterspielen, Hogwarts beginnt bei Tag 1`,()=>erbeStart(verwandter())]],false)}
function kinderJahr(){for(const k of s.kinder){k.n=kl(k.n-2);if(kAlter(k)===18)plan.push(()=>wahl('Post aus Hogwarts!',`${k.name} ist 18, und der Brief mit dem roten Siegel liegt auf dem Tisch. Möchtest du als ${k.name.split(' ')[0]} weiterspielen?`,[['Ja, als mein Kind weiterspielen','Hogwarts beginnt wieder bei Tag 1',()=>erbeStart(k)],['Nein, ich bleibe ich','Das geht später noch, unter Leute, Familie',()=>meld('Am Gleis neundreiviertel','Du winkst, bis der Zug nicht mehr zu sehen ist.',wirke({g:9}))]],false))}}

// ---------- Neue Generation ----------
const BEKANNT2=`Albus Potter|m|S|1|schuechtern|#1d1a1a|wirbel||Alle erwarten, dass ich wie mein Vater bin. Bin ich nicht.
Scorpius Malfoy|m|S|1|witzig|#ece3c4|kurz||Ich habe Süßigkeiten dabei. Ein bewährter Weg, Freunde zu finden.
Rose Granger-Weasley|w|G|1|klug|#b5472a|locken||Ich habe schon alle Schulbücher gelesen. Zweimal, falls sich etwas geändert hat.
Hugo Granger-Weasley|m|G|-1|witzig|#b5472a|kurz||Meine Mutter schickt Lernpläne. Willst du einen?
James Sirius Potter|m|G|2|witzig|#3a281c|wirbel||Ich kenne einen Geheimgang. Drei, wenn du etwas zu essen hast.
Lily Luna Potter|w|G|-1|mutig|#c8481e|lang||Mein Besen ist schneller als der von James. Sag ihm das bitte.
Lorcan Scamander|m|R|-2|verträumt|#e6d6a0|locken||Hinter dir steht etwas. Es ist freundlich.
Lysander Scamander|m|R|-2|verträumt|#e6d6a0|kurz||Lorcan hat recht. Es winkt.
Fred Weasley der Jüngere|m|G|2|witzig|#1b1614|locken||Mein Vater hat einen Laden. Mehr sage ich ohne Anwalt nicht.
Roxanne Weasley|w|G|1|mutig|#3a281c|zopf||Wette angenommen. Worum geht es?
Molly Weasley die Jüngere|w|R|2|streng|#c8481e|zopf|1|Es gibt für alles eine Regel. Ich habe sie sortiert.
Louis Weasley|m|H|3|freundlich|#d8b566|lang||Bonjour! Setz dich, es gibt Croissants.
Polly Chapman|w|G|1|eitel|#6b4528|lang||Du kennst mich bestimmt.
Yann Fredericks|m|G|1|gemein|#1b1614|kurz||Falscher Tisch, oder?
Craig Bowker|m|S|1|freundlich|#3a281c|kurz||Wenn du Notizen brauchst, frag ruhig.`.split('\n');
