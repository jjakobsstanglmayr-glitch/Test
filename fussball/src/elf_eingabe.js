// ---------- Fußball elf gegen elf: Bedienung ----------
// Erst die reine Erkennung (ohne Browser, damit Tests sie prüfen können), darunter Finger, Maus und Tastatur.
/** Wischrichtung auf einem Knopf: hoch, runter, links, rechts oder null */
const elfRichtung = (dx, dy, weg) => Math.hypot(dx, dy) < weg ? null : Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'rechts' : 'links' : dy > 0 ? 'runter' : 'hoch';
/** Vier Knöpfe a Pass, b Steil, c Schuss, d Sprint. Ohne Ball: Wechsel, Pressen, Grätsche, Sprint/Tackling
 *  sende(f) schickt Befehle, halte(name, an) meldet Dauerdruck, angriff() sagt, welche Belegung gilt. Zeiten in Sekunden */
function elfKnoepfe(T, sende, halte, angriff) {
  const E = T.eingabe, K = {}, kr = (k, t) => Math.max(0, Math.min(1, (t - K[k].t - .1) / E.passLaden)), schussKraft = t => Math.max(0, Math.min(1, (t - K.c.t) / T.schuss.ladezeit));
  const feuer = (k, f) => { K[k].weg = true; sende(f) };
  const wisch = (k, r, t) => { const q = K[k];
    if (q.an) {
      if (k === 'a') return feuer(k, { art: 'pass', sorte: { hoch: 'hoch', runter: 'doppel', rechts: 'scharf', links: 'hochscharf' }[r], kraft: kr(k, t) });
      if (k === 'b') return r === 'links' ? feuer(k, { art: 'schicken' }) : feuer(k, { art: 'steil', sorte: r === 'hoch' ? 'steilhoch' : 'steil', kraft: kr(k, t) });
      if (k === 'c') { if (r === 'links') return feuer(k, { art: 'finte' }); if (r === 'rechts') return feuer(k, { art: 'schuss', sorte: 'power', kraft: Math.max(.35, Math.min(.6, schussKraft(t))) }); q.sorte = r === 'runter' ? 'schlenzer' : 'heber'; return }
      // Sprintknopf: hoch Lupfer über den Gegner, links Fuß auf den Ball, rechts Drehung, runter Ball vorlegen
      sende(r === 'runter' ? { art: 'vorlegen' } : { art: 'trick', sorte: { hoch: 'lupfer', links: 'sohle', rechts: 'roulette' }[r] }); q.gewischt = true; return
    }
    if (k === 'd' && r === 'links') { q.gewischt = true; sende({ art: 'hart' }) } };
  return {
    runter(k, t) { K[k] = { t, an: angriff(), x: 0, y: 0 }; if (k === 'd') return halte('sprint', true); if (K[k].an) return; K[k].weg = true; if (k === 'a') sende({ art: 'wechsel' }); if (k === 'c') sende({ art: 'graetsch' }); if (k === 'b') { K[k].press = true; halte('pressen', true) } },
    zug(k, dx, dy, t) { const q = K[k]; if (!q || q.weg) return; const x = dx - q.x, y = dy - q.y, r = elfRichtung(x, y, E.wischWeg); if (!r || k === 'c' && q.sorte) return; if (k === 'd' && t - (q.wt ?? -9) < .35) return; q.wt = t; q.x = dx; q.y = dy; wisch(k, r, t) },
    hoch(k, t) { const q = K[k]; if (!q) return; if (k === 'd') { halte('sprint', false); if (!q.gewischt && t - q.t < E.halten) sende(angriff() ? { art: 'trick', sorte: 'uebersteiger' } : { art: 'steh' }) } else if (q.press) halte('pressen', false); else if (!q.weg) { if (k === 'a') sende({ art: 'pass', sorte: 'flach', kraft: kr(k, t) }); if (k === 'b') sende({ art: 'steil', sorte: 'steil', kraft: kr(k, t) }); if (k === 'c') sende({ art: 'schuss', sorte: q.sorte || 'normal', kraft: Math.max(.08, schussKraft(t)) }) } delete K[k] },
    weg(k) { if (!K[k]) return; if (k === 'd') halte('sprint', false); if (K[k].press) halte('pressen', false); delete K[k] },
    /** Jeden Takt: voll geladen löst aus, Ballverlust bricht das Laden ab */
    takt(t) { for (const k of ['a', 'b', 'c']) { const q = K[k]; if (!q || q.weg) continue; if (!angriff()) { q.weg = true; continue } if (k === 'c' ? t - q.t > T.schuss.ladezeit * 1.25 : t - q.t > E.passLaden * 1.5 + .1) this.voll(k, t) } },
    voll(k, t) { const q = K[k]; if (k === 'c') feuer(k, { art: 'schuss', sorte: q.sorte || 'normal', kraft: 1 }); else feuer(k, { art: k === 'a' ? 'pass' : 'steil', sorte: k === 'a' ? 'flach' : 'steil', kraft: 1 }); void t },
    kraft(t) { const c = K.c; if (c && !c.weg && c.an) return { art: 'schuss', k: schussKraft(t), sorte: c.sorte }; for (const k of ['a', 'b']) if (K[k] && !K[k].weg && K[k].an && kr(k, t) > .05) return { art: 'pass', k: kr(k, t) }; return null },
    gedrueckt: k => !!K[k]
  };
}
/** Virtueller Stick, der unter dem Daumen entsteht und ihm nachrutscht. Koordinaten in Bildpunkten */
function elfStick(T) {
  const E = T.eingabe, s = { an: false, eng: false, mx: 0, my: 0, x: 0, y: 0 }; let letzte = -9, kurz = false;
  s.runter = (x, y, t) => { s.eng = kurz && t - letzte < E.doppelt; s.an = true; s.mx = x; s.my = y; s.x = s.y = 0; s.t0 = t; s.weit = 0 };
  s.zug = (x, y) => { let dx = x - s.mx, dy = y - s.my, l = Math.hypot(dx, dy); s.weit = Math.max(s.weit, l); const R = E.stickWeg; if (l > R * 1.25) { const f = (l - R * 1.25) / l; s.mx += dx * f; s.my += dy * f; dx = x - s.mx; dy = y - s.my; l = Math.hypot(dx, dy) } const k = Math.min(1, l / R) / (l || 1); s.x = dx * k; s.y = dy * k };
  s.hoch = t => { kurz = t - s.t0 < .22 && s.weit < 14; letzte = t; s.an = s.eng = false; s.x = s.y = 0; return kurz };
  s.wert = () => { const l = Math.hypot(s.x, s.y); return l < E.totzone ? null : { x: s.x / l, y: s.y / l, l: l > E.voll ? 1 : .55 + .45 * (l - E.totzone) / (E.voll - E.totzone) } }; return s;
}
/** Wischbahn auf dem Feld auswerten: Länge, Tempo (Bildhöhen je Sekunde), Bogen von -1 bis 1 (rechts positiv) */
function elfBahn(P, sek, hoehe) { const a = P[0], e = P[P.length - 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (!l) return { l: 0, tempo: 0, bogen: 0 }; const nx = -(e[1] - a[1]) / l, ny = (e[0] - a[0]) / l; let w = 0; for (const p of P) { const d = (p[0] - a[0]) * nx + (p[1] - a[1]) * ny; if (Math.abs(d) > Math.abs(w)) w = d } return { l, tempo: l / hoehe / Math.max(.03, sek), bogen: Math.max(-1, Math.min(1, -w / l * 4)) } }
/** Wischtempo in Schusskraft: unter 1 aufs Tor, darüber geht der Ball drüber */
const elfWischKraft = tempo => Math.max(.3, (tempo - .6) / 7.5);

/** Finger, Maus und Tastatur an die Erkennung hängen. o: { B Fläche, knopf: Liste der Knöpfe, lokal(e), groesse(): [b, h], knoepfe, stick, geste(P, sek), pause } */
function elfHaende(o) {
  const { B, lokal, knoepfe, stick } = o, jetzt = () => performance.now() / 1000, weg = []; const an = (z, n, f, w) => { z.addEventListener(n, f, w); weg.push(() => z.removeEventListener(n, f, w)) }; let sid = null, wisch = null;
  for (const e of o.knopf) { const k = e.dataset.k; let id = null, a = null; an(e, 'pointerdown', v => { v.preventDefault(); v.stopPropagation(); if (id != null) return; id = v.pointerId; a = lokal(v); try { e.setPointerCapture(id) } catch { } e.classList.add('an'); o.eingabe?.(v); knoepfe.runter(k, jetzt()) }); an(e, 'pointermove', v => { if (v.pointerId !== id) return; const p = lokal(v); knoepfe.zug(k, p[0] - a[0], p[1] - a[1], jetzt()) }); const los = v => { if (v.pointerId !== id) return; v.stopPropagation(); id = null; e.classList.remove('an'); o.eingabe?.(v); knoepfe.hoch(k, jetzt()) }; an(e, 'pointerup', los); an(e, 'pointercancel', los) }
  an(B, 'pointerdown', e => { if (e.target.closest('button,input,select,.f11m')) return; e.preventDefault(); const p = lokal(e), [b, h] = o.groesse(); try { B.setPointerCapture(e.pointerId) } catch { } if (sid == null && p[0] < b * .42 && p[1] > h * .16 && !o.amBall?.(p)) { sid = e.pointerId; stick.P = [p]; stick.te = e.timeStamp / 1000; stick.runter(p[0], p[1], jetzt()); o.eingabe?.(e) } else if (!wisch) wisch = { id: e.pointerId, P: [p], t: e.timeStamp / 1000 } });
  an(B, 'pointermove', e => { if (e.pointerId === sid) { for (const q of e.getCoalescedEvents?.() || [e]) { const p = lokal(q); stick.zug(p[0], p[1]); stick.P.push(p) } o.eingabe?.(e) } else if (e.pointerId === wisch?.id) wisch.P.push(lokal(e)) });
  const ende = e => { if (e.pointerId === sid) { sid = null; const p = lokal(e), P = stick.P, sek = e.timeStamp / 1000 - stick.te; if (stick.hoch(jetzt())) o.geste([p], .1); else if (sek < .3 && Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) > 105) o.geste(P, sek, true); return } if (e.pointerId === wisch?.id) { const w = wisch; wisch = null; if (e.type === 'pointerup') o.geste(w.P, e.timeStamp / 1000 - w.t) } }; an(B, 'pointerup', ende); an(B, 'pointercancel', ende); an(B, 'contextmenu', e => e.preventDefault());
  // Tastatur: WASD oder Pfeile laufen, J K L Umschalt sind die Knöpfe, I M Komma Punkt wischen auf dem gehaltenen Knopf, C enges Dribbling
  const T_ = { KeyJ: 'a', KeyK: 'b', KeyL: 'c', ShiftLeft: 'd', ShiftRight: 'd', Space: 'd' }, R_ = { KeyI: [0, -60], KeyM: [0, 60], Comma: [-60, 0], Period: [60, 0] }, L_ = new Set(), lauf = () => { const h = k => L_.has(k) ? 1 : 0, x = h('KeyD') + h('ArrowRight') - h('KeyA') - h('ArrowLeft'), y = h('KeyS') + h('ArrowDown') - h('KeyW') - h('ArrowUp'), l = Math.hypot(x, y); if (sid != null) return; stick.x = l ? x / l : 0; stick.y = l ? y / l : 0; stick.eng = h('KeyC') > 0 };
  an(window, 'keydown', e => { if (e.target.matches?.('input,textarea,select')) return; if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) o.pause(); return } if (T_[e.code] || R_[e.code] || /^(Arrow|Key[WASDC])/.test(e.code)) { e.preventDefault(); e.stopPropagation() } if (e.repeat) return; o.eingabe?.(e); L_.add(e.code); const k = T_[e.code]; if (k && !knoepfe.gedrueckt(k)) knoepfe.runter(k, jetzt()); const r = R_[e.code]; if (r) for (const q of 'abcd') if (knoepfe.gedrueckt(q)) { knoepfe.zug(q, 0, 0, jetzt()); knoepfe.zug(q, r[0], r[1], jetzt()) } lauf() }, true);
  an(window, 'keyup', e => { L_.delete(e.code); const k = T_[e.code]; if (k) knoepfe.hoch(k, jetzt()); lauf() }, true);
  const loslassen = () => { L_.clear(); sid = null; wisch = null; stick.an = stick.eng = false; stick.x = stick.y = 0; for (const k of 'abcd') knoepfe.weg(k); o.knopf.forEach(e => e.classList.remove('an')) }; an(window, 'blur', loslassen);
  return { loslassen, get wisch() { return wisch }, ende: () => { loslassen(); weg.forEach(f => f()) } };
}
if (typeof module !== 'undefined') module.exports = { elfRichtung, elfKnoepfe, elfStick, elfBahn, elfWischKraft };
