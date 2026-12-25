// Zeichnet Körper und Köpfe. k: haut, haar, frisur, brille, bart, fett (0-100), mus (0-100)
const meinArt=()=>undefined;
/** Was man dem Körper heute ansieht: voller Bauch, Rausch, Kater, Krankheit, Babybauch */
const zustandK=()=>{const q=s.schwanger;return{voll:zsVon(s).satt/100,rausch:zsVon(s).prom>12?zsVon(s).prom/100:0,kater:s.katerT===s.tag?1:0,krank:(s.leiden||[]).some(l=>['grippe','erkaelt','corona','magen'].includes(l[0]))||s.w.h<22?1:0,schwanger:q?.wer==='i'?kl((s.tag-q.tag-60)/200,0,1):0}};
const ich=()=>{if(s.alter<18)return jungK(s.koerper,s.g,s.alter,s.shirt);const o={g:s.g,...s.koerper,...(s.alter>55&&!s.koerper.gefaerbt?{haar:s.alter>68?'#d9dade':'#8f9096'}:{}),alt:s.alter>58,zst:zustandK(),an:Object.fromEntries(Object.entries(s.an).filter(([d,v])=>v&&s.dinge.includes(d)))};ICHK.add(o);return o};
const FMAX=184.4; // größte Körperfülle
const KOST={wenig:['Wenig essen',14],normal:['Normal essen',38],viel:['Viel essen',72],sehrviel:['Festmahl, jeden Tag',96],riesig:['Rund um die Uhr schlemmen',160]};
const isst=n=>{satter(s,8+n*4);s.koerper.fett=kl(s.koerper.fett+n*.9,6,FMAX)};
/** Zunehmen in gleich großen Tagesschritten: Wer dauerhaft mehr isst, erreicht nach 60 Wochen die größte Körperfülle. o merkt sich den Schritt */
const ZUTAGE=420; // 60 Wochen bis zur größten Körperfülle, jede Woche eine Stufe

function zuTag(f,ziel,o){if(ziel-f<.05){delete o.zu;return Math.max(f,ziel)}o.zu??=(FMAX-f)/ZUTAGE;const n=Math.min(ziel,f+Math.max(o.zu,(FMAX-38)/ZUTAGE));if(ziel-n<.05){delete o.zu;return ziel}return n}
/** Körper verändert sich jeden Tag ein kleines Stück in Richtung Essgewohnheit, Muskeln schwinden ohne Training. */
function koerperTag(){const k=s.koerper;const fit=s.plan==='fit',ei=k.essart==='protein'&&s.plan?1.35:1;const zf=zielF(k)-(fit?6:0);if(zf>k.fett)k.fett=kl(zuTag(k.fett,zf,k),6,FMAX);else{delete k.zu;k.fett=kl(k.fett+(zf-k.fett)*.012,6,FMAX)}if(fit)s.w.h=kl(s.w.h+.25);if(k.essart==='suess'){s.w.g=kl(s.w.g+.35);s.w.h=kl(s.w.h-.25)}if(k.essart==='gruen')s.w.h=kl(s.w.h+.3);k.mus=kl(k.mus-(k.mus>Math.max(22,(k.basisM||0)*.85)?.045:0)+(s.plan?(fit?.06:.14)*ei*(1.1-k.mus/100):0),4,100);if(k.fett<17){s.w.h=kl(s.w.h-.12);s.w.g=kl(s.w.g-.06)}if(k.fett>88)s.w.h=kl(s.w.h-(k.fett>125?.09:.04));if(k.mus>50)s.w.h=kl(s.w.h+.08);if(s.fluch&&s.fluch.bis<s.tag)s.fluch=null}
// 60 Stufen über der normalen Figur. Beim Zunehmen kommt jeden Tag mindestens eine dazu
const GEWST=['etwas weicher','leicht gepolstert','sanft gerundet','gut genährt','ein wenig rundlich','wohlgenährt','angenehm rundlich','rundlich','deutlich rundlich','gut gepolstert','pummelig','schön pummelig','mollig','richtig mollig','füllig','sehr füllig','vollschlank','stattlich','sehr stattlich','üppig','sehr üppig','beleibt','sehr beleibt','korpulent','sehr korpulent','rund','schön rund','richtig rund','sehr rund','auffallend rund','dick','ziemlich dick','richtig dick','sehr dick','ausgesprochen dick','wuchtig','sehr wuchtig','massig','sehr massig','gewaltig','sehr gewaltig','mächtig rund','ungeheuer rund','riesig','wahrhaft riesig','kolossal','sehr kolossal','fast kugelrund','kugelrund','riesig und kugelrund','gigantisch','sehr gigantisch','monumental rund','überwältigend rund','unglaublich rund','berghoch','rund wie ein Vollmond','rund wie ein Gasballon','rund wie eine Hüpfburg','so rund wie es nur geht'];
const gewStufe=k=>Math.max(0,Math.min(60,Math.floor(((k.fett??38)-38)/(FMAX-38)*60+.02)));
const bauWort=k=>{const n=gewStufe(k),m=k.mus??25;return n?GEWST[n-1]+(m>55?', dazu muskulös':''):k.fett<17?'sehr dünn':k.fett<30?(m>50?'drahtig und stark':'schlank'):m>60?'muskulös':m>38?'sportlich':'normal gebaut'};
const gewText=k=>gewStufe(k)?`Stufe ${gewStufe(k)} von 60: ${bauWort(k)}`:bauWort(k);
const ESSART={normal:['Ausgewogen','Von allem etwas',0],protein:['Eiweißreich','Muskeln wachsen beim Training schneller',0],suess:['Vor allem Süßes','Macht glücklich, aber runder und müde',10],gruen:['Viel Gemüse','Gut für die Gesundheit, macht etwas schlanker',-7]};
const zielF=k=>k.kost==='riesig'?FMAX:kl(KOST[k.kost][1]+(k.basis??38)-38+(ESSART[k.essart]||ESSART.normal)[2],8,FMAX);
const trend=k=>{const z=zielF(k)-k.fett;return Math.abs(z)<3?'Dein Gewicht bleibt gerade gleich.':z>0?'Du nimmst gerade zu.':'Du nimmst gerade ab.'};
