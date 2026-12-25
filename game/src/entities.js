// Outlined stylized Explorer with flowing scarf, Thermal Glider with tapered 3D gold/cyan ribbon trails,
// and the coral-and-pearl Strider Sail-Rover with solar energy sail and soft thruster wakes.
import * as THREE from 'three';
import { addToonOutline, createGlowTexture } from './textures.js';

const P = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = false, outline = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  if (shadow) m.castShadow = true;
  if (outline) addToonOutline(m, outline);
  return m;
};

// Tapered 3D ribbon trail for sleek, gossamer Thermal Glider wingtip slipstreams.
function createWingRibbon(scene, colorHex, maxPts = 28) {
  const pts = [];
  const pos = new Float32Array(maxPts * 2 * 3);
  const idx = [];
  for (let i = 0; i < maxPts - 1; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.62, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  return {
    clear() { pts.length = 0; mesh.visible = false; },
    push(x, y, z, rx, rz) {
      pts.unshift({ x, y, z, rx, rz });
      if (pts.length > maxPts) pts.pop();
      mesh.visible = pts.length > 2;
      if (!mesh.visible) return;
      for (let i = 0; i < maxPts; i++) {
        const p = pts[Math.min(i, pts.length - 1)];
        const taper = Math.max(0.02, (1 - i / maxPts) * 0.44);
        const o = i * 6;
        pos[o] = p.x - p.rx * taper; pos[o + 1] = p.y; pos[o + 2] = p.z - p.rz * taper;
        pos[o + 3] = p.x + p.rx * taper; pos[o + 4] = p.y; pos[o + 5] = p.z + p.rz * taper;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function buildEntities(scene) {
  const glowTex = createGlowTexture();
  const playerGroup = new THREE.Group(), bodyPivot = new THREE.Group();
  playerGroup.add(bodyPivot); scene.add(playerGroup);

  const coat = new THREE.MeshStandardMaterial({ color: 0x1e7485, roughness: 0.5 });
  const poncho = new THREE.MeshStandardMaterial({ color: 0x268999, roughness: 0.48 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc84d, emissive: 0x6b3a05, emissiveIntensity: 0.32, roughness: 0.32 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf05232, emissive: 0x661505, emissiveIntensity: 0.28, roughness: 0.48, side: THREE.DoubleSide });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xeba342, roughness: 0.5 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x8f5932, roughness: 0.7 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x2d3547, roughness: 0.62 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xf4cca8, roughness: 0.72 });
  const wingG = new THREE.MeshStandardMaterial({ color: 0xffc245, emissive: 0xc26508, emissiveIntensity: 0.68, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const wingC = new THREE.MeshStandardMaterial({ color: 0x52f4ff, emissive: 0x0e7ca3, emissiveIntensity: 0.72, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });

  bodyPivot.add(
    P(new THREE.CylinderGeometry(0.36, 0.58, 1.08, 10), coat, 0, 1.36, 0, 0, 0, 0, true, 1.055),
    P(new THREE.CylinderGeometry(0.42, 0.66, 0.42, 10), poncho, 0, 1.72, 0, 0, 0, 0, false, 1.04),
    P(new THREE.CylinderGeometry(0.46, 0.48, 0.16, 10), gold, 0, 1.18),
    P(new THREE.SphereGeometry(0.35, 12, 10), skin, 0, 2.18, 0, 0, 0, 0, true),
    P(new THREE.CylinderGeometry(0.84, 0.90, 0.11, 16), hatMat, 0, 2.40, 0, 0, 0, 0, true, 1.04),
    P(new THREE.CylinderGeometry(0.44, 0.46, 0.14, 12), scarfMat, 0, 2.50),
    P(new THREE.ConeGeometry(0.46, 0.58, 12), hatMat, 0, 2.76, 0, 0, 0, 0, false, 1.05),
    P(new THREE.ConeGeometry(0.08, 0.68, 5), wingC, 0.36, 2.78, -0.05, 0, 0, -0.55),
    P(new THREE.BoxGeometry(0.68, 0.78, 0.38), packMat, 0, 1.54, -0.44, 0, 0, 0, true, 1.04),
    P(new THREE.CylinderGeometry(0.14, 0.14, 0.74, 8), gold, 0, 1.98, -0.46, 0, 0, Math.PI / 2),
    P(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0x56f5ff }), 0.22, 1.62, -0.64)
  );

  const scarfSegs = [];
  let sParent = bodyPivot;
  for (let s = 0; s < 3; s++) {
    const seg = new THREE.Group();
    seg.position.set(s === 0 ? -0.18 : 0, s === 0 ? 1.88 : 0, s === 0 ? -0.26 : -0.62);
    seg.add(P(new THREE.BoxGeometry(0.28 - s * 0.04, 0.06, 0.66), scarfMat, 0, 0, -0.32));
    sParent.add(seg); scarfSegs.push(seg); sParent = seg;
  }

  const leftLeg = P(new THREE.CylinderGeometry(0.14, 0.16, 0.84, 8), boots, -0.21, 0.44, 0, 0, 0, 0, true);
  const rightLeg = P(new THREE.CylinderGeometry(0.14, 0.16, 0.84, 8), boots, 0.21, 0.44, 0, 0, 0, 0, true);
  const leftArm = P(new THREE.CylinderGeometry(0.11, 0.12, 0.72, 8), coat, -0.52, 1.46);
  const rightArm = P(new THREE.CylinderGeometry(0.11, 0.12, 0.72, 8), coat, 0.52, 1.46);
  bodyPivot.add(leftLeg, rightLeg, leftArm, rightArm);

  const gliderGroup = new THREE.Group();
  gliderGroup.position.set(0, 2.55, -0.1); gliderGroup.visible = false;
  gliderGroup.add(
    P(new THREE.BoxGeometry(6.6, 0.14, 0.24), boots),
    P(new THREE.BoxGeometry(3.25, 0.06, 1.68), wingG, -1.66, 0.04, -0.35, 0, 0.14, -0.08),
    P(new THREE.BoxGeometry(3.25, 0.06, 1.68), wingC, 1.66, 0.04, -0.35, 0, -0.14, 0.08),
    P(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6), gold, -0.52, -0.45, 0.05),
    P(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6), gold, 0.52, -0.45, 0.05)
  );
  bodyPivot.add(gliderGroup);

  const playerShadow = P(new THREE.RingGeometry(0.75, 1.02, 24), new THREE.MeshBasicMaterial({ color: 0xffe496, transparent: true, opacity: 0.48, side: THREE.DoubleSide }), 0, 0.08, 0, -Math.PI / 2);
  playerGroup.add(playerShadow);

  // Dual tapered 3D ribbons for glider wingtips (Sunward Gold left, Aurora Cyan right!)
  const leftWingRibbon = createWingRibbon(scene, 0xffd059, 28);
  const rightWingRibbon = createWingRibbon(scene, 0x5cf4ff, 28);

  // Outlined Strider Sail-Rover
  const roverGroup = new THREE.Group(), roverHull = new THREE.Group();
  roverGroup.add(roverHull); scene.add(roverGroup);

  const coral = new THREE.MeshStandardMaterial({ color: 0xeb5e2c, emissive: 0x611905, emissiveIntensity: 0.26, roughness: 0.34, metalness: 0.22 });
  const pearl = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.32, metalness: 0.28 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x35455e, roughness: 0.42, metalness: 0.62 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x62f4ff, emissive: 0x1586b0, emissiveIntensity: 0.72, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.86 });

  roverHull.add(
    P(new THREE.BoxGeometry(2.55, 0.84, 4.95), coral, 0, 0.66, 0, 0, 0, 0, true, 1.03),
    P(new THREE.BoxGeometry(2.15, 0.54, 1.75), pearl, 0, 1.08, 1.48, 0.14, 0, 0, false, 1.03),
    P(new THREE.BoxGeometry(2.75, 0.36, 0.55), gold, 0, 0.52, 2.55),
    P(new THREE.BoxGeometry(2.05, 0.82, 0.22), glass, 0, 1.56, 0.72, -0.35),
    P(new THREE.BoxGeometry(1.65, 0.62, 1.35), slate, 0, 1.12, -0.35),
    P(new THREE.CylinderGeometry(0.64, 0.64, 0.42, 14), slate, 0, 0.92, -2.62, Math.PI / 2, 0, 0, false, 1.05),
    P(new THREE.CylinderGeometry(0.32, 0.32, 0.48, 12), gold, 0, 0.92, -2.62, Math.PI / 2)
  );

  const hoverRingMat = new THREE.MeshBasicMaterial({ color: 0x52f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.86 });
  const hoverRings = [];
  for (const [rx, rz] of [[-1.58, 1.55], [1.58, 1.55], [-1.58, -1.45], [1.58, -1.45]]) {
    const r = P(new THREE.RingGeometry(0.46, 0.76, 20), hoverRingMat, rx, 0.04, rz, -Math.PI / 2);
    roverHull.add(P(new THREE.CylinderGeometry(0.58, 0.66, 0.56, 14), slate, rx, 0.42, rz, 0, 0, 0, true, 1.05), P(new THREE.CylinderGeometry(0.34, 0.34, 0.6, 12), gold, rx, 0.42, rz), r);
    hoverRings.push(r);
  }

  const sailPivot = new THREE.Group(); sailPivot.position.set(0, 1.15, -1.25); roverHull.add(sailPivot);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0.55); sailShape.lineTo(0, 3.65); sailShape.lineTo(-2.25, 0.62); sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape); sailGeo.rotateY(Math.PI / 2);
  sailPivot.add(
    P(new THREE.CylinderGeometry(0.08, 0.11, 3.7, 8), pearl, 0, 1.85),
    P(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), gold, 0, 0.55, -1.0, Math.PI / 2),
    new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: 0xff6e30, emissive: 0x701e05, emissiveIntensity: 0.36, side: THREE.DoubleSide, roughness: 0.45 })),
    P(new THREE.TorusGeometry(0.44, 0.065, 8, 18), gold, 0.03, 1.6, -0.82, 0, Math.PI / 2)
  );

  const plumeMat = new THREE.MeshBasicMaterial({ color: 0x52f3ff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false });
  const plumeCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd262, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
  const thrusters = [];
  for (const sx of [-0.72, 0.72]) {
    const outer = P(new THREE.ConeGeometry(0.34, 2.6, 10), plumeMat, sx, 0.56, -3.9, -Math.PI / 2);
    const inner = P(new THREE.ConeGeometry(0.16, 1.7, 8), plumeCoreMat, sx, 0.56, -3.45, -Math.PI / 2);
    roverHull.add(P(new THREE.CylinderGeometry(0.28, 0.36, 0.44, 10), slate, sx, 0.56, -2.55, Math.PI / 2), outer, inner, P(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff4c4 }), sx, 0.82, 2.52));
    thrusters.push({ outer, inner });
  }

  const roverGroundHalo = P(new THREE.RingGeometry(2.1, 2.65, 32), new THREE.MeshBasicMaterial({ color: 0x52f2ff, transparent: true, opacity: 0.52, side: THREE.DoubleSide }), 0, 0.14, 0, -Math.PI / 2);
  roverGroup.add(roverGroundHalo);

  // Hover-Rover slipstream wake particles
  const trailCount = 56, trailPos = new Float32Array(trailCount * 3), trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.PointsMaterial({ color: 0x62f4ff, size: 1.5, map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  scene.add(new THREE.Points(trailGeo, trailMat));
  let trailHead = 0;

  return {
    playerGroup, roverGroup,
    clearTrail() { trailPos.fill(0); trailGeo.attributes.position.needsUpdate = true; trailMat.opacity = 0; leftWingRibbon.clear(); rightWingRibbon.clear(); },
    update(state, dt, elapsed, terrain) {
      const { player, rover, mode, thermal } = state;
      const showExp = mode === 'foot' || mode === 'glider';
      playerGroup.visible = showExp; gliderGroup.visible = mode === 'glider';
      if (showExp) {
        playerGroup.position.set(player.x, player.y, player.z); playerGroup.rotation.y = player.yaw;
        const gy = terrain.surfaceHeight(player.x, player.z);
        playerShadow.position.y = -(player.y - gy) + 0.08;
        playerShadow.material.opacity = Math.max(0.12, 0.48 - (player.y - gy) * 0.012);
        if (mode === 'glider') {
          bodyPivot.rotation.set(0.34, 0, -player.gliderBank * 0.38);
          leftArm.rotation.x = rightArm.rotation.x = -2.6; leftLeg.rotation.x = 0.35; rightLeg.rotation.x = 0.22;
          const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
          leftWingRibbon.push(player.x - rx * 3.15, player.y + 2.55, player.z - rz * 3.15, rx, rz);
          rightWingRibbon.push(player.x + rx * 3.15, player.y + 2.55, player.z + rz * 3.15, rx, rz);
        } else {
          leftWingRibbon.clear(); rightWingRibbon.clear();
          bodyPivot.rotation.set(0, 0, 0);
          const sr = Math.min(1, Math.hypot(player.vx, player.vz) / 14), st = Math.sin(elapsed * (9 + sr * 5)) * sr;
          leftLeg.rotation.x = st * 0.68; rightLeg.rotation.x = -st * 0.68;
          leftArm.rotation.x = -st * 0.55; rightArm.rotation.x = st * 0.55; bodyPivot.position.y = Math.abs(st) * 0.12;
        }
        const amp = mode === 'glider' ? 0.32 : 0.16 + Math.min(0.25, player.speed * 0.015);
        for (let s = 0; s < scarfSegs.length; s++) {
          scarfSegs[s].rotation.y = Math.sin(elapsed * 6.2 - s * 0.9) * amp + (s === 0 ? -0.35 : 0);
          scarfSegs[s].rotation.x = 0.08 + Math.cos(elapsed * 5 - s * 0.8) * 0.08;
        }
      } else { leftWingRibbon.clear(); rightWingRibbon.clear(); }

      const rGy = terrain.surfaceHeight(rover.x, rover.z);
      roverGroup.position.set(rover.x, rGy, rover.z); roverGroup.rotation.y = rover.yaw;
      roverHull.position.y = Math.max(0.55, rover.y - rGy) + Math.sin(elapsed * 3.6) * 0.14;
      roverHull.rotation.set(rover.pitchTilt, 0, -rover.steerBank * 0.22);
      sailPivot.rotation.y = Math.sin(elapsed * 2.8) * 0.12 - rover.steerBank * 0.25 + (mode === 'foot' ? 0.55 : 0.12);

      const spd = Math.abs(rover.speed), fScale = (0.32 + Math.min(1.65, spd / 34)) * (rover.boosting || thermal.overdriveTimer > 0 ? 1.85 : 1);
      const col = thermal.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff;
      plumeMat.color.setHex(col); hoverRingMat.color.setHex(col); roverGroundHalo.material.color.setHex(col);
      for (const p of thrusters) { p.outer.scale.set(1, fScale, 1); p.outer.position.z = -2.55 - fScale * 1.1; p.inner.scale.set(1, fScale * 0.85, 1); p.inner.position.z = -2.55 - fScale * 0.7; }
      for (const r of hoverRings) { const s = 0.92 + Math.sin(elapsed * 8) * 0.1; r.scale.set(s, s, 1); }

      if (mode === 'rover' && spd > 12) {
        const rx = Math.cos(rover.yaw), rz = -Math.sin(rover.yaw), bx = rover.x - Math.sin(rover.yaw) * 3.4, bz = rover.z - Math.cos(rover.yaw) * 3.4;
        for (const side of [-0.72, 0.72]) {
          trailPos[trailHead * 3] = bx + rx * side; trailPos[trailHead * 3 + 1] = rover.y + 0.62; trailPos[trailHead * 3 + 2] = bz + rz * side;
          trailHead = (trailHead + 1) % trailCount;
        }
        trailGeo.attributes.position.needsUpdate = true; trailMat.opacity = Math.min(0.65, spd / 54);
        trailMat.color.setHex(thermal.overdriveTimer > 0 ? 0xffcf60 : 0x5cf2ff);
      } else trailMat.opacity = Math.max(0, trailMat.opacity - dt * 1.8);
    },
  };
}
