// Procedural Canvas textures, stylized outline helper & Three.js geometry/material factories.
import * as THREE from 'three';

const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const finT = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
const OUT = new THREE.MeshBasicMaterial({ color: 0x161c2b, side: THREE.BackSide });

export const stdM = (color, roughness = 0.7, ex = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...ex });
export const basM = (color, ex = {}) => new THREE.MeshBasicMaterial({ color, ...ex });
export const glowM = (color, opacity = 0.6, add = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, ...(add ? { blending: THREE.AdditiveBlending } : {}) });
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (rt, rb, h, s = 8, o = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, o);
export const cone = (r, h, s = 6, o = false) => new THREE.ConeGeometry(r, h, s, 1, o), sph = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export const tor = (r, t, rs = 8, ts = 24, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, a);
export const addToonOutline = (m, t = 1.05) => { const s = new THREE.Mesh(m.geometry, OUT); s.scale.setScalar(t); m.add(s); return m; };
export function meshAt(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = 0, sh = 1) {
  const k = new THREE.Mesh(g, m); k.position.set(x, y, z); if (rx || ry || rz) k.rotation.set(rx, ry, rz); if (sh && (Array.isArray(m) || (m?.isMeshStandardMaterial && !m.transparent))) { k.castShadow = true; k.receiveShadow = true; } if (o) addToonOutline(k, o); return k;
}
export const addM = (p, l) => { for (const r of l) p.add(meshAt(...r)); return p; };

export function createGlowTexture() {
  const [c, x] = mkC(64, 64), g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, '#fff'); g.addColorStop(0.38, '#ffffffd1'); g.addColorStop(0.72, '#ffffff38'); g.addColorStop(1, '#fff0');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
export function createTerrainDetailTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#ecebe6'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) { x.strokeStyle = y % 16 ? '#ffffff48' : '#7a726832'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 256; i += 16) { const wy = y + Math.sin(i * 0.049 + y * 0.07) * 3.2; i ? x.lineTo(i, wy) : x.moveTo(i, wy); } x.stroke(); }
  for (let i = 0; i < 2200; i++) { const v = i % 3 ? 176 : 255; x.fillStyle = `rgba(${v},${v},${v},.28)`; x.fillRect((i * 73) % 256, (i * 151) % 256, 2 + (i % 4), 2); }
  return finT(c, 52, 52);
}
export function createRoadDeckTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#5e6573'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let ix = 0; ix < 256; ix += 64) { const s = 86 + (((ix + y) * 13) & 15); x.fillStyle = `rgb(${s},${s + 4},${s + 12})`; x.fillRect(ix + 2, y + 2, 60, 28); }
  x.fillStyle = '#1a1e266b'; x.fillRect(42, 0, 38, 256); x.fillRect(176, 0, 38, 256); x.fillStyle = '#ffc957'; x.fillRect(6, 0, 10, 256); x.fillStyle = '#58eeff'; x.fillRect(240, 0, 10, 256);
  x.fillStyle = '#fff4d0d9'; for (let y = 12; y < 256; y += 64) x.fillRect(124, y, 8, 30); return finT(c, 1, 1);
}
export function createStoneMasonryTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#b8a084'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let l = -1; l < 5; l++) { const v = 192 + ((r * 19 + l * 29) & 31); x.fillStyle = `rgb(${v},${v - 14},${v - 30})`; x.fillRect(l * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); }
  return finT(c, 2, 2);
}
export function createSailLatticeTexture(sun) {
  const [c, x] = mkC(128, 256); x.fillStyle = sun ? '#fff0cf' : '#d6f7ff'; x.fillRect(0, 0, 128, 256);
  x.strokeStyle = sun ? '#7c4c26' : '#2e5d78'; x.lineWidth = 7; x.strokeRect(4, 4, 120, 248); x.lineWidth = 4;
  for (let y = 32; y < 256; y += 32) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); }
  x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 256); x.stroke(); x.fillStyle = sun ? '#e8662abf' : '#2ac4e8bf'; x.fillRect(8, 200, 112, 44);
  return new THREE.CanvasTexture(c);
}
export function createSignpostTexture(lbl, sub, acc = '#ffcf66') {
  const [c, x] = mkC(512, 192); x.fillStyle = '#140e0a'; x.fillRect(0, 0, 512, 192); x.strokeStyle = acc; x.lineWidth = 14; x.strokeRect(8, 8, 496, 176);
  x.fillStyle = '#fff'; x.font = '900 48px system-ui'; x.textAlign = 'center'; x.fillText(lbl, 256, 86, 456); x.fillStyle = acc; x.font = '900 46px system-ui'; x.fillText(sub, 256, 154, 456);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
export function createNameplateSprite(name, role, acc = '#ffd478') {
  const [c, x] = mkC(256, 72); x.fillStyle = '#0a111edb'; x.beginPath(); x.roundRect(8, 8, 240, 56, 14); x.fill(); x.strokeStyle = acc; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#fff'; x.font = '800 22px system-ui'; x.textAlign = 'center'; x.fillText(name, 128, 34); x.fillStyle = acc; x.font = '700 15px system-ui'; x.fillText(role.toUpperCase(), 128, 54);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); sp.scale.set(4.5, 1.28, 1); return sp;
}
