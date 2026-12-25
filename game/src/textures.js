// Procedural Canvas textures & stylized outline helper: terrain grain, bridge deck, masonry, windmill sails & signposts.
import * as THREE from 'three';

const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function finishTex(c, rx = 1, ry = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; }
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x161c2b, side: THREE.BackSide });

export function addToonOutline(mesh, thickness = 1.055) { const s = new THREE.Mesh(mesh.geometry, OUTLINE_MAT); s.scale.setScalar(thickness); mesh.add(s); return mesh; }

export function createGlowTexture() {
  const [c, ctx] = mkC(64, 64), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, '#fff'); g.addColorStop(0.38, 'rgba(255,255,255,.82)'); g.addColorStop(0.72, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createTerrainDetailTexture() {
  const [c, ctx] = mkC(256, 256); ctx.fillStyle = '#f2f2f2'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) { const s = 232 + Math.round(Math.sin(y * 0.16) * 14); ctx.fillStyle = `rgb(${s},${s},${s})`; ctx.fillRect(0, y, 256, 3); }
  for (let i = 0; i < 1800; i++) { const v = i % 2 ? 198 : 255; ctx.fillStyle = `rgba(${v},${v},${v},.36)`; ctx.fillRect((i * 73) % 256, (i * 151) % 256, 2 + (i % 3), 2); }
  return finishTex(c, 64, 64);
}

export function createRoadDeckTexture() {
  const [c, ctx] = mkC(256, 256); ctx.fillStyle = '#5e6573'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) { const sh = 86 + (((x + y) * 13) & 15); ctx.fillStyle = `rgb(${sh},${sh + 4},${sh + 12})`; ctx.fillRect(x + 2, y + 2, 60, 28); }
  ctx.fillStyle = 'rgba(26,30,38,.42)'; ctx.fillRect(42, 0, 38, 256); ctx.fillRect(176, 0, 38, 256);
  ctx.fillStyle = '#ffc957'; ctx.fillRect(6, 0, 10, 256); ctx.fillStyle = '#58eeff'; ctx.fillRect(240, 0, 10, 256);
  ctx.fillStyle = 'rgba(255,244,208,.85)'; for (let y = 12; y < 256; y += 64) ctx.fillRect(124, y, 8, 30);
  return finishTex(c, 1, 1);
}

export function createStoneMasonryTexture() {
  const [c, ctx] = mkC(256, 256); ctx.fillStyle = '#b8a084'; ctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let col = -1; col < 5; col++) { const v = 192 + ((r * 19 + col * 29) & 31); ctx.fillStyle = `rgb(${v},${v - 14},${v - 30})`; ctx.fillRect(col * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); }
  return finishTex(c, 2, 2);
}

export function createSailLatticeTexture(isSun) {
  const [c, ctx] = mkC(128, 256); ctx.fillStyle = isSun ? '#fff0cf' : '#d6f7ff'; ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = isSun ? '#7c4c26' : '#2e5d78'; ctx.lineWidth = 7; ctx.strokeRect(4, 4, 120, 248); ctx.lineWidth = 4;
  for (let y = 32; y < 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 256); ctx.stroke();
  ctx.fillStyle = isSun ? 'rgba(232,102,42,.75)' : 'rgba(42,196,232,.75)'; ctx.fillRect(8, 200, 112, 44);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createSignpostTexture(label, sub, accent = '#ffcf66') {
  const [c, ctx] = mkC(256, 96); ctx.fillStyle = '#2b1e16'; ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#fff5dc'; ctx.font = '900 28px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, 128, 44);
  ctx.fillStyle = accent; ctx.font = '800 23px system-ui,sans-serif'; ctx.fillText(sub, 128, 76);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createNameplateSprite(name, role, accent = '#ffd478') {
  const [c, ctx] = mkC(256, 72); ctx.fillStyle = 'rgba(10,17,30,.86)'; ctx.beginPath(); ctx.roundRect(8, 8, 240, 56, 14); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, 128, 34);
  ctx.fillStyle = accent; ctx.font = '700 15px system-ui,sans-serif'; ctx.fillText(role.toUpperCase(), 128, 54);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(4.5, 1.28, 1); return sp;
}
