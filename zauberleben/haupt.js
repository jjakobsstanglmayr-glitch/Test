// ---------- Ursprüngliches Aussehen festhalten, auch bei älteren Spielständen ----------
const geburtAlt=geburt;geburt=function(o){geburtAlt(o);s.urk=null;ursprung()};
/** Ursprüngliches Aussehen einmal festhalten */
function ursprung(){if(s&&!s.urk)s.urk=kopie(s.koerper);if(s&&!s.schrank){s.schrank=[];besitzNeu(s.koerper)}}
const ergaenzeAlt=ergaenze;ergaenze=function(){ergaenzeAlt();ursprung()};
