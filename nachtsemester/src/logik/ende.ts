import { FIGUREN, figur, vorname } from '../inhalte/figuren'
import { JOBS } from '../inhalte/welt'
import type { Spiel } from './typen'
import { bezug, studierende } from './kern'

export const gesamtschnitt = (s: Spiel) => (s.zeugnisse.length ? s.zeugnisse.reduce((x, z) => x + z.schnitt, 0) / s.zeugnisse.length : 5)
const m = (s: Spiel, k: string) => s.merker[k] ?? 0

export const AUSZEICHNUNGEN: { name: string; text: string; wenn: (s: Spiel) => boolean }[] = [
  { name: 'Goldrand', text: 'Gesamtschnitt besser als 1,8', wenn: (s) => s.ende === 'abschluss' && gesamtschnitt(s) < 1.8 },
  { name: 'Knapp daneben ist auch drin', text: 'Abschluss mit einem Schnitt über 3,3', wenn: (s) => s.ende === 'abschluss' && gesamtschnitt(s) > 3.3 },
  { name: 'Alle Wetter', text: 'Mindestens zwölf Wetterzauber gelernt', wenn: (s) => s.zauber.length >= 12 },
  { name: 'Suppenkelle', text: 'Den Blitzfang-Pokal gewonnen', wenn: (s) => s.blitz.pokale > 0 },
  { name: 'Leitdrachen', text: 'Die Querschläger angeführt', wenn: (s) => s.blitz.kapitaen },
  { name: 'Tiefenlicht', text: 'Odiles Geheimnis ganz gelüftet', wenn: (s) => s.odile.kapitel >= 7 },
  { name: 'Rufende Stimme', text: 'Altwind Name für Name befreit', wenn: (s) => m(s, 'tiefe_gerufen') > 0 },
  { name: 'Sitzfleisch', text: 'Mindestens 25-mal Amtsgeschäfte geführt', wenn: (s) => m(s, 'amtsarbeit') >= 25 },
  { name: 'Lange Tafel', text: 'Sechs enge Freundschaften', wenn: (s) => studierende.filter((f) => bezug(s, f.id).naehe >= 45).length >= 6 },
  { name: 'Aus Feind wird Freund', text: 'Viktor Eisenhut für dich gewonnen', wenn: (s) => bezug(s, 'viktor').naehe >= 40 },
  { name: 'Zu zweit im Regen', text: 'Das Studium mit fester Beziehung beendet', wenn: (s) => !!s.partner },
  { name: 'Schneegestöber', text: 'Acht gelungene Streiche', wenn: (s) => m(s, 'streiche') >= 8 },
  { name: 'Letzter Handschuh', text: 'Fünf Wetterduelle gewonnen', wenn: (s) => m(s, 'duelle') >= 5 },
  { name: 'Dritter Steg', text: 'Zwanzig Nächte geschmuggelt', wenn: (s) => s.schichten.schmuggel >= 20 },
  { name: 'Volle Gläser', text: 'Mehr als 400 Tropfen gespart', wenn: (s) => s.werte.geld >= 400 },
  { name: 'Reine Tinte', text: 'Nie geschummelt, nie verwarnt', wenn: (s) => s.ende === 'abschluss' && !m(s, 'geschummelt') && !m(s, 'erwischt') && s.verwarnungen === 0 },
  { name: 'Nachtlicht', text: 'Jemandem aus dem ersten Jahr durchs Studium geholfen', wenn: (s) => m(s, 'mentor') > 0 },
  { name: 'Möwenehre', text: 'Von Admiral respektiert', wenn: (s) => m(s, 'admiral') > 0 },
]

/** Lebensausblick: ein paar Absätze, die sich aus dem ganzen Studium ergeben. */
export function ausblick(s: Spiel): string[] {
  const t: string[] = []
  const g = gesamtschnitt(s)
  const lieblingsjob = (Object.entries(s.schichten) as [keyof typeof JOBS, number][]).sort((a, b) => b[1] - a[1])[0]
  if (s.ende === 'rauswurf') t.push(lieblingsjob[1] > 15 ? `Unterwind nimmt dich auf, ohne Fragen zu stellen. Aus dem Nebenjob (${JOBS[lieblingsjob[0]].name}) wird ein Beruf, aus dem Beruf ein Name, den man am Hafen mit Respekt ausspricht.` : 'Du stehst mit deinem Koffer am Fuß der vierhundert Stufen. Es dauert ein Jahr, bis du wieder nach oben schaust. Da hast du schon einen kleinen Laden für ehrliches Wetter, und er läuft.')
  else if (s.blitz.kapitaen && s.blitz.siege >= 8) t.push('Die Küstenliga ruft. Du fängst Blitze vor Zehntausenden, und in jedem Interview erzählst du vom Dach der Sturmwarte.')
  else if (s.amt === 'rat' && s.werte.ruf >= 60) t.push('Du gehst in die Politik. Dein erstes Gesetz regelt das Recht auf warmes Badewasser. Es wird einstimmig angenommen.')
  else if (m(s, 'meisterglas') && s.schichten.glas >= 40) t.push('Meisterin Tamm übergibt dir die Werkstatt, ohne ein Wort zu verlieren. Deine Gläser halten Stürme, die noch gar nicht erfunden sind.')
  else if (g < 1.9 && s.werte.wissen >= 60) t.push('Du bleibst an der Sturmwarte und lehrst. In deiner ersten Vorlesung schläft jemand ein. Du deckst die Person zu und redest leiser weiter.')
  else if (s.schichten.schmuggel >= 30) t.push('Offiziell handelst du mit Einmachgläsern. Inoffiziell weiß jeder Hafen zwischen hier und dem Horizont, wen man fragt, wenn man Wetter braucht.')
  else if (s.werte.magie >= 75) t.push('Du gehst auf Sturmjagd, mit einem eigenen Schiff. Es heißt „Vierhundert Stufen“.')
  else if (s.werte.ausstrahlung >= 65) t.push('Du übernimmst das Nebelkino Laterna. An manchen Abenden steigst du selbst in den Nebel und erzählst. Die Schlange reicht bis zur Mole.')
  else t.push('Du eröffnest ein kleines Büro für Alltagswetter: Trockenheit für Hochzeiten, Regen für Gärten, Nebel für schüchterne Leute. Es ist nie leer.')

  if (m(s, 'tiefe_gerufen')) t.push('Die Menschen aus Altwind lernen, dass es ein Morgen gibt. Aurel Ferrant ist jetzt jünger als seine kleine Schwester und zieht sie damit auf. Odile schläft durch. Jede Nacht.')
  else if (m(s, 'tiefe_frei')) t.push('Wo das Wolkenmeer war, liegt nun ein Tal mit Lichtern. Fremdes Wetter in Gläsern gibt es kaum noch, dafür Straßen, Märkte und zweihundert Jahre alte Rezepte für Linsensuppe. Odile zieht zu ihrem Bruder ins Tal.')
  else if (m(s, 'tiefe_versiegelt')) t.push('Der Pegel sinkt, Handbreit für Handbreit. Nur du und Odile wisst, was es gekostet hat. Einmal im Jahr lasst ihr gemeinsam ein Seil hinunter, mit frischem Brot daran. Es kommt immer leer zurück.')
  else if (s.odile.kapitel >= 3) t.push('Was unter dem Wolkenmeer liegt, hast du nie ganz erfahren. Manchmal, bei offenem Fenster, hörst du jemanden nach einem Hut suchen. Du weißt genug, um das Fenster nicht zu schließen.')
  else t.push('Vom Wolkenmeer weißt du nur, dass es jedes Jahr ein Stück höher steht. Die neue Rektorin nennt es normale Schwankungen.')

  if (s.partner) { const n = vorname(s.partner); t.push(m(s, 'zukunft') ? `${n} und du findet das Haus mit dem runden Fenster wirklich. Über die Farbe der Tür streitet ihr bis heute.` : `${n} bleibt an deiner Seite. Ihr habt keinen Plan, aber zwei Schirme.`) }
  else if (m(s, 'beziehungen')) t.push('In der Liebe war es wechselhaft mit sonnigen Abschnitten. Du würdest keinen Tag davon zurückgeben, höchstens zwei.')
  else t.push('Du lebst so, wie es dir gefällt, mit einem Schlüssel, einem Fenster und Leuten, die ungefragt zum Abendessen kommen.')

  const beste = [...FIGUREN].filter((f) => f.id !== s.partner && s.beziehungen[f.id]).sort((a, b) => bezug(s, b.id).naehe - bezug(s, a.id).naehe)[0]
  if (beste && bezug(s, beste.id).naehe >= 25) t.push(`Mit ${figur(beste.id)!.name} telefonierst du jeden Sonntag. Es geht um nichts, und das dauert meistens zwei Stunden.`)
  if (m(s, 'duerre') > 0) t.push('Nach Hochkar bist du nie wieder gefahren. In deinem Keller steht ein Glas Regen, beschriftet mit einem Datum. Eines Tages bringst du es hin.')
  return t
}
