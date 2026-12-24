/**
 * Alle frei steuerbaren Körper- und Gesichtsparameter.
 *
 * 0 = neutral, ±1 = Reichweite eines MakeHuman-Targets. Werte darüber hinaus werden linear
 * extrapoliert – es gibt absichtlich keine harte Grenze. `soft` ist nur der Reglerbereich in
 * der Oberfläche; per Zahleneingabe, Chat oder Eingriff sind beliebige Werte möglich.
 */
export interface ParamDef {
  id: string;
  label: string;
  group: ParamGroup;
  neg: string[];
  pos: string[];
  soft: number;
  /** Alles über ±1 hinaus geht in diesen Morph, damit extreme Werte rund bleiben */
  over?: string;
  hint?: string;
}
export type ParamGroup =
  | 'Kopfform' | 'Augen' | 'Brauen & Stirn' | 'Nase' | 'Mund & Lippen' | 'Kiefer & Kinn' | 'Wangen' | 'Ohren'
  | 'Oberkörper' | 'Brust' | 'Taille & Bauch' | 'Hüfte & Po' | 'Arme & Hände' | 'Beine & Füße' | 'Fettverteilung';

const P: ParamDef[] = [];
/** `t` = Target-Stamm; Endungen werden als [neg, pos] angegeben. */
function p(group: ParamGroup, id: string, label: string, t: string | string[], ends: [string, string] = ['decr', 'incr'], soft = 1.5, hint?: string) {
  const l = Array.isArray(t) ? t : [t];
  P.push({ id, label, group, soft, hint, neg: ends[0] ? l.map((x) => `${x}-${ends[0]}`) : [], pos: ends[1] ? l.map((x) => `${x}-${ends[1]}`) : [] });
}
function one(group: ParamGroup, id: string, label: string, target: string, soft = 1) {
  P.push({ id, label, group, soft, neg: [], pos: [target] });
}

// ---- Gesicht -------------------------------------------------------------
for (const [id, label] of [['oval', 'Oval'], ['round', 'Rund'], ['rectangular', 'Länglich'], ['square', 'Kantig'], ['triangular', 'Dreieckig'], ['invertedtriangular', 'Herzförmig'], ['diamond', 'Diamant']])
  one('Kopfform', `face_${id}`, `Gesichtsform: ${label}`, `head/head-${id}`);
p('Kopfform', 'headWidth', 'Kopfbreite', 'head/head-scale-horiz');
p('Kopfform', 'headHeight', 'Kopfhöhe', 'head/head-scale-vert');
p('Kopfform', 'headDepth', 'Kopftiefe', 'head/head-scale-depth');
p('Kopfform', 'faceFat', 'Gesichtsfülle', 'head/head-fat', undefined, 2);
p('Kopfform', 'neckWidth', 'Halsbreite', 'neck/neck-scale-horiz');
p('Kopfform', 'neckLength', 'Halslänge', 'neck/measure-neck-height');
p('Kopfform', 'doubleChin', 'Doppelkinn', 'neck/neck-double', undefined, 2);

p('Augen', 'eyeSize', 'Augengröße', 'eyes/eye-scale');
p('Augen', 'eyeHeight', 'Öffnung Mitte', 'eyes/eye-height2');
p('Augen', 'eyeHeightInner', 'Öffnung innen', 'eyes/eye-height1');
p('Augen', 'eyeHeightOuter', 'Öffnung außen', 'eyes/eye-height3');
p('Augen', 'eyeDistance', 'Augenabstand', 'eyes/eye-trans', ['in', 'out']);
p('Augen', 'eyePos', 'Augenhöhe', 'eyes/eye-trans', ['down', 'up']);
p('Augen', 'eyeInner', 'Innenwinkel', 'eyes/eye-corner1', ['down', 'up']);
p('Augen', 'eyeOuter', 'Außenwinkel', 'eyes/eye-corner2', ['down', 'up'], 2);
p('Augen', 'eyeEpicanthus', 'Lidfalte (Epikanthus)', 'eyes/eye-epicanthus', ['out', 'in']);
p('Augen', 'eyeFold', 'Lidfalte Höhe', 'eyes/eye-eyefold', ['down', 'up']);
p('Augen', 'eyeFoldShape', 'Lidfalte Form', 'eyes/eye-eyefold', ['concave', 'convex']);
p('Augen', 'eyeBags', 'Tränensäcke', 'eyes/eye-bag', undefined, 2);

p('Brauen & Stirn', 'browHeight', 'Brauenhöhe', 'eyebrows/eyebrows-trans', ['down', 'up']);
p('Brauen & Stirn', 'browAngle', 'Brauenwinkel', 'eyebrows/eyebrows-angle', ['down', 'up']);
p('Brauen & Stirn', 'browDepth', 'Brauenwulst', 'eyebrows/eyebrows-trans', ['backward', 'forward']);
p('Brauen & Stirn', 'foreheadHeight', 'Stirnhöhe', 'forehead/forehead-scale-vert');
p('Brauen & Stirn', 'foreheadBulge', 'Stirnwölbung', 'forehead/forehead-nubian');
p('Brauen & Stirn', 'temples', 'Schläfen', 'forehead/forehead-temple');

p('Nase', 'noseWidth', 'Breite', 'nose/nose-scale-horiz', undefined, 2);
p('Nase', 'noseLength', 'Länge', 'nose/nose-scale-vert', undefined, 2);
p('Nase', 'noseDepth', 'Vorsprung', 'nose/nose-scale-depth', undefined, 2);
p('Nase', 'noseVolume', 'Volumen', 'nose/nose-volume');
p('Nase', 'noseBridge', 'Rückenbreite oben', 'nose/nose-width1');
p('Nase', 'noseBridgeMid', 'Rückenbreite Mitte', 'nose/nose-width2');
p('Nase', 'noseBridgeLow', 'Rückenbreite unten', 'nose/nose-width3');
p('Nase', 'noseHump', 'Höcker', 'nose/nose-hump', undefined, 2);
p('Nase', 'noseCurve', 'Schwung', 'nose/nose-curve', ['concave', 'convex'], 2);
p('Nase', 'noseTip', 'Spitze hoch/tief', 'nose/nose-point', ['down', 'up'], 2);
p('Nase', 'noseTipWidth', 'Spitze Breite', 'nose/nose-point-width');
p('Nase', 'nostrilWidth', 'Nasenlöcher Breite', 'nose/nose-nostrils-width');
p('Nase', 'nostrilFlare', 'Nasenflügel', 'nose/nose-flaring');
p('Nase', 'nosePos', 'Position', 'nose/nose-trans', ['down', 'up']);
p('Nase', 'noseBase', 'Nasenwurzel', 'nose/nose-base', ['down', 'up']);
p('Nase', 'noseGreek', 'Griechisches Profil', 'nose/nose-greek');

p('Mund & Lippen', 'mouthWidth', 'Mundbreite', 'mouth/mouth-scale-horiz');
p('Mund & Lippen', 'lipFullUpper', 'Oberlippe Volumen', ['mouth/mouth-upperlip-volume', 'mouth/mouth-upperlip-height'], undefined, 3);
p('Mund & Lippen', 'lipFullLower', 'Unterlippe Volumen', ['mouth/mouth-lowerlip-volume', 'mouth/mouth-lowerlip-height'], undefined, 3);
p('Mund & Lippen', 'lipWidthUpper', 'Oberlippe Breite', 'mouth/mouth-upperlip-width');
p('Mund & Lippen', 'lipWidthLower', 'Unterlippe Breite', 'mouth/mouth-lowerlip-width');
p('Mund & Lippen', 'cupidsBow', 'Amorbogen', 'mouth/mouth-cupidsbow', undefined, 2);
p('Mund & Lippen', 'mouthCorners', 'Mundwinkel', 'mouth/mouth-angles', ['down', 'up']);
p('Mund & Lippen', 'mouthDepth', 'Mundvorsprung', 'mouth/mouth-trans', ['backward', 'forward']);
p('Mund & Lippen', 'mouthPos', 'Mundhöhe', 'mouth/mouth-trans', ['down', 'up']);
p('Mund & Lippen', 'dimples', 'Grübchen', 'mouth/mouth-dimples', ['out', 'in']);
p('Mund & Lippen', 'laughLines', 'Lachfalten', 'mouth/mouth-laugh-lines', ['out', 'in']);

p('Kiefer & Kinn', 'jawWidth', 'Kieferbreite', 'chin/chin-bones', undefined, 2);
p('Kiefer & Kinn', 'jawDrop', 'Kieferwinkel', 'chin/chin-jaw-drop', undefined, 2);
p('Kiefer & Kinn', 'chinWidth', 'Kinnbreite', 'chin/chin-width');
p('Kiefer & Kinn', 'chinHeight', 'Kinnhöhe', 'chin/chin-height');
p('Kiefer & Kinn', 'chinProminent', 'Kinnvorsprung', 'chin/chin-prominent', undefined, 2);
p('Kiefer & Kinn', 'chinPrognathism', 'Unterkiefer vor/zurück', 'chin/chin-prognathism');
p('Kiefer & Kinn', 'chinCleft', 'Kinngrübchen', 'chin/chin-cleft');
one('Kiefer & Kinn', 'chinTriangle', 'Spitzes Kinn', 'chin/chin-triangle');

p('Wangen', 'cheekBones', 'Wangenknochen', 'cheek/cheek-bones', undefined, 2);
p('Wangen', 'cheekVolume', 'Wangenfülle', 'cheek/cheek-volume', undefined, 2);
p('Wangen', 'cheekInner', 'Innere Wange', 'cheek/cheek-inner');
p('Wangen', 'cheekHeight', 'Wangenhöhe', 'cheek/cheek-trans', ['down', 'up']);

p('Ohren', 'earSize', 'Größe', 'ears/ear-scale');
p('Ohren', 'earWing', 'Abstehend', 'ears/ear-wing');
p('Ohren', 'earLobe', 'Ohrläppchen', 'ears/ear-lobe');
one('Ohren', 'earPointed', 'Spitz', 'ears/ear-shape-pointed');

// ---- Körper --------------------------------------------------------------
P.push({ id: 'proportions', label: 'Proportionen', group: 'Oberkörper', soft: 1.5, neg: ['macro/uncommonproportions'], pos: ['macro/idealproportions'] });
p('Oberkörper', 'shoulderWidth', 'Schulterbreite', 'torso/measure-shoulder-dist', undefined, 2);
p('Oberkörper', 'torsoWidth', 'Oberkörper Breite', 'torso/torso-scale-horiz');
p('Oberkörper', 'torsoDepth', 'Oberkörper Tiefe', 'torso/torso-scale-depth');
p('Oberkörper', 'torsoLength', 'Oberkörper Länge', 'torso/torso-scale-vert', undefined, 1);
p('Oberkörper', 'vShape', 'V-Form', 'torso/torso-vshape');
p('Oberkörper', 'ribcage', 'Unterbrustumfang', 'torso/measure-underbust-circ', undefined, 2);
p('Oberkörper', 'backMuscle', 'Rückenmuskulatur', 'torso/torso-muscle-dorsi', undefined, 2);

// breastSize / breastFirmness werden in body.ts auf die Cup-×-Festigkeits-Targets abgebildet
P.push({ id: 'breastSize', label: 'Brustgröße', group: 'Brust', neg: [], pos: [], soft: 2.5 });
P.push({ id: 'breastFirmness', label: 'Festigkeit', group: 'Brust', neg: [], pos: [], soft: 1 });
p('Brust', 'breastDistance', 'Abstand', 'breast/breast-dist', undefined, 1.5);
p('Brust', 'breastHeight', 'Position', 'breast/breast-trans', ['down', 'up'], 1.5);
p('Brust', 'breastProjection', 'Projektion', 'breast/breast-point', undefined, 1.5);
p('Brust', 'breastRoundness', 'Fülle unten/oben', 'breast/breast-volume-vert', ['down', 'up'], 1.5);
p('Brust', 'bust', 'Brustumfang', 'torso/measure-bust-circ', undefined, 2);

p('Taille & Bauch', 'waist', 'Taillenumfang', 'torso/measure-waist-circ', undefined, 3);
p('Taille & Bauch', 'belly', 'Bauchumfang', 'stomach/stomach-pregnant', undefined, 3);
p('Taille & Bauch', 'bellyTone', 'Bauch straff ↔ weich', 'stomach/stomach-tone', ['incr', 'decr'], 1.5);
p('Taille & Bauch', 'waistPos', 'Taillenhöhe', 'hip/hip-waist', ['down', 'up'], 1);

p('Hüfte & Po', 'hipWidth', 'Hüftbreite', 'hip/hip-scale-horiz', undefined, 3);
p('Hüfte & Po', 'hipDepth', 'Hüfttiefe', 'hip/hip-scale-depth', undefined, 2);
p('Hüfte & Po', 'hipCirc', 'Hüftumfang', 'torso/measure-hips-circ', undefined, 3);
p('Hüfte & Po', 'buttSize', 'Po-Größe', 'buttocks/buttocks-volume', undefined, 3);
p('Hüfte & Po', 'buttTone', 'Po-Form (weich ↔ straff)', 'pelvis/pelvis-tone', undefined, 1.5);

p('Arme & Hände', 'upperArmLength', 'Oberarmlänge', 'arms/upperarm-scale-vert', undefined, 1.5);
p('Arme & Hände', 'lowerArmLength', 'Unterarmlänge', 'arms/lowerarm-scale-vert', undefined, 1.5);
p('Arme & Hände', 'upperArmFat', 'Oberarm Umfang', 'arms/upperarm-fat', undefined, 3);
p('Arme & Hände', 'lowerArmFat', 'Unterarm Umfang', 'arms/lowerarm-fat', undefined, 3);
p('Arme & Hände', 'armMuscle', 'Armmuskeln', ['arms/upperarm-muscle', 'arms/lowerarm-muscle', 'arms/upperarm-shoulder-muscle'], undefined, 2);
p('Arme & Hände', 'handSize', 'Handgröße', 'hands/hand-scale');
p('Arme & Hände', 'fingerLength', 'Fingerlänge', 'hands/hand-fingers-length');

p('Beine & Füße', 'upperLegLength', 'Oberschenkellänge', 'legs/upperlegs-height', undefined, 1.5);
p('Beine & Füße', 'lowerLegLength', 'Unterschenkellänge', 'legs/lowerlegs-height', undefined, 1.5);
p('Beine & Füße', 'thighFat', 'Oberschenkel Umfang', 'legs/upperleg-fat', undefined, 3);
p('Beine & Füße', 'calfFat', 'Waden Umfang', 'legs/lowerleg-fat', undefined, 3);
p('Beine & Füße', 'legMuscle', 'Beinmuskeln', ['legs/upperleg-muscle', 'legs/lowerleg-muscle'], undefined, 2);
p('Beine & Füße', 'footSize', 'Fußgröße', 'feet/foot-scale');

// Wohin Fett bevorzugt geht – wirkt nur proportional zum Körperfett (siehe body.ts)
for (const [id, label] of [['distBelly', 'Bauch'], ['distHips', 'Hüfte'], ['distButt', 'Po'], ['distLegs', 'Beine'], ['distArms', 'Arme'], ['distBreast', 'Brust'], ['distFace', 'Gesicht']])
  P.push({ id, label: `Fett → ${label}`, group: 'Fettverteilung', neg: [], pos: [], soft: 1.5, hint: 'Wie stark diese Zone bei Zu-/Abnahme mitgeht' });

for (const [id, over] of Object.entries({ belly: 'fat/belly', waist: 'fat/torso', hipCirc: 'fat/hips', hipWidth: 'fat/hips', buttSize: 'fat/butt', thighFat: 'fat/legs', upperArmFat: 'fat/arms', lowerArmFat: 'fat/arms' })) P.find((d) => d.id === id)!.over = over;

export const PARAMS: readonly ParamDef[] = P;
export const PARAM_BY_ID: ReadonlyMap<string, ParamDef> = new Map(P.map((d) => [d.id, d]));
export const FACE_GROUPS: ParamGroup[] = ['Kopfform', 'Augen', 'Brauen & Stirn', 'Nase', 'Mund & Lippen', 'Kiefer & Kinn', 'Wangen', 'Ohren'];
export const BODY_GROUPS: ParamGroup[] = ['Oberkörper', 'Brust', 'Taille & Bauch', 'Hüfte & Po', 'Arme & Hände', 'Beine & Füße', 'Fettverteilung'];
export type Shape = Record<string, number>;
