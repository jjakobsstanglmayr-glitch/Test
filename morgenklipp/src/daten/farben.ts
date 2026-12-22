/** Farbwelt: Kalkputz, Schieferblau, Grünspan, Bernsteinglas, Treibholz. */
export const FARBE = {
  kalk: 0xe9dfc8, kalkDunkel: 0xcfc2a6, sandstein: 0xb9a27c, stein: 0x8d8f8c, steinDunkel: 0x63696c,
  schiefer: 0x3f5666, schieferHell: 0x55707f, gruenspan: 0x4f9a8a, gruenspanDunkel: 0x2f6a63,
  messing: 0xd0a04a, bernstein: 0xffc978, glut: 0xff8a3c,
  holz: 0x8a5f3c, holzDunkel: 0x5b3d29, holzHell: 0xb98b5b, treibholz: 0xa5937c,
  putzInnen: 0xe3d3b4, taefer: 0x3c5f63, fliese: 0xb8a88c, flieseDunkel: 0x6f7f80,
  stoffRot: 0xb4493a, stoffBlau: 0x2f5f86, stoffGruen: 0x5d7a3c, creme: 0xf4ead2, nacht: 0x22303c,
  gras: 0x7fa04c, grasDunkel: 0x5b8142, grasHell: 0xa3b45a, sand: 0xe0cb9a, fels: 0x8b8378, felsDunkel: 0x676561, erde: 0xa88a60,
  brot: 0xc78a45, apfel: 0xc0392f, kaese: 0xe8bd4f, blatt: 0x6f9a45,
} as const;

export const WOHNGEMEINSCHAFTEN = {
  gezeiten: { name: 'Gezeiten', farbe: 0x2f6f8f, akzent: 0xdff0ea },
  glut: { name: 'Glut', farbe: 0xb8472f, akzent: 0xffc46b },
  wurzel: { name: 'Wurzel', farbe: 0x4f7038, akzent: 0xe9d9a0 },
} as const;
export type Wohngemeinschaft = keyof typeof WOHNGEMEINSCHAFTEN;
