// Procedural Canvas textures, stylized outline helper & concise Three.js geometry/material factories.
import * as THREE from 'three';

const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const finT = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
const OUT_M = new THREE.MeshBasicMaterial({ color: 0x161c2b, side: THREE.BackSide });

export const stdM = (color, roughness = 0.7, ex = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...ex });
export const basM = (color, ex = {}) => new THREE.MeshBasicMaterial({ color, ...ex });
export const glowM = (color, opacity = 0.6, add = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, ...(add ? { blending: THREE.AdditiveBlending } : {}) });
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, s = 8, o = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, o);
export const cone = (r, h, s = 6, o = false) => new THREE.ConeGeometry(r, h, s, 1, o);
export const sph = (r, ws = 10, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
export const tor = (r, t, rs = 8, ts = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);

export function addToonOutline(mesh, t = 1.055) { const s = new THREE.Mesh(mesh.geometry, OUT_M); s.scale.setScalar(t); mesh.add(s); return mesh; }
export function meshAt(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, out = 0, sh = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz); if (sh) m.castShadow = true; if (out) addToonOutline(m, out); return m;
}

export function createGlowTexture() {
  const [c, g2] = mkC(64, 64), g = g2.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, '#fff'); g.addColorStop(0.38, 'rgba(255,255,255,.82)'); g.addColorStop(0.72, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = g; g2.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createTerrainDetailTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) { const s = 232 + Math.round(Math.sin(y * 0.16) * 14); x.fillStyle = `rgb(${s},${s},${s})`; x.fillRect(0, y, 256, 3); }
  for (let i = 0; i < 1800; i++) { const v = i % 2 ? 198 : 255; x.fillStyle = `rgba(${v},${v},${v},.36)`; x.fillRect((i * 73) % 256, (i * 151) % 256, 2 + (i % 3), 2); }
  return finT(c, 64, 64);
}

export function createRoadDeckTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#5e6573'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let ix = 0; ix < 256; ix += 64) { const s = 86 + (((ix + y) * 13) & 15); x.fillStyle = `rgb(${s},${s + 4},${s + 12})`; x.fillRect(ix + 2, y + 2, 60, 28); }
  x.fillStyle = 'rgba(26,30,38,.42)'; x.fillRect(42, 0, 38, 256); x.fillRect(176, 0, 38, 256);
  x.fillStyle = '#ffc957'; x.fillRect(6, 0, 10, 256); x.fillStyle = '#58eeff'; x.fillRect(240, 0, 10, 256);
  x.fillStyle = 'rgba(255,244,208,.85)'; for (let y = 12; y < 256; y += 64) x.fillRect(124, y, 8, 30);
  return finT(c, 1, 1);
}

export function createStoneMasonryTexture() {
  const [c, x] = mkC(256, 256); x.fillStyle = '#b8a084'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let col = -1; col < 5; col++) { const v = 192 + ((r * 19 + col * 29) & 31); x.fillStyle = `rgb(${v},${v - 14},${v - 30})`; x.fillRect(col * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); }
  return finT(c, 2, 2);
}

export function createSailLatticeTexture(sun) {
  const [c, x] = mkC(128, 256); x.fillStyle = sun ? '#fff0cf' : '#d6f7ff'; x.fillRect(0, 0, 128, 256);
  x.strokeStyle = sun ? '#7c4c26' : '#2e5d78'; x.lineWidth = 7; x.strokeRect(4, 4, 120, 248); x.lineWidth = 4;
  for (let y = 32; y < 256; y += 32) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); }
  x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 256); x.stroke();
  x.fillStyle = sun ? 'rgba(232,102,42,.75)' : 'rgba(42,196,232,.75)'; x.fillRect(8, 200, 112, 44);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createSignpostTexture(lbl, sub, acc = '#ffcf66') {
  const [c, x] = mkC(256, 96); x.fillStyle = '#2b1e16'; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = acc; x.lineWidth = 6; x.strokeRect(5, 5, 246, 86);
  x.fillStyle = '#fff5dc'; x.font = '900 26px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(lbl, 128, 43);
  x.fillStyle = acc; x.font = '800 22px system-ui,sans-serif'; x.fillText(sub, 128, 75);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createNameplateSprite(name, role, acc = '#ffd478') {
  const [c, x] = mkC(256, 72); x.fillStyle = 'rgba(10,17,30,.86)'; x.beginPath(); x.roundRect(8, 8, 240, 56, 14); x.fill();
  x.strokeStyle = acc; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#fff'; x.font = '800 22px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(name, 128, 34);
  x.fillStyle = acc; x.font = '700 15px system-ui,sans-serif'; x.fillText(role.toUpperCase(), 128, 54);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(4.5, 1.28, 1); return sp;
}
