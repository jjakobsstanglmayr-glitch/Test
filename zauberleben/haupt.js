// ---------- Ursprüngliches Aussehen festhalten, auch bei älteren Spielständen ----------
const geburtAlt=geburt;geburt=function(o){geburtAlt(o);s.urk=null;ursprung()};
/** Ursprüngliches Aussehen einmal festhalten */
function ursprung(){if(s&&!s.urk)s.urk=kopie(s.koerper);if(s&&!s.schrank){s.schrank=[];besitzNeu(s.koerper)}}
const ergaenzeAlt=ergaenze;ergaenze=function(){ergaenzeAlt();ursprung()};
// Haustiere: alte Käufe übernehmen. Tägliche Prüfungen für Tiere und Schwangerschaft
const ergaenzeH=ergaenze;ergaenze=function(){s.tiere??=[];for(const b of(s.besitz||[]).filter(b=>b[3]==='t'))if(s.tiere.length<4)s.tiere.push({art:TIER[b[1]]?b[1]:'Katze',name:TIERNAMEN[s.tiere.length*3%16],n:60,satt:80,geb:s.tag,tricks:0});if(s.besitz)s.besitz=s.besitz.filter(b=>b[3]!=='t');ergaenzeH()};
const einTagAlt=einTag;einTag=function(still){einTagAlt(still);if(s.tot)return;tierTag(still);schwangerTag();gesundTag(still)};
