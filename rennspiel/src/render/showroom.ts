import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { damp } from '../core/math';
import type { CarId } from '../sim/specs';
import { CarModel } from './carModel';
import type { GameRenderer } from './renderer';
import { blobShadow } from './textures';

/** Drehteller für Hauptmenü und Autowahl. */
export class Showroom {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private car: CarModel | null = null; private key = ''; private yaw = 0.7; private drop = 0; private spin = 0; private shift = 0; private wantShift = 0;
  private blob: THREE.Mesh; private table = new THREE.Group(); drag = 0;
  constructor(private r: GameRenderer) {
    const pm = new THREE.PMREMGenerator(r.gl), room = new RoomEnvironment(); this.scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose(); this.scene.environmentIntensity = 0.62;
    this.scene.background = new THREE.Color(0x1b212c); this.scene.fog = new THREE.Fog(0x1b212c, 12, 26);
    const l = new THREE.DirectionalLight(0xfff0dc, 3); l.position.set(5, 8, 4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = 0.03; const c = l.shadow.camera; c.left = c.bottom = -4; c.right = c.top = 4; this.scene.add(l);
    const rim = new THREE.DirectionalLight(0x7fb4ff, 2.2); rim.position.set(-6, 3, -5); this.scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.42, metalness: 0.2 })); floor.receiveShadow = true; this.scene.add(floor);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.45, 0.12, 72), new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.25, metalness: 0.6 })); disc.position.y = 0.06; disc.receiveShadow = true; this.table.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.025, 8, 90).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd21c).multiplyScalar(1.7) })); ring.position.y = 0.11; this.table.add(ring);
    for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, i % 4 ? 0.12 : 0.3), new THREE.MeshBasicMaterial({ color: 0x8b95a5 })); const a = (i / 48) * Math.PI * 2; m.position.set(Math.sin(a) * 3.12, 0.124, Math.cos(a) * 3.12); m.rotation.y = a; this.table.add(m); }
    // Schräge Lichtbahnen an der Rückwand
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(i === 3 ? 0xffd21c : 0x55657f).multiplyScalar(i === 3 ? 1.1 : 0.7), fog: false })); m.position.set(-9 + i * 3, 3, -11); m.rotation.z = -0.32; this.scene.add(m); }
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobShadow(), color: 0, transparent: true, opacity: 0.7, depthWrite: false })); this.blob.position.y = 0.128; this.table.add(this.blob);
    this.scene.add(this.table);
  }
  show(id: CarId, paint: number, shift: number) {
    this.wantShift = shift; const q = this.r.quality, k = `${id}|${q.level}`;
    if (k !== this.key) { this.car?.dispose(); this.car = new CarModel(id, paint, { clearcoat: q.clearcoat, shadows: q.shadows > 0, lights: 1.4 }); this.table.add(this.car.group); this.key = k; this.drop = 0.5; this.spin = 2.2; }
    this.car!.paintMat.color.set(paint);
  }
  render(dt: number) {
    this.spin = damp(this.spin, 0, 2.5, dt); this.yaw += dt * (0.32 + this.spin) + this.drag; this.drag *= 0.85; this.drop = damp(this.drop, 0, 9, dt); this.shift = damp(this.shift, this.wantShift, 6, dt);
    this.table.rotation.y = this.yaw; if (this.car) { this.car.group.position.y = 0.12 + this.drop * 0.4; this.car.animate(0.3, dt * 0, 0, 0, -this.drop * 0.08); }
    const asp = innerWidth / innerHeight, c = this.cam; c.aspect = asp; c.position.set(0, 1.75, 11.4 * Math.max(1, 1.55 / asp)); c.lookAt(0, 0.62, 0); c.setViewOffset(100 * asp, 100, this.shift * 100 * asp, 0, 100 * asp, 100); c.updateProjectionMatrix();
    this.r.blur = 0; this.r.flash = 0; this.r.render(this.scene, c, { exposure: 0.95, bloom: 0.25, bloomThreshold: 1.05 });
  }
}
