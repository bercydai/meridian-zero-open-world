// Outlined stylized Explorer with Meridian Astrolabe Staff, Thermal Glider with silky wingtip streams, and Strider Sail-Rover.
import * as THREE from 'three';
import { basM, box, cone, createGlowTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, RingGeometry: Ring, CircleGeometry: Circ, BufferGeometry: Buf, BufferAttribute: BA, Points, PointsMaterial, Shape, ShapeGeometry, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, hypot, max, min, abs, PI } = Math;

function createWingRibbon(scene, colorHex, maxPts = 22) {
  const pts = [], pos = new Float32Array(maxPts * 6), idx = [];
  for (let i = 0; i < maxPts - 1; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new Buf(); geo.setAttribute('position', new BA(pos, 3)); geo.setIndex(idx);
  const mesh = new Mesh(geo, glowM(colorHex, 0.46)); mesh.frustumCulled = false; scene.add(mesh);
  return {
    clear() { pts.length = 0; mesh.visible = false; },
    push(x, y, z, rx, rz) {
      if (pts.length && hypot(x - pts[0].x, z - pts[0].z) > 10) pts.length = 0;
      pts.unshift({ x, y, z, rx, rz }); if (pts.length > maxPts) pts.pop();
      mesh.visible = pts.length > 2; if (!mesh.visible) return;
      for (let i = 0; i < maxPts; i++) {
        const p = pts[min(i, pts.length - 1)], t = max(0.015, (1 - i / maxPts) * 0.13), o = i * 6;
        pos[o] = p.x - p.rx * t; pos[o + 1] = p.y; pos[o + 2] = p.z - p.rz * t;
        pos[o + 3] = p.x + p.rx * t; pos[o + 4] = p.y; pos[o + 5] = p.z + p.rz * t;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export function buildEntities(scene) {
  const glowTex = createGlowTexture(), playerGroup = new Group(), bodyPivot = new Group();
  playerGroup.add(bodyPivot); scene.add(playerGroup);

  const coat = stdM(0x1e7485, 0.5), poncho = stdM(0x268999, 0.48), gold = stdM(0xffc84d, 0.32, { emissive: 0x6b3a05, emissiveIntensity: 0.32 });
  const scarfMat = stdM(0xe84d2e, 0.5, { emissive: 0x5c1406, emissiveIntensity: 0.24, side: DoubleSide });
  const hatMat = stdM(0xe6a145, 0.52), packMat = stdM(0x8f5932, 0.7), boots = stdM(0x2d3547, 0.62), skin = stdM(0xf4cca8, 0.72);
  const wingG = stdM(0xffc245, 0.5, { emissive: 0xc26508, emissiveIntensity: 0.65, side: DoubleSide, transparent: true, opacity: 0.9 });
  const wingC = stdM(0x52f4ff, 0.5, { emissive: 0x0e7ca3, emissiveIntensity: 0.68, side: DoubleSide, transparent: true, opacity: 0.9 });
  const contactSh = glowM(0x131d2e, 0.3);

  bodyPivot.add(
    at(cyl(0.36, 0.58, 1.08, 10), coat, 0, 1.36, 0, 0, 0, 0, 1.055, true), at(cyl(0.42, 0.66, 0.42, 10), poncho, 0, 1.72, 0, 0, 0, 0, 1.04),
    at(cyl(0.46, 0.48, 0.16, 10), gold, 0, 1.18), at(sph(0.35, 12, 10), skin, 0, 2.18, 0, 0, 0, 0, 0, true),
    at(cyl(0.84, 0.9, 0.11, 16), hatMat, 0, 2.4, 0, 0, 0, 0, 1.04, true), at(cyl(0.44, 0.46, 0.14, 12), scarfMat, 0, 2.5),
    at(cone(0.46, 0.58, 12), hatMat, 0, 2.76, 0, 0, 0, 0, 1.05), at(cone(0.08, 0.68, 5), wingC, 0.36, 2.78, -0.05, 0, 0, -0.55),
    at(box(0.68, 0.78, 0.38), packMat, 0, 1.54, -0.44, 0, 0, 0, 1.04, true), at(cyl(0.14, 0.14, 0.74, 8), gold, 0, 1.98, -0.46, 0, 0, PI / 2),
    at(cyl(0.045, 0.055, 2.6, 6), packMat, 0.58, 1.52, -0.15, 0.14, 0, -0.12), at(tor(0.24, 0.045, 6, 16), gold, 0.72, 2.86, 0.04, 0, 0.4)
  );

  const scarfSegs = []; let sParent = bodyPivot;
  for (let s = 0; s < 3; s++) {
    const seg = new Group(); seg.position.set(s ? 0 : -0.18, s ? 0 : 1.88, s ? -0.62 : -0.26);
    seg.add(at(box(0.28 - s * 0.04, 0.06, 0.66), scarfMat, 0, 0, -0.32)); sParent.add(seg); scarfSegs.push(seg); sParent = seg;
  }

  const leftLeg = at(cyl(0.14, 0.16, 0.84, 8), boots, -0.21, 0.44, 0, 0, 0, 0, 0, true), rightLeg = at(cyl(0.14, 0.16, 0.84, 8), boots, 0.21, 0.44, 0, 0, 0, 0, 0, true);
  const leftArm = at(cyl(0.11, 0.12, 0.72, 8), coat, -0.52, 1.46), rightArm = at(cyl(0.11, 0.12, 0.72, 8), coat, 0.52, 1.46);
  const gliderGroup = new Group(); gliderGroup.position.set(0, 2.55, -0.1); gliderGroup.visible = false;
  gliderGroup.add(at(box(6.6, 0.14, 0.24), boots), at(box(3.25, 0.06, 1.68), wingG, -1.66, 0.04, -0.35, 0, 0.14, -0.08), at(box(3.25, 0.06, 1.68), wingC, 1.66, 0.04, -0.35, 0, -0.14, 0.08), at(cyl(0.05, 0.05, 0.85, 6), gold, -0.52, -0.45, 0.05), at(cyl(0.05, 0.05, 0.85, 6), gold, 0.52, -0.45, 0.05));
  bodyPivot.add(leftLeg, rightLeg, leftArm, rightArm, gliderGroup);

  const playerShadow = at(new Circ(1.1, 20), contactSh, 0, 0.06, 0, -PI / 2); playerGroup.add(playerShadow);
  const leftWingRibbon = createWingRibbon(scene, 0xffb833, 22), rightWingRibbon = createWingRibbon(scene, 0x2ce0ff, 22);

  const roverGroup = new Group(), roverHull = new Group(); roverGroup.add(roverHull); scene.add(roverGroup);
  const coral = stdM(0xe65b2c, 0.36, { emissive: 0x5a1806, emissiveIntensity: 0.24, metalness: 0.2 }), pearl = stdM(0xf6f3ec, 0.34, { metalness: 0.24 });
  const slate = stdM(0x35455e, 0.44, { metalness: 0.58 }), glass = stdM(0x62f4ff, 0.12, { emissive: 0x1586b0, emissiveIntensity: 0.68, metalness: 0.76, transparent: true, opacity: 0.86 });

  roverHull.add(
    at(box(2.55, 0.84, 4.95), coral, 0, 0.66, 0, 0, 0, 0, 1.03, true), at(box(2.15, 0.54, 1.75), pearl, 0, 1.08, 1.48, 0.14, 0, 0, 1.03),
    at(box(2.75, 0.36, 0.55), gold, 0, 0.52, 2.55), at(box(2.05, 0.82, 0.22), glass, 0, 1.56, 0.72, -0.35),
    at(box(1.65, 0.62, 1.35), slate, 0, 1.12, -0.35), at(cyl(0.64, 0.64, 0.42, 14), slate, 0, 0.92, -2.62, PI / 2, 0, 0, 1.05),
    at(cyl(0.32, 0.32, 0.48, 12), gold, 0, 0.92, -2.62, PI / 2)
  );

  const hoverRingMat = glowM(0x52f2ff, 0.82);
  const hoverRings = [[-1.58, 1.55], [1.58, 1.55], [-1.58, -1.45], [1.58, -1.45]].map(([rx, rz]) => {
    const r = at(new Ring(0.46, 0.76, 20), hoverRingMat, rx, 0.04, rz, -PI / 2);
    roverHull.add(at(cyl(0.58, 0.66, 0.56, 14), slate, rx, 0.42, rz, 0, 0, 0, 1.05, true), at(cyl(0.34, 0.34, 0.6, 12), gold, rx, 0.42, rz), r);
    return r;
  });

  const sailPivot = new Group(); sailPivot.position.set(0, 1.15, -1.25); roverHull.add(sailPivot);
  const sailShape = new Shape(); sailShape.moveTo(0, 0.55); sailShape.lineTo(0, 3.85); sailShape.lineTo(-2.4, 0.62); sailShape.closePath();
  const sailGeo = new ShapeGeometry(sailShape); sailGeo.rotateY(PI / 2);
  sailPivot.add(at(cyl(0.08, 0.11, 3.9, 8), pearl, 0, 1.95), at(cyl(0.06, 0.06, 2.4, 6), gold, 0, 0.55, -1.05, PI / 2), new Mesh(sailGeo, stdM(0xd93829, 0.46, { emissive: 0x5c1108, emissiveIntensity: 0.32, side: DoubleSide })), at(tor(0.48, 0.07, 8, 18), gold, 0.04, 1.68, -0.84, 0, PI / 2));

  const plumeMat = glowM(0x52f3ff, 0.84, true), plumeCoreMat = glowM(0xffd262, 0.92, true);
  const thrusters = [-0.72, 0.72].map((sx) => {
    const outer = at(cone(0.34, 2.6, 10), plumeMat, sx, 0.56, -3.9, -PI / 2), inner = at(cone(0.16, 1.7, 8), plumeCoreMat, sx, 0.56, -3.45, -PI / 2);
    roverHull.add(at(cyl(0.28, 0.36, 0.44, 10), slate, sx, 0.56, -2.55, PI / 2), outer, inner, at(sph(0.22, 8, 8), basM(0xfff4c4), sx, 0.82, 2.52));
    return { outer, inner };
  });

  const roverGroundHalo = at(new Ring(1.9, 2.25, 32), glowM(0x52f2ff, 0.36), 0, 0.24, 0, -PI / 2);
  roverGroup.add(roverGroundHalo, at(new Circ(2.35, 24), contactSh, 0, 0.2, 0, -PI / 2));

  const trailCount = 56, trailPos = new Float32Array(trailCount * 3), trailGeo = new Buf();
  trailGeo.setAttribute('position', new BA(trailPos, 3));
  const trailMat = new PointsMaterial({ color: 0x62f4ff, size: 1.35, map: glowTex, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  scene.add(new Points(trailGeo, trailMat)); let trailHead = 0;

  return {
    playerGroup, roverGroup,
    clearTrail() { trailPos.fill(0); trailGeo.attributes.position.needsUpdate = true; trailMat.opacity = 0; leftWingRibbon.clear(); rightWingRibbon.clear(); },
    update(state, dt, elapsed, terrain) {
      const { player, rover, mode, thermal } = state, showExp = mode === 'foot' || mode === 'glider';
      playerGroup.visible = showExp; gliderGroup.visible = mode === 'glider';

      if (showExp) {
        playerGroup.position.set(player.x, player.y, player.z); playerGroup.rotation.y = player.yaw;
        const gy = terrain.surfaceHeight(player.x, player.z);
        playerShadow.position.y = -(player.y - gy) + 0.07; playerShadow.material.opacity = max(0.08, 0.3 - (player.y - gy) * 0.01);
        if (mode === 'glider') {
          bodyPivot.rotation.set(0.34, 0, -player.gliderBank * 0.38); leftArm.rotation.x = rightArm.rotation.x = -2.6; leftLeg.rotation.x = 0.35; rightLeg.rotation.x = 0.22;
          const rx = cos(player.yaw), rz = -sin(player.yaw);
          leftWingRibbon.push(player.x - rx * 3.15, player.y + 2.55, player.z - rz * 3.15, rx, rz);
          rightWingRibbon.push(player.x + rx * 3.15, player.y + 2.55, player.z + rz * 3.15, rx, rz);
        } else {
          leftWingRibbon.clear(); rightWingRibbon.clear(); bodyPivot.rotation.set(0, 0, 0);
          const sr = min(1, hypot(player.vx, player.vz) / 14), st = sin(elapsed * (9 + sr * 5)) * sr;
          leftLeg.rotation.x = st * 0.68; rightLeg.rotation.x = -st * 0.68; leftArm.rotation.x = -st * 0.55; rightArm.rotation.x = st * 0.55; bodyPivot.position.y = abs(st) * 0.12;
        }
        const amp = mode === 'glider' ? 0.32 : 0.16 + min(0.24, player.speed * 0.015);
        scarfSegs.forEach((sg, s) => { sg.rotation.y = sin(elapsed * 6 - s * 0.9) * amp + (s ? 0 : -0.35); sg.rotation.x = 0.08 + cos(elapsed * 5 - s * 0.8) * 0.08; });
      } else { leftWingRibbon.clear(); rightWingRibbon.clear(); }

      const rGy = terrain.surfaceHeight(rover.x, rover.z);
      roverGroup.position.set(rover.x, rGy, rover.z); roverGroup.rotation.y = rover.yaw;
      roverHull.position.y = max(0.55, rover.y - rGy) + sin(elapsed * 3.6) * 0.13;
      roverHull.rotation.set(rover.pitchTilt, 0, -rover.steerBank * 0.22);
      sailPivot.rotation.y = sin(elapsed * 2.8) * 0.12 - rover.steerBank * 0.25 + (mode === 'foot' ? 0.52 : 0.12);

      const spd = abs(rover.speed), fScale = (0.32 + min(1.65, spd / 34)) * (rover.boosting || thermal.overdriveTimer > 0 ? 1.85 : 1), col = thermal.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff;
      plumeMat.color.setHex(col); hoverRingMat.color.setHex(col); roverGroundHalo.material.color.setHex(col);
      for (const t of thrusters) { t.outer.scale.set(1, fScale, 1); t.outer.position.z = -2.55 - fScale * 1.1; t.inner.scale.set(1, fScale * 0.85, 1); t.inner.position.z = -2.55 - fScale * 0.7; }
      for (const r of hoverRings) { const s = 0.92 + sin(elapsed * 8) * 0.1; r.scale.set(s, s, 1); }

      if (mode === 'rover' && spd > 12) {
        const rx = cos(rover.yaw), rz = -sin(rover.yaw), bx = rover.x - sin(rover.yaw) * 3.4, bz = rover.z - cos(rover.yaw) * 3.4;
        for (const side of [-0.72, 0.72]) { trailPos[trailHead * 3] = bx + rx * side; trailPos[trailHead * 3 + 1] = rover.y + 0.62; trailPos[trailHead * 3 + 2] = bz + rz * side; trailHead = (trailHead + 1) % trailCount; }
        trailGeo.attributes.position.needsUpdate = true; trailMat.opacity = min(0.65, spd / 54); trailMat.color.setHex(thermal.overdriveTimer > 0 ? 0xffcf60 : 0x5cf2ff);
      } else trailMat.opacity = max(0, trailMat.opacity - dt * 1.8);
    },
  };
}
