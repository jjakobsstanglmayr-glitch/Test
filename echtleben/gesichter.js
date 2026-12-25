// ---------- Fertige Gesichter als Ausgangspunkt. Alles lässt sich danach im Editor ändern ----------
// [Name, Geschlecht, Haut, Augen, Haar, Frisur, Form, Nase, Mund, Brauen, Lid, Regler, weitere Felder]
const GESICHTER = [
['Mila', 'w', '#f6dcc6', '#5a3a22', '#2a201b', 'schulterwelle', 'rund', 'klein', 'laecheln', 'normal', 'gross', { wangen: .6, augen: .5, kinn: -.2, lippen: .1 }, { extra: 'wangen' }],
['Clara', 'w', '#fbe6d6', '#3f7fc0', '#d8b566', 'lang', 'oval', 'gerade', 'laecheln', 'fein', 'mandel', { lippen: .2 }, {}],
['Amara', 'w', '#7d4f34', '#2c1d14', '#1b1614', 'afrogross', 'herz', 'breit', 'voll', 'bogen', 'mandel', { lippen: .5, wangen: .2 }, {}],
['Yuna', 'w', '#f3c9ae', '#2c1d14', '#1b1614', 'bobpony', 'zart', 'klein', 'klein', 'gerade', 'schmal', { kinn: -.3 }, {}],
['Fiona', 'w', '#f6dcc6', '#4f9a5a', '#c8481e', 'lockenlang', 'herz', 'stups', 'grinsen', 'normal', 'rund', { augen: .2 }, { extra: 'sprossen' }],
['Leila', 'w', '#d49a6c', '#5a3a22', '#3a281c', 'xwellen', 'oval', 'gerade', 'voll', 'dick', 'katze', { lippen: .35 }, {}],
['Ingrid', 'w', '#efc9a6', '#7d8a94', '#ece3c4', 'krone', 'eckig', 'spitz', 'ernst', 'gerade', 'schmal', { kinn: .2, wangen: -.3 }, {}],
['Rosa', 'w', '#c68b5e', '#6f7a3a', '#6b4528', 'zopf', 'rund', 'knubbel', 'grinsen', 'bogen', 'haenge', { wangen: .4 }, { extra: 'mal' }],
['Ben', 'm', '#efc9a6', '#5a3a22', '#6b4528', 'seite', 'oval', 'gerade', 'laecheln', 'normal', 'mandel', {}, {}],
['Erik', 'm', '#fbe6d6', '#3f7fc0', '#d8b566', 'wirbelsp', 'eckig', 'gerade', 'laecheln', 'gerade', 'schmal', { kinn: .3 }, { bart: 'stoppel' }],
['Malik', 'm', '#5e3a26', '#2c1d14', '#1b1614', 'lockenkurz', 'eckig', 'breit', 'voll', 'dick', 'mandel', { lippen: .4, kinn: .2 }, {}],
['Kenji', 'm', '#f3c9ae', '#2c1d14', '#1b1614', 'vorhang', 'schmal', 'klein', 'ernst', 'gerade', 'schmal', { wangen: -.2 }, {}],
['Rory', 'm', '#f6dcc6', '#4f9a5a', '#c8481e', 'wirbel', 'rund', 'stups', 'grinsen', 'buschig', 'rund', { wangen: .4 }, { extra: 'sprossen' }],
['Samir', 'm', '#c68b5e', '#5a3a22', '#1b1614', 'zurueck', 'diamant', 'haken', 'schief', 'dick', 'katze', { kinn: .1 }, { bart: 'voll' }],
['Theo', 'm', '#e6b48c', '#7d8a94', '#3a281c', 'tolle', 'lang', 'lang', 'schief', 'hoch', 'haenge', {}, { bart: 'schnurr' }],
['Paul', 'm', '#efc9a6', '#8fb8d8', '#a8703a', 'kurz', 'birne', 'knubbel', 'laecheln', 'normal', 'gross', { wangen: .6, augen: .2 }, { extra: 'wangen' }]];
const gesichterFuer = g => GESICHTER.filter(x => g === 'n' || x[1] === g);
/** Nur Kopf und Haare übernehmen; Körper und Kleidung bleiben */
function gesichtAuf(k, x) { const [, , haut, augen, haar, frisur, form, nase, mund, brauen, lid, r, mehr] = x, weg = ['wangen', 'kinn', 'nase', 'lippen', 'mund', 'augen', 'abstand', 'ohren', 'kopfg', 'braued', 'braueh', 'hlang', 'hvol'], R = { ...k.r }; for (const f of weg) delete R[f]; for (const f of ['brf', 'haarw', 'haar2', 'wimpern', 'typ', 'gefaerbt']) if (f !== 'typ') delete k[f]; Object.assign(k, { haut, augen, haar, frisur, form, nase, mund, brauen, lid, bart: '', extra: '', schminke: '', brille: false, gsicht: x[0], ...mehr, r: { ...R, ...r } }); return k }
const gesichtReihe = (k, g, gr = 74) => gesichterFuer(g).map(x => `<button data-ge="${x[0]}" aria-pressed=${k.gsicht === x[0]} aria-label="Gesicht ${x[0]}">${kopf(gesichtAuf(JSON.parse(JSON.stringify({ ...k, an: {}, zst: undefined })), x), null, gr)}<span>${x[0]}</span></button>`).join('');
