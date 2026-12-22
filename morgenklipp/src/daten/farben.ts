/** Farbwelt: Burgstein, violetter Schiefer, Messing, Bernsteinlicht und leuchtende Kristalle. */
export const FARBE = {
  kalk: 0xaaa2a0, kalkDunkel: 0x8b8488, sandstein: 0xc9b58e, stein: 0x7f7c88, steinDunkel: 0x565363,
  schiefer: 0x3b3766, schieferHell: 0x544f8a, gruenspan: 0x4f9a8a, gruenspanDunkel: 0x2c5f6b,
  messing: 0xd0a04a, bernstein: 0xffc978, glut: 0xff8a3c,
  holz: 0x8a5f3c, holzDunkel: 0x5b3d29, holzHell: 0xb98b5b, treibholz: 0xa5937c,
  putzInnen: 0xd2c3ae, taefer: 0x43315a, fliese: 0xb3a596, flieseDunkel: 0x5f5a80,
  stoffRot: 0x9c2f45, stoffBlau: 0x3b3d8f, stoffGruen: 0x4f7a45, creme: 0xf4ead2, nacht: 0x22303c,
  gras: 0x5f8f55, grasDunkel: 0x44725a, grasHell: 0x86a65c, sand: 0xe0cb9a, fels: 0x8b8378, felsDunkel: 0x676561, erde: 0xa88a60,
  brot: 0xc78a45, apfel: 0xc0392f, kaese: 0xe8bd4f, blatt: 0x6f9a45,
} as const;

/** Leuchtende Magie */
export const KLANGLICHT = [0xffcf7a, 0x8ff0dc, 0xc79bff, 0xff9ecb] as const;

export const WOHNGEMEINSCHAFTEN = {
  gezeiten: { name: 'Gezeiten', farbe: 0x2f6f8f, akzent: 0xdff0ea },
  glut: { name: 'Glut', farbe: 0xb8472f, akzent: 0xffc46b },
  wurzel: { name: 'Wurzel', farbe: 0x4f7038, akzent: 0xe9d9a0 },
} as const;
export type Wohngemeinschaft = keyof typeof WOHNGEMEINSCHAFTEN;
