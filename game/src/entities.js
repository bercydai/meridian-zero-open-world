// Sculpted Explorer, Bold Swept-Back 3D Delta Thermal Glider & Trimaran Strider Sail-Rover.
import * as THREE from 'three';
import { addM, basM, box, cone, createGlowTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, RingGeometry: Ring, CircleGeometry: Circ, BufferGeometry: Buf, BufferAttribute: BA, Points, PointsMaterial, Shape, ShapeGeometry, ExtrudeGeometry, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, hypot, max, min, abs, PI } = Math;

function mkRib(scene, col, n = 24) {
  const pts = [], pos = new Float32Array(n * 6), idx = [];
  for (let i = 0; i < n - 1; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new Buf(); g.setAttribute('position', new BA(pos, 3)); g.setIndex(idx);
  const m = new Mesh(g, glowM(col, 0.56)); m.frustumCulled = false; scene.add(m);
  return {
    clear() { pts.length = 0; m.visible = false; },
    push(x, y, z, rx, rz) {
      if (pts.length && hypot(x - pts[0].x, z - pts[0].z) > 12) pts.length = 0;
      pts.unshift({ x, y, z, rx, rz }); if (pts.length > n) pts.pop();
      m.visible = pts.length > 2; if (!m.visible) return;
      for (let i = 0; i < n; i++) { const p = pts[min(i, pts.length - 1)], t = max(0.02, (1 - i / n) * 0.2), o = i * 6; pos[o] = p.x - p.rx * t; pos[o + 1] = p.y; pos[o + 2] = p.z - p.rz * t; pos[o + 3] = p.x + p.rx * t; pos[o + 4] = p.y; pos[o + 5] = p.z + p.rz * t; }
      g.attributes.position.needsUpdate = true;
    },
  };
}

export function buildEntities(scene) {
  const gTex = createGlowTexture(), pGrp = new Group(), body = new Group(); pGrp.add(body); scene.add(pGrp);
  const ct = stdM(0x1b6e80, 0.48), pn = stdM(0x288fa0, 0.44), tr = stdM(0x14384c, 0.56), gd = stdM(0xffc84d, 0.28, { emissive: 0x6b3a05, emissiveIntensity: 0.34, metalness: 0.65 });
  const scM = stdM(0xe84d2e, 0.48, { emissive: 0x5c1406, emissiveIntensity: 0.24, side: DoubleSide }), htM = stdM(0xe6a145, 0.5), pkM = stdM(0x8a5430, 0.68), bt = stdM(0x262e3f, 0.58), sk = stdM(0xf4cca8, 0.72);
  const wG = stdM(0xffbe3d, 0.34, { emissive: 0xd9720e, emissiveIntensity: 0.52 }), wC = stdM(0x4cf0ff, 0.34, { emissive: 0x1088b8, emissiveIntensity: 0.56 });

  addM(body, [
    [cyl(0.32, 0.54, 1.06, 12), ct, 0, 1.32, 0, 0, 0, 0, 1.045, true], [cyl(0.42, 0.68, 0.44, 12), pn, 0, 1.72, 0, 0, 0, 0, 1.035], [tor(0.46, 0.08, 6, 16), tr, 0, 1.9, 0, PI / 2],
    [cyl(0.43, 0.45, 0.15, 12), gd, 0, 1.15], [sph(0.34, 14, 12), sk, 0, 2.2, 0, 0, 0, 0, 0, true], [cyl(0.86, 0.92, 0.09, 18), htM, 0, 2.42, 0, 0, 0, 0, 1.035, true],
    [cyl(0.45, 0.48, 0.14, 14), scM, 0, 2.52], [cone(0.45, 0.54, 14), htM, 0, 2.78, 0, 0, 0, 0, 1.04], [cone(0.07, 0.68, 5), wC, 0.36, 2.8, -0.05, 0, 0, -0.55],
    [box(0.66, 0.76, 0.36), pkM, 0, 1.54, -0.44, 0, 0, 0, 1.035, true], [cyl(0.13, 0.13, 0.76, 8), gd, 0, 1.98, -0.46, 0, 0, PI / 2], [sph(0.14, 8, 8), basM(0x7af4ff), -0.38, 1.38, -0.55],
    [cyl(0.045, 0.055, 2.65, 8), pkM, 0.58, 1.54, -0.15, 0.14, 0, -0.12], [tor(0.25, 0.045, 6, 18), gd, 0.72, 2.9, 0.04, 0, 0.4], [sph(0.09, 8, 8), basM(0xffe994), 0.72, 2.9, 0.04],
  ]);

  const scf = []; let sp = body;
  for (let s = 0; s < 3; s++) { const sg = new Group(); sg.position.set(s ? 0 : -0.18, s ? 0 : 1.88, s ? -0.62 : -0.26); sg.add(at(box(0.28 - s * 0.04, 0.06, 0.66), scM, 0, 0, -0.32)); sp.add(sg); scf.push(sg); sp = sg; }
  const lL = at(cyl(0.13, 0.15, 0.84, 8), bt, -0.21, 0.44, 0, 0, 0, 0, 0, true), rL = at(cyl(0.13, 0.15, 0.84, 8), bt, 0.21, 0.44, 0, 0, 0, 0, 0, true), lA = at(cyl(0.1, 0.12, 0.72, 8), ct, -0.52, 1.46), rA = at(cyl(0.1, 0.12, 0.72, 8), ct, 0.52, 1.46);

  const glG = new Group(); glG.position.set(0, 2.88, 0.15); glG.visible = false;
  const mkW = (s) => { const sh = new Shape(); sh.moveTo(0, -1.55); sh.lineTo(s * 4.85, 0.95); sh.lineTo(s * 4.1, 2.35); sh.lineTo(0, 1.05); sh.closePath(); const g = new ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }); g.rotateX(-PI / 2); return g; };
  addM(glG, [
    [mkW(-1), wG, 0, 0.14, 0, -0.26, 0, -0.14, 1.02], [mkW(1), wC, 0, 0.14, 0, -0.26, 0, 0.14, 1.02], [cyl(0.11, 0.14, 3.3, 8), gd, 0, 0.18, 0.08, PI / 2],
    [cyl(0.055, 0.055, 4.7, 6), gd, -2.25, 0.56, -0.42, 0.18, 0.24, 1.42], [cyl(0.055, 0.055, 4.7, 6), gd, 2.25, 0.56, -0.42, 0.18, -0.24, -1.42],
    [box(0.14, 0.85, 1.45), gd, -4.45, 0.72, -1.45, 0, -0.22, 0.28], [box(0.14, 0.85, 1.45), wC, 4.45, 0.72, -1.45, 0, 0.22, -0.28],
    [box(0.1, 0.62, 1.25), gd, 0, 0.42, -1.15], [sph(0.22, 8, 8), basM(0xffe07d), -4.55, 1.04, -1.45], [sph(0.22, 8, 8), basM(0x72f6ff), 4.55, 1.04, -1.45],
    [cyl(0.05, 0.05, 0.98, 6), gd, -0.5, -0.42, 0.04, 0, 0, 0.14], [cyl(0.05, 0.05, 0.98, 6), gd, 0.5, -0.42, 0.04, 0, 0, -0.14],
  ]);
  body.add(lL, rL, lA, rA, glG);

  const pSh = at(new Circ(0.82, 20), glowM(0x131d2e, 0.18), 0, 0.06, 0, -PI / 2, 0, 0, 0, 0); pGrp.add(pSh);
  const lRib = mkRib(scene, 0xffbe3d), rRib = mkRib(scene, 0x3ce8ff), rGrp = new Group(), rH = new Group(); rGrp.add(rH); scene.add(rGrp);
  const cor = stdM(0xe45a2a, 0.32, { emissive: 0x4f1505, emissiveIntensity: 0.22, metalness: 0.24 }), prl = stdM(0xf5f2ea, 0.3, { metalness: 0.22 }), slt = stdM(0x2e3c54, 0.42, { metalness: 0.62 });
  const gls = stdM(0x66f5ff, 0.1, { emissive: 0x1688b5, emissiveIntensity: 0.62, metalness: 0.78, transparent: true, opacity: 0.88 });

  addM(rH, [
    [box(2.05, 0.72, 4.65), cor, 0, 0.74, -0.1, 0, 0, 0, 1.028], [cyl(0.74, 1.15, 1.85, 6), prl, 0, 0.74, 2.65, PI / 2, PI / 6, 0, 1.028],
    [box(1.9, 0.38, 1.85), prl, 0, 1.12, 1.15, 0.16, 0, 0, 1.025], [box(2.3, 0.24, 0.55), gd, 0, 0.44, 3.05], [box(1.75, 0.74, 1.15), gls, 0, 1.48, 0.45, -0.24],
    [tor(0.95, 0.08, 6, 16, PI), gd, 0, 1.18, -0.22], [box(1.52, 0.52, 1.55), slt, 0, 1.08, -1.15], [box(0.56, 0.5, 4.15), prl, -1.26, 0.64, -0.05, 0, 0, 0, 1.025],
    [box(0.56, 0.5, 4.15), prl, 1.26, 0.64, -0.05, 0, 0, 0, 1.025], [box(0.14, 0.82, 1.3), cor, -1.32, 1.14, -1.85, -0.28, 0, -0.12],
    [box(0.14, 0.82, 1.3), cor, 1.32, 1.14, -1.85, -0.28, 0, 0.12], [cyl(0.46, 0.46, 0.3, 14), slt, 0, 1.04, -2.42, PI / 2, 0, 0, 1.04], [cyl(0.22, 0.22, 0.34, 10), gd, 0, 1.04, -2.42, PI / 2],
  ]);

  const hRM = glowM(0x52f2ff, 0.66), hRs = [[-1.28, 1.42], [1.28, 1.42], [-1.28, -1.35], [1.28, -1.35]].map(([rx, rz]) => {
    const r = at(new Ring(0.24, 0.46, 18), hRM, rx, 0.14, rz, -PI / 2, 0, 0, 0, 0);
    addM(rH, [[cyl(0.42, 0.46, 0.34, 14), slt, rx, 0.36, rz, 0, 0, 0, 1.03], [tor(0.38, 0.06, 6, 14), gd, rx, 0.52, rz, PI / 2]]);
    rH.add(r); return r;
  });

  const sP = new Group(); sP.position.set(0, 1.15, -1.15); rH.add(sP);
  const sS = new Shape(); sS.moveTo(0, 0.5); sS.quadraticCurveTo(-0.35, 2.3, 0, 4.05); sS.quadraticCurveTo(-1.35, 2.2, -2.55, 0.58); sS.closePath();
  const sG = new ShapeGeometry(sS); sG.rotateY(PI / 2);
  addM(sP, [[cyl(0.06, 0.1, 4.15, 8), prl, 0, 2.08], [cyl(0.055, 0.055, 2.6, 6), gd, 0, 0.54, -1.15, PI / 2], [tor(0.46, 0.065, 8, 18), gd, 0.04, 1.72, -0.82, 0, PI / 2], [box(0.04, 0.22, 1.15), gd, 0, 3.92, -0.58]]);
  sP.add(at(sG, stdM(0xdc3e26, 0.44, { emissive: 0x5c1108, emissiveIntensity: 0.3, side: DoubleSide })));

  const plM = glowM(0x52f3ff, 0.84, true), pcM = glowM(0xffd262, 0.92, true);
  const thr = [-0.66, 0.66].map((sx) => {
    const o = at(cone(0.3, 2.4, 10), plM, sx, 0.58, -3.7, -PI / 2, 0, 0, 0, 0), n = at(cone(0.14, 1.55, 8), pcM, sx, 0.58, -3.3, -PI / 2, 0, 0, 0, 0);
    rH.add(at(cyl(0.24, 0.32, 0.42, 10), slt, sx, 0.58, -2.42, PI / 2), o, n, at(sph(0.16, 8, 8), basM(0xfff4c4), sx * 0.9, 0.86, 2.45, 0, 0, 0, 0, 0));
    return { o, n };
  });

  const tN = 56, tP = new Float32Array(tN * 3), tG = new Buf(); tG.setAttribute('position', new BA(tP, 3));
  const tM = new PointsMaterial({ color: 0x62f4ff, size: 1.35, map: gTex, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  scene.add(new Points(tG, tM)); let tH = 0;

  return {
    playerGroup: pGrp, roverGroup: rGrp,
    clearTrail() { tP.fill(0); tG.attributes.position.needsUpdate = true; tM.opacity = 0; lRib.clear(); rRib.clear(); },
    update(st, dt, el, ter) {
      const { player: p, rover: r, mode, thermal: th } = st, shP = mode === 'foot' || mode === 'glider';
      pGrp.visible = shP; glG.visible = mode === 'glider';
      if (shP) {
        pGrp.position.set(p.x, p.y, p.z); pGrp.rotation.y = p.yaw;
        const gy = ter.surfaceHeight(p.x, p.z); pSh.position.y = -(p.y - gy) + 0.07; pSh.material.opacity = max(0.06, 0.24 - (p.y - gy) * 0.01);
        if (mode === 'glider') {
          body.rotation.set(0.24, 0, -p.gliderBank * 0.34); lA.rotation.x = rA.rotation.x = -2.6; lL.rotation.x = 0.35; rL.rotation.x = 0.22;
          const rx = cos(p.yaw), rz = -sin(p.yaw); lRib.push(p.x - rx * 4.3, p.y + 3.4, p.z - rz * 4.3, rx, rz); rRib.push(p.x + rx * 4.3, p.y + 3.4, p.z + rz * 4.3, rx, rz);
        } else {
          lRib.clear(); rRib.clear(); body.rotation.set(0, 0, 0);
          const sr = min(1, hypot(p.vx, p.vz) / 14), s = sin(el * (9 + sr * 5)) * sr;
          lL.rotation.x = s * 0.68; rL.rotation.x = -s * 0.68; lA.rotation.x = -s * 0.55; rA.rotation.x = s * 0.55; body.position.y = abs(s) * 0.12;
        }
        const a = mode === 'glider' ? 0.32 : 0.16 + min(0.24, p.speed * 0.015);
        scf.forEach((sg, i) => { sg.rotation.y = sin(el * 6 - i * 0.9) * a + (i ? 0 : -0.35); sg.rotation.x = 0.08 + cos(el * 5 - i * 0.8) * 0.08; });
      } else { lRib.clear(); rRib.clear(); }

      const rG = ter.surfaceHeight(r.x, r.z); rGrp.position.set(r.x, rG, r.z); rGrp.rotation.y = r.yaw;
      rH.position.y = max(0.55, r.y - rG) + sin(el * 3.6) * 0.12; rH.rotation.set(r.pitchTilt, 0, -r.steerBank * 0.22);
      sP.rotation.y = sin(el * 2.8) * 0.12 - r.steerBank * 0.25 + (mode === 'foot' ? 0.52 : 0.12);

      const spd = abs(r.speed), fS = (0.3 + min(1.65, spd / 34)) * (r.boosting || th.overdriveTimer > 0 ? 1.85 : 1), col = th.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff;
      plM.color.setHex(col); hRM.color.setHex(col);
      for (const t of thr) { t.o.visible = t.n.visible = spd > 1.5; t.o.scale.set(1, fS, 1); t.o.position.z = -2.42 - fS * 1.05; t.n.scale.set(1, fS * 0.85, 1); t.n.position.z = -2.42 - fS * 0.65; }
      for (const hr of hRs) { const s = 0.92 + sin(el * 8) * 0.1; hr.scale.set(s, s, 1); }

      if (mode === 'rover' && spd > 12) {
        const rx = cos(r.yaw), rz = -sin(r.yaw), bx = r.x - sin(r.yaw) * 3.2, bz = r.z - cos(r.yaw) * 3.2;
        for (const sd of [-0.66, 0.66]) { tP[tH * 3] = bx + rx * sd; tP[tH * 3 + 1] = r.y + 0.62; tP[tH * 3 + 2] = bz + rz * sd; tH = (tH + 1) % tN; }
        tG.attributes.position.needsUpdate = true; tM.opacity = min(0.65, spd / 54); tM.color.setHex(th.overdriveTimer > 0 ? 0xffcf60 : 0x5cf2ff);
      } else tM.opacity = max(0, tM.opacity - dt * 1.8);
    },
  };
}
