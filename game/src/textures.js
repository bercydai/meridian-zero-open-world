// Procedural Canvas textures & stylized outline helper: terrain grain, rutted bridge deck, masonry, lattice windmill sails & signposts.
import * as THREE from 'three';

function finishTex(canvas, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x161c2b, side: THREE.BackSide });

// Adds a crisp stylized hand-inked BackSide silhouette outline to any hero mesh.
export function addToonOutline(mesh, thickness = 1.055) {
  const shell = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  shell.scale.setScalar(thickness);
  mesh.add(shell);
  return mesh;
}

export function createGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d'), g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.38, 'rgba(255,255,255,0.82)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createTerrainDetailTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2f2f2'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    const s = 232 + Math.round(Math.sin(y * 0.16) * 14);
    ctx.fillStyle = `rgb(${s},${s},${s})`; ctx.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 2000; i++) {
    const v = i % 2 === 0 ? 255 : 198;
    ctx.fillStyle = `rgba(${v},${v},${v},0.36)`;
    ctx.fillRect((i * 73) % 256, (i * 151) % 256, 2 + (i % 3), 2);
  }
  return finishTex(c, 64, 64);
}

// High-detail paved bridge deck with wheel tracks, curb strips, flagstone seams & luminous centerline.
export function createRoadDeckTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e6573'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const sh = 86 + (((x + y) * 13) & 15);
      ctx.fillStyle = `rgb(${sh},${sh + 4},${sh + 12})`;
      ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  ctx.fillStyle = 'rgba(26,30,38,0.42)';
  ctx.fillRect(42, 0, 38, 256); ctx.fillRect(176, 0, 38, 256);
  ctx.fillStyle = '#ffc957'; ctx.fillRect(6, 0, 10, 256);
  ctx.fillStyle = '#58eeff'; ctx.fillRect(240, 0, 10, 256);
  ctx.fillStyle = 'rgba(255,244,208,0.85)';
  for (let y = 12; y < 256; y += 64) ctx.fillRect(124, y, 8, 30);
  return finishTex(c, 1, 1);
}

export function createStoneMasonryTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b8a084'; ctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let col = -1; col < 5; col++) {
    const v = 192 + ((r * 19 + col * 29) & 31);
    ctx.fillStyle = `rgb(${v},${v - 14},${v - 30})`;
    ctx.fillRect(col * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
  }
  return finishTex(c, 2, 2);
}

// Woven timber-framed windmill sail canvas texture.
export function createSailLatticeTexture(isSun) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isSun ? '#fff0cf' : '#d6f7ff'; ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = isSun ? '#7c4c26' : '#2e5d78'; ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 120, 248);
  ctx.lineWidth = 4;
  for (let y = 32; y < 256; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 256); ctx.stroke();
  ctx.fillStyle = isSun ? 'rgba(232,102,42,0.75)' : 'rgba(42,196,232,0.75)';
  ctx.fillRect(8, 200, 112, 44);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createSignpostTexture(label, subline, accent = '#ffcf66') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2b1e16'; ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = '#fff5dc'; ctx.font = '900 28px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, 128, 44);
  ctx.fillStyle = accent; ctx.font = '800 23px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subline, 128, 76);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function createNameplateSprite(name, role, accent = '#ffd478') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10, 17, 30, 0.86)'; ctx.beginPath(); ctx.roundRect(8, 8, 240, 56, 14); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 22px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(name, 128, 34);
  ctx.fillStyle = accent; ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(role.toUpperCase(), 128, 54);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(4.5, 1.28, 1);
  return sp;
}
