// ---------- Dating, Nächte zu zweit und Partys für Erwachsene ----------
// Nur unter Erwachsenen (beide ab 18), mit erfundenen Figuren, und immer mit Abblende.
const reif=()=>!!s&&s.alter>=18;
const heiss=pa=>reif()&&pa.alter>=18;
const pX=()=>null;
const glut=(pa,d)=>pa.glut=kl((pa.glut??35)+d);
const hatRaum=id=>{const b=s.bau;return !!b&&b.ph>=4&&!!b.raeume[id]&&!b.raeume[id].rest}; // Räume im eigenen Haus, siehe haus.js

// [Name, Untertitel, Leidenschaft, Glück, Texte]
const STIMM=[
 ['Romantisch','Kerzen, Musik, viel Zeit',6,13,[
  N=>`Hundert Lichter hängen unter der Decke. ${N} streicht dir eine Strähne aus dem Gesicht und lässt die Hand einfach dort. Der erste Kuss ist langsam, der zweite nicht mehr. Dann gehen die Lichter aus, eins nach dem anderen.`,
  N=>`Ihr tanzt barfuß durchs Zimmer, bis die Platte längst zu Ende ist. ${N} flüstert dir etwas ins Ohr, das dir bis in die Zehen fährt. Der Vorhang fällt. Im wörtlichen Sinn, ihr habt daran gezogen.`,
  N=>`${N} küsst sich sehr gründlich von deinem Handgelenk bis zu deinem Hals hinauf. Du vergisst, wo der Lichtschalter ist. Ihr braucht heute auch kein Licht.`]],
 ['Verspielt','Kichern, Kissen, kleine Wetten',8,12,[
  N=>`${N} führt neue Regeln ein: Jedes Kompliment öffnet einen Hemdknopf. Du bist heute ungewöhnlich höflich. Beim letzten Knopf lacht ihr beide, und dann lacht eine Weile keiner mehr.`,
  N=>`Die Kissenschlacht endet unentschieden, mit Federn in den Haaren und ${N} über dir. „Ergibst du dich?“ Du ergibst dich. Mit Vergnügen.`,
  N=>`Ihr kitzelt euch quer durchs Bett, bis der Lattenrost aufgibt. Ihr nicht. Die Matratze liegt jetzt eben auf dem Boden.`]],
 ['Leidenschaftlich','Keine Zeit für Kerzen',14,15,[
  N=>`Die Tür ist noch nicht zu, da drückt dich ${N} schon dagegen. Heißer Atem, ungeduldige Hände, zwei Jacken auf der Stehlampe. Was danach kommt, weiß nur die Stehlampe, und die schweigt.`,
  N=>`Ein Blick über den Esstisch genügt. Das Abendessen wird kalt, euch wird sehr warm. Am Morgen fehlt eine Vase, und der Nachbar grüßt auffallend knapp.`,
  N=>`${N} zieht dich am Kragen zu sich. „Du redest zu viel.“ Danach redet eine ganze Weile niemand. Die Topfpflanze im Flur dreht sich zur Wand.`]],
 ['Etwas Neues wagen','Seidentücher, Augenbinde, Fantasie',18,15,[
  N=>`Ihr besprecht erst alles, mit roten Ohren und viel Gekicher. Dann verbindet dir ${N} die Augen. Eine Feder, ein Eiswürfel, ein leises „Nicht bewegen“. Du hältst es genau vier Sekunden aus.`,
  N=>`Seidentücher und sehr misslungene Schleifen. ${N} hebt eine Augenbraue: „Sag Ananas, wenn du aufhören willst.“ Niemand sagt Ananas.`,
  N=>`Heute spielt ihr Fremde in einer Bar. ${N} nennt sich „Baron Belladonna“ und bleibt erstaunlich lange in der Rolle. Bis zur Schlafzimmertür. Da fällt der Akzent, und der Rest auch.`]]];
const ENDEN=['Am Morgen teilt ihr euch eine Decke, einen Kaffee und ein sehr breites Grinsen.','Später liegt ihr wach, Beine verknotet, und redet bis zum Morgengrauen über nichts.','Ihr kommt beide zu spät. Zu allem. Den ganzen Tag.','Beim Frühstück trägt jeder das Hemd des anderen.'];

/** Untermenü für Paare */
function mZuZweit(pa){const N=vorP(pa),x=pX(pa),k=q=>q+pa.id,g=d=>naeher(pa,d),zu=s.haft>0,
  tu_=(q,t,u,d,gl_,texte,e={},sp)=>L(k(q),t,u,()=>{tat(k(q));const ok=ch(.6+pa.n/300);g(ok?d:-2);glut(pa,ok?gl_:1);meld(pa.name,ok?aus(texte):`${N} ist heute mit den Gedanken woanders. Es wird trotzdem ein netter Abend.`,wirke({g:ok?8:2,...e}))},sp||zu);
  wahl(`Du und ${N}`,`Leidenschaft hält sich nicht von allein. ${(pa.glut??35)>70?'Zwischen euch sprühen echte Funken, der Teppich hat schon Brandflecken.':(pa.glut??35)>35?'Es knistert angenehm.':'Es ist ein bisschen zur Gewohnheit geworden.'}`,[
   ['Leidenschaft','',()=>{},true,pa.glut??35],
   tu_('zneck','Necken und flirten','Den ganzen Tag lang',3,8,[`Du flüsterst ${N} beim Einkaufen etwas ins Ohr. ${N} lässt die Eier fallen. Alle zwölf.`,`Unter dem Tisch findet dein Fuß den von ${N}. Das Tischgespräch über Bausparverträge wird sehr stockend.`]),
   tu_('zbrief','Heiße Nachricht schicken','Bitte nicht in die Familiengruppe',4,10,[`${N} liest deine Nachricht im Büro und muss sich setzen. Die Antwort besteht aus drei Wörtern: „Sofort. Nach. Hause.“`,'Drei Punkte, die tippen. Dann nichts. Dann ein Foto vom Autoschlüssel: „Bin unterwegs.“']),
   tu_('zmass','Massage','Warmes Öl, ruhige Hände',6,9,[`Du arbeitest dich langsam die Schultern hinunter. ${N} macht Geräusche wie ein sehr zufriedener Kater. „Tiefer“, murmelt ${N}. Du bist heute großzügig.`,`Erst knetest du ${N}, dann ${N} dich. Zum Schluss ist überall Öl, und keiner beschwert sich.`],{h:3}),
   L(k('zschach'),'Strip-Schach','Minispiel. Wer eine Figur verliert, legt etwas ab',async()=>{tat(k('zschach'));const ok=await mini('memory',{schwer:.35});g(7);glut(pa,14);meld('Strip-Schach',ok?`Nach zwanzig Zügen sitzt ${N} nur noch in Socken und Würde da. Die Socken gehen beim Schachmatt. Deine Dame schaut diskret aus dem Fenster.`:`Du verlierst Turm, Läufer, Hemd und Hose, in dieser Reihenfolge. ${N} genießt den Ausblick und lässt sich mit dem Schachmatt sehr viel Zeit.`,wirke({g:11,k:1}))},zu),
   tu_('zbad','Zusammen baden','Braucht ein eigenes Bad',6,12,['Der Schaum formt kleine Herzen, dann größere, dann etwas, das ihr lieber wegpustet. Das Wasser wird kalt, bevor ihr es merkt.',`${N} lehnt sich an dich, warmes Wasser bis zum Kinn. Die Badeente schwimmt taktvoll in die andere Ecke.`],{h:2},!hatRaum('bad')),
   L(k('zwoche'),'Wochenende zu zweit','420 €, Hütte am Meer',()=>{tat(k('zwoche'));g(14);glut(pa,25);meld('Wochenende zu zweit',`Eine Hütte, ein Bett, zwei Tage Regen. Vom Meer seht ihr genau ein Foto an der Wand. Beim Auschecken fragt die Wirtin, ob das Haus noch steht. ${N} wird sehr rot.`,wirke({g:18,h:3,geld:-420}))},zu||s.geld<420),
   ['Reden, was ihr mögt','Wünsche und Grenzen',()=>wahl('Ehrlich reden',`Ihr sitzt auf dem Teppich. ${N} fängt an und wird dabei rosa.`,[['Einen Wunsch verraten','',()=>{if(!s.getan[k('zred')]){tat(k('zred'));g(5);glut(pa,8)}meld(pa.name,`${N} hört zu, denkt nach und grinst dann sehr langsam. „Notiert.“`,wirke({g:5}))}],['Eine Grenze sagen','',()=>{if(!s.getan[k('zred')]){tat(k('zred'));g(8)}meld(pa.name,`„Gut, dass du es sagst“, meint ${N} und nimmt deine Hand. Ihr fühlt euch beide sicherer.`,wirke({g:5}))}],['Zurück','',()=>mZuZweit(pa)]],false),s.getan[k('zred')]||s.kraft<1],
   ['Zurück','',()=>mPerson(pa)]])}
const partnerAktionenAlt=partnerAktionen;partnerAktionen=function(pa,x,k,mach){const l=partnerAktionenAlt(pa,x,k,mach);if(!heiss(pa,x))return l;const i=l.findIndex(q=>/^Liebe machen/.test(q[0]));l.splice(i<0?0:i,0,['Zeit zu zweit',`Leidenschaft ${Math.round(pa.glut??35)} von 100`,()=>mZuZweit(pa),s.haft>0]);return l};

// ---------- Orte für Dates ----------
const RV=[['Café am Marktplatz','Kakao, Fensterplatz, beschlagene Scheiben.',['Über Träume reden','Gemeinsam die Gäste erraten','Den Schaumbart nicht erwähnen']],['Sternwarte','Kalte Luft, warme Decke, sehr viele Sterne.',['Sternbilder erfinden','Näher rücken','Die Karte zeigen, die du gezeichnet hast']],['Am See','Der Schwan schaut taktvoll in die andere Richtung.',['Steine springen lassen','Von zu Hause erzählen','Barfuß ins Wasser']],['Tanzen in der alten Fabrik','Jemand hat Kerzen aufgestellt. Und Musik angemacht.',['Führen','Führen lassen','Falsch tanzen, aber mit Freude']]];
const RVH=[['Nachtclub „Zum wilden Zebra“','Bass, Nebel, eine Tanzfläche voller Lichtpunkte. Hier tanzt niemand mit Abstand.',['Eng tanzen','Ins Ohr flüstern','An der Bar Blicke werfen']],['Heiße Quellen im Hochmoor','Dampf, Mondlicht und sehr wenig Stoff.',['Näher heranrutschen','Den Rücken einseifen','Wettschwimmen, der Verlierer schuldet einen Kuss']],['Dinner im Separee','Austern, Wein und ein Kellner, der vorher anklopft.',['Mit den Fingern füttern','Unter dem Tisch füßeln','Den Nachtisch teilen, einen Löffel']],['Parfüm-Verkostung','Zwölf Fläschchen, zwei Nasen, sehr nah beieinander.',['Den mutigsten Duft auftragen','Riechen, wonach er für dich duftet','Beschreiben, was du gerade fühlst']]];
/** x: Bekanntschaft aus dem Dating oder null, pa: Partner oder null */
function rendezvous(x,pa){const p=x?x.p:pa,N=vorP(p);if(!heiss(p))return;
  wahl(`Date mit ${N}`,'Wohin?',[...RVH,...RV].map(q=>[q[0],q[1],()=>{const o=q[0],t=q[1],wild=RVH.includes(q);tat(pa?'pdate':'fd'+x.id);wahl(o,`${t} ${N} sieht dich an.`,q[2].map(a=>[a,'',()=>{const ok=ch((wild?.6:.68)+(s.w.a-35)/220+(pa?.1:0));
    if(pa){naeher(pa,ok?12:-2);glut(pa,ok?wild?14:6:0)}else x.fl=kl(x.fl+(ok?wild?rnd(18,27):rnd(14,21):rnd(1,5)));const r=wirke({g:ok?10:2});
    if(!ok)return meld(`Date mit ${N}`,aus(['Du wirfst ein Glas um. Dann das zweite. Es wird trotzdem gelacht.',`${N} gähnt, entschuldigt sich und gähnt noch einmal. Ein andermal.`]),r);
    if(!pa&&x.fl<45)return meld(`Date mit ${N}`,aus([`Zum Abschied küsst dich ${N} auf den Mundwinkel. Haarscharf daneben, ganz bestimmt mit Absicht.`,`Eure Gesichter sind sehr nah. ${N} lächelt. „Beim nächsten Mal.“ Du schläfst heute schlecht. Auf die gute Art.`]),r);
    sag(`Ein heißes Date mit ${N}: ${o}.`);wahl('Vor der Haustür',`${N} spielt mit deinem Kragen. „Ich könnte jetzt ein Taxi rufen. Oder wir trinken noch etwas. Oben.“`,[
     ['„Komm mit hoch“','',()=>{if(pa){glut(pa,10);naeher(pa,5)}else x.fl=kl(x.fl+18);meld('Oben',`${aus(aus(STIMM.slice(0,3))[4])(N)} ${aus(ENDEN)}`,wirke({g:12,a:1}))}],
     ['Ein langer Kuss, dann gute Nacht','Vorfreude ist auch etwas',()=>{if(pa)glut(pa,8);else x.fl=kl(x.fl+10);meld('Gute Nacht','Der Kuss dauert so lange, dass die Straßenlaterne verlegen ausgeht.',wirke({g:9}))}],
     ['Lieber langsam','',()=>{if(x)x.fl=kl(x.fl+6);meld('Gute Nacht',`${N} nickt. „Find ich gut. Wirklich.“ Eure Hände lassen sich trotzdem erst nach zehn Minuten los.`,wirke({g:7}))}]],false)}]),false)}]).concat([['Zurück','',()=>pa?mPerson(pa):mFlirt(x)]]));
  D().querySelector('.di').insertAdjacentHTML('afterbegin',bildKopf(p.k))}

// ---------- Dating: Leute ansprechen, bis es knistert. Alle sind erwachsen ----------
// s.dat: {l:[{id,p,w,h,fl,korb}],nr,ix}. fl: Knistern 0 bis 100
const HOBBY=['sammelt Glühwürmchen-Fotos in Marmeladengläsern','schreibt Lieder für verstimmte Instrumente','backt Kürbiskuchen um Mitternacht','kennt alle Sterne beim Vornamen','joggt am liebsten bei Regen','züchtet sehr kleine Kakteen','liest das Ende von Büchern zuerst','malt Porträts von fremden Hunden','will einmal auf einem Kamel durch die Wüste reiten','gewinnt jedes Tischkicker-Turnier'],
 WESEN=['mutig und direkt','immer für einen Spaß gut','klug und wissbegierig','schüchtern, aber treu','warmherzig','verträumt','spitzzüngig','sehr von sich überzeugt','pflichtbewusst'];
const passtO=p=>s.orient==='alle'||p.g===(s.orient==='frauen'?'w':'m')||p.g==='n';
function datLeute(){const d=s.dat??={l:[],nr:1,ix:0};d.l=d.l.filter(x=>x.p.alter>=18&&!s.leute.some(q=>q.name===x.p.name));while(d.l.filter(x=>!x.fl&&!x.korb&&passtO(x.p)).length<6)d.l.push({id:d.nr++,p:gast(),w:rnd(0,WESEN.length-1),h:rnd(0,HOBBY.length-1),fl:0});const weg=d.l.filter(x=>x.korb);if(weg.length>6)d.l=d.l.filter(x=>x!==weg[0]);return d}
function mKennen(){const sp=nachtSperre();if(sp)return meld('Dating',sp+'.',[],false);const d=datLeute(),pa=paarVon(s);
  const fl=d.l.filter(x=>x.fl>0).sort((a,b)=>b.fl-a.fl),neu_=d.l.filter(x=>!x.fl&&!x.korb&&passtO(x.p)),x=neu_[d.ix%neu_.length],N=vorP(x.p);
  fenster('Dating',`${fl.length?`<h3>Zwischen euch knistert es</h3>${fl.slice(0,5).map(y=>`<button class="o mitbild" data-y=${y.id}>${kopf(y.p.k,null,46)}<span>${esc(y.p.name)}<small>${y.fl>=60?'Bereit für die große Frage':'Noch ein Date?'}</small><span class=m><i style="width:${y.fl}%;background:#d1599b"></i></span></span></button>`).join('')}`:''}<h3>Neue Leute</h3>${bildKopf(x.p.k)}<p><b>${esc(x.p.name)}</b>, ${x.p.alter} Jahre<br>${WESEN[x.w][0].toUpperCase()+WESEN[x.w].slice(1)}, ${HOBBY[x.h]}.</p><div class=r><button class=o id=dn>Weiter</button><button class="o h" id=dj ${s.kraft<1?'disabled':''}>Ansprechen</button></div><p>${kr()} Alle hier sind erwachsen.${pa?` Du bist mit ${esc(vorP(pa))} zusammen. Das wäre Fremdgehen.`:''}</p><button class=o id=dz>Zurück</button>`);
  D().querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>mFlirt(d.l.find(q=>q.id===+b.dataset.y)));$('#dz').onclick=mDating;$('#dn').onclick=()=>{d.ix++;mKennen()};
  $('#dj').onclick=()=>{s.kraft--;wahl(x.p.name,`${N} ${HOBBY[x.h]}. Wie fängst du an?`,[['Danach fragen','',.8],['Mit einem Witz','',.6],['Mit einem ehrlichen Kompliment','',.68],['Über die eigenen Füße stolpern','riskant',.45]].map(([t,u,p])=>[t,u,()=>{if(ch(p+(s.w.a-40)/250+s.ruhm/300)){x.fl=22;if(pa)fremdMerken(x.p,'Flirt',.005);meld(x.p.name,aus([`${N} lacht, und zwar mit dir, nicht über dich. Ihr wollt euch wiedersehen.`,'Aus fünf Minuten wird der halbe Nachmittag.']),wirke({g:7}))}else{x.korb=1;meld(x.p.name,'Ein höfliches Lächeln, ein schneller Abgang. Es gibt noch andere.',wirke({g:-3}))}}]),false)}}
function mFlirt(x){const p=x.p,N=vorP(p),pa=paarVon(s);if(nachtSperre(p))return mDating();
  wahl(p.name,`${N} ${HOBBY[x.h]}.${pa?` Du bist mit ${vorP(pa)} zusammen. Das wäre Fremdgehen.`:''}`,[['Knistern','',()=>{},true,x.fl],L('fd'+x.id,'Auf ein Date gehen','Acht Orte zur Wahl',()=>{if(pa)fremdMerken(p,'Date',.012);rendezvous(x,null)}),
   L('fb'+x.id,'Eine Nachricht schreiben','',()=>{tat('fb'+x.id);x.fl=kl(x.fl+rnd(4,9));meld(p.name,'Die Antwort kommt nach vier Sekunden. Dann noch eine. Und ein Foto von einem Lavendelfeld.',wirke({g:3}))}),
   L('fg'+x.id,'Blumen schenken','20 €',()=>{tat('fg'+x.id);x.fl=kl(x.fl+rnd(7,12));meld(p.name,`${N} trägt eine davon den ganzen Tag im Haar.`,wirke({g:4,geld:-20}))},s.geld<20),
   ['Fragen, ob ihr zusammen sein wollt',pa?'Erst müsstest du dich trennen':x.fl>=60?'Jetzt!':'Erst ab etwas mehr Knistern (60)',()=>{if(ch(x.fl/90)){s.dat.l=s.dat.l.filter(q=>q!==x);paarWerden(p,Math.max(65,x.fl));meld(p.name,'„Ich dachte schon, du fragst nie.“ Ein Kuss, während neben euch die Ampel dreimal umsonst grün wird.',wirke({g:18}))}else{x.fl=kl(x.fl-15);meld(p.name,`„Lass uns noch ein bisschen Zeit“, sagt ${N}.`,wirke({g:-5}))}},!!pa||x.fl<60],['Zurück','',mKennen]]);D().querySelector('.di').insertAdjacentHTML('afterbegin',bildKopf(p.k))}

// ---------- Partys: mehrere Runden statt eines Klicks ----------
// [Name, Text, Preis, Startstimmung, Bedingung]
const PARTYS=[
 ['Oberstufenparty','Sofas an die Wand, Musik an, der Hausmeister ist im Urlaub.',0,25,()=>schule()],
 ['Kostümball in der Turnhalle','Alle verkleidet, zwei davon sind wirklich Lehrer.',10,35,()=>schule()],
 ['Lagerfeuer am See','Gitarre, Stockbrot, ein neugieriger Schwan.',0,30,()=>true],
 ['WG-Party in der Altstadt','Dritter Stock, man hört sie schon ab der ersten Straße.',0,30,()=>reif()],
 ['Club „Zum wilden Zebra“','Nebel, Bass und eine Türsteherin, die alles sieht.',20,45,()=>reif()],
 ['Maskenball im Herrenhaus','Samt, Masken, dunkle Balkone. Niemand nennt seinen Namen.',120,50,()=>reif()],
 ['Mitternachts-Poolparty','Beheiztes Wasser, bunte Cocktails, knappe Badesachen.',45,50,()=>reif()],
 ['Eigene Hausparty','Du lädst ein. Der Partykeller bebt',150,60,()=>reif()&&hatRaum('party')]];
function mParty(){const pa=paarVon(s);wahl('Party',`Wohin heute Nacht?${pa?` ${vorP(pa)} kommt mit.`:''}${s.thera?.alk?' Du machst gerade eine Entziehung. Alkohol würde sie abbrechen.':''}`,[['Bar „Zur letzten Runde“',pa?'Das wäre Fremdgehen':'Jemanden für eine Nacht kennenlernen',barAbend,!!nachtSperre()],['Kontakte',s.num.length?s.num.map(vorP).join(', '):'Noch keine Nummern',mKontakte,!!nachtSperre()],...PARTYS.filter(p=>p[4]()).map(p=>[p[0],p[1].replace(/\.$/,'')+'.'+(p[2]?` ${eur(p[2])}`:''),()=>{tat('party');s.geld-=p[2];partyRunde({p,r:0,st:p[3],alk:0,neu:0,fl:null,weg:new Set},'Du bist da. Die Nacht ist jung.')},s.geld<p[2]]),['Alleine trinken',s.schwanger?.wer==='i'?'Nicht in der Schwangerschaft':'Kostet nichts. Du wirst einfach nur betrunken',alleinTrinken,s.schwanger?.wer==='i'],['Zurück','',schliess]])}
const PRUNDEN=4,hart_=z=>z.alk>=4;
const PFLICHT=['mit einem Kochtopf auf dem Kopf die Nationalhymne singen','einer Straßenlaterne einen Heiratsantrag machen','drei Minuten lang nur in Reimen sprechen','die eigene Jacke falsch herum tragen, bis zum Morgen'],PFLICHTH=['jemandem hier die Hand küssen, sehr langsam','ein Kleidungsstück deiner Wahl ablegen. Die Socken zählen, leider','erzählen, wo du schon einmal erwischt wurdest','mit der Person links von dir einen Zeitlupentanz hinlegen'];
function partyRunde(z,vorher){if(z.r>=PRUNDEN)return partyEnde(z,vorher);const pa=paarVon(s),N=pa&&vorP(pa),paH=!!pa&&heiss(pa,pX(pa));
  const w=(id,t,u,f,b=1)=>b&&!z.weg.has(id)?[[t,u,()=>{z.r++;z.weg.add(id);f()}]]:[],gut=(d,t)=>{z.st=kl(z.st+d);partyRunde(z,t)},alk=n=>{z.alk+=n;trinken(s,n*rnd(13,17));if(pa&&ch(.8)&&!(s.schwanger?.wer==='p'&&s.schwanger.pid===pa.id))trinken(pa,n*rnd(10,15))},darf=s.schwanger?.wer!=='i';
  const l=[
   ...w('tanz','Auf die Tanzfläche',`Ausstrahlung, ${wie(pr('a',38))}`,()=>probe('a',38)?gut(18,aus(['Ein Kreis bildet sich um dich. Jemand wirft Konfetti. Es ist lebendig.','Du tanzt, bis die Schuhe von allein weitermachen.'])):gut(5,'Du trittst drei Leuten auf die Füße. Eine davon bedankt sich.')),
   ...w('bar','An die Bar','Ein Drink, etwas lockerer',()=>{alk(1);gut(9,'Das Glas ist leer, bevor das Eis schmilzt. Alle sind auf einmal sehr sympathisch.')},darf),
   ...w('spiel','Trinkspiel: Maus oder Elefant','Laut, lustig, gefährlich',()=>{alk(2);ch(.5)?gut(17,'Du gewinnst, der Tisch tobt. Gewinnen heißt hier leider auch trinken.'):gut(11,'Du verlierst jede Runde. Die Runde liebt dich dafür.')},darf),
   ...w('kara','Karaoke auf der Bühne','Mut gehört dazu',()=>probe('a',45)?gut(20,`Beim Refrain singen alle mit. ${s.ruhm>30?'Drei Leute wollen ein Autogramm.':'Jemand wirft Rosen. Mit Topf.'}`):gut(8,'Du triffst keinen Ton, aber alle Herzen. Fast alle.')),
   ...w('leute','Unter die Leute mischen','Neue Bekanntschaften',()=>{if(ch(.55)){freund(s);z.neu++;gut(8,'Aus Small Talk wird Big Talk. Ihr tauscht Nummern.')}else gut(5,'Du erklärst einer Zimmerpflanze zwanzig Minuten lang Abseits. Sie hört gut zu.')}),
   ...w('pflicht','Wahrheit oder Pflicht','Die Flasche dreht sich von selbst',()=>wahl('Wahrheit oder Pflicht','Die Flasche zeigt auf dich. Natürlich.',[['Wahrheit','',()=>gut(9,reif()?'„Mit wem hier würdest du gern allein sein?“ Du antwortest ehrlich. Es wird sehr still, dann sehr laut.':'„Wen magst du heimlich?“ Du antwortest ehrlich. Der halbe Raum quietscht.')],['Pflicht','',()=>gut(15,`Du musst ${aus(reif()?PFLICHTH:PFLICHT)}. Du ziehst es durch. Tosender Applaus.`)]],false)),
   ...w('knut',`Mit ${N} in eine dunkle Ecke`,'Nur kurz. Bestimmt',()=>{naeher(pa,6);glut(pa,14);gut(12,`${N} zieht dich hinter den Vorhang. Zehn Minuten später ist dein Kragen schief, der Lippenstift auch, und zwei Leute klatschen langsam.`)},paH),
   ...w('flirt','Gäste kennenlernen',pa?`Reden, flirten, tanzen. ${N} ist auch hier`:'Reden, flirten, tanzen',()=>{z.r--;partyFlirt(z)},reif()&&s.orient!=='niemand'),
   ...w('wasser','Wasser trinken und durchatmen','Hilft gegen morgen',()=>{z.alk=Math.max(0,z.alk-2);zsVon(s).prom=Math.max(0,zsVon(s).prom-14);gut(3,'Zwei Gläser Wasser und frische Luft. Dein Morgen-Ich weint vor Dankbarkeit.')},z.alk>0),
   ['Nach Hause gehen','',()=>partyEnde(z,'Du gehst, solange es schön ist.')]];
  wahl(z.p[0],`${vorher}\nRunde ${z.r+1} von ${PRUNDEN}. ${zsVon(s).prom>=60||hart_(z)?'Der Boden schwankt, und zwar nicht im Takt.':z.alk>1?'Du bist angeheitert.':'Du bist nüchtern.'}`,[['Stimmung','',()=>{},true,z.st],...l],false);D().querySelector('.di').classList.add('fest');portraitOben(200);pegelRein(s)}
function partyEnde(z,vorher){const pa=paarVon(s),d=hart_(z)?2:z.alk?1:0;if(z.st>=85)wirke({ruf:4,ruhm:1});if(z.p[0]==='Eigene Hausparty')wirke({ruf:5});sag(`${z.p[0]}: ${z.st>=85?'legendär':z.st>=60?'richtig gut':z.st>=40?'ganz nett':'eher lau'}.`);
  if(!z.fl){feiernE(d);if(d&&D().open)pegelRein(s);return}const p=z.fl,N=vorP(p),nach=()=>{s.alkP=kl((s.alkP||0)+[0,8,17][d]);if(d===2)s.kater=s.tag;if(d&&s.thera?.alk){delete s.thera.alk;sag('Die Entziehung ist abgebrochen. Morgen kannst du neu anfangen.')}};
  const fremd=(t,e,schwer)=>{nach();const r=wirke(e);if(pa)fremdMerken(p,'ein Kuss',.008);meld(N,t,r)};
  wahl('Vier Uhr früh',`${vorher}\n${N} wartet am Ausgang, die Jacke über der Schulter.${pa?` Du denkst kurz an ${vorP(pa)}.`:''}`,[
   d===2||zsVon(s).prom>=50?['Zusammen nach Hause gehen','Ihr seid beide viel zu betrunken dafür',()=>{},true]:['Zusammen nach Hause gehen',pa?'Das wäre Fremdgehen':'Eine Nacht, keine Versprechen',()=>nachtWahl({p,x:null,k:p.k,fest:0,v:65,gib:()=>{},key:'ons',vor:nach})],
   ['Ein Kuss zum Abschied','',()=>fremd(`Es bleibt bei einem Kuss. Es ist allerdings ein Kuss, von dem noch deine Enkel hören werden.`,{g:9},false)],
   ...(pa?[]:[['Wiedersehen wollen','Vielleicht wird mehr daraus',()=>{nach();if(ch(.5+s.w.a/300)){paarWerden(p,rnd(55,68)).glut=65;meld('Funken',`Aus einem Frühstück werden drei, aus drei wird etwas Festes. ${N} hat schon eine Zahnbürste bei dir.`,wirke({g:14}))}else meld(N,`${N} schreibt nie zurück. Zwei graue Haken, sonst nichts.`,wirke({g:-3}))}]]),
   [pa?`Mit ${vorP(pa)} heimgehen`:'Allein nach Hause','',()=>{nach();if(pa)naeher(pa,8);meld('Heimweg',pa?`Du hakst dich bei ${vorP(pa)} unter. „Hast du Spaß gehabt?“ Jetzt schon.`:'Kalte Luft, müde Füße, ein gutes Gefühl.',wirke({g:7}))}]],false)}

/** Jeden Tag: Leidenschaft kühlt ab, manchmal macht der Partner den ersten Schritt */
function nachtTag(still){const pa=paarVon(s);if(!pa||!reif()||s.haft)return;pa.glut=kl((pa.glut??35)-.7);const x=null,N=vorP(pa);if(still||plan.length||!heiss(pa,x)||pa.n<50)return;
  if(ch(.05+pa.glut/900))plan.push(()=>wahl(pa.name,aus([`${N} lehnt im Türrahmen, trägt deinen Lieblingspulli und offenbar nicht viel darunter. „Musst du heute wirklich noch lesen?“`,`Auf dem Spiegel steht in Dampfschrift: „Heute Abend. Zieh nichts Kompliziertes an.“`]),[['Das Buch zuklappen','',()=>{naeher(pa,8);glut(pa,12);meld(pa.name,`${aus(aus(STIMM)[4])(N)}`,wirke({g:13,h:1}))}],['„Morgen, versprochen“','',()=>{naeher(pa,-1);meld(pa.name,`${N} gibt dir einen Kuss auf die Stirn. „Ich nehm dich beim Wort.“`,wirke({g:3}))}]],false));
  else if(pa.glut<12&&ch(.06))plan.push(()=>wahl('Flaute',`${N} seufzt. „Wir sind wie zwei sehr nette Mitbewohner geworden.“`,[['Einen Abend nur für euch planen','',()=>{naeher(pa,8);glut(pa,30);meld(pa.name,`Kein Besuch, keine Handys, kein Haushalt. ${N} kichert wie am ersten Tag.`,wirke({g:9}))}],['Abwiegeln','',()=>{naeher(pa,-9);meld(pa.name,`${N} nickt und geht früh schlafen.`,wirke({g:-5}))}]],false))}

TAKT.push(still=>nachtTag(still));
SYM.unshift([/^Bar „Zur/,'🍸'],[/^Kontakte/,'📇'],[/^Oberstufenparty/,'🎈'],[/^Kostümball/,'🎃'],[/^Lagerfeuer/,'🔥'],[/^WG-Party/,'🏠'],[/^Club „/,'🪩'],[/^Maskenball/,'🎭'],[/Poolparty/,'🏊'],[/^Eigene Hausparty/,'🥳'],[/^Zeit zu zweit/,'🌹'],[/^Liebe machen/,'🌙'],[/^Was man über/,'🗯️'],[/^Neue Leute ansprechen/,'💞'],[/^Karaoke/,'🎤'],[/Tanzfläche/,'💃'],[/^An die Bar/,'🍹'],[/^Trinkspiel/,'🎲'],[/^Wahrheit oder/,'🍾'],[/^Wasser trinken/,'💧'],[/^Gäste kennen/,'👀'],[/dunkle Ecke/,'💋'],[/^Massage/,'💆'],[/Zusammen baden/,'🛁'],[/Strip-Schach/,'♟️'],[/^Necken/,'😏'],[/^Heiße Nachricht/,'📱']);
