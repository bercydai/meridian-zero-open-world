// Living creatures & clean cloth standards: V-formation bird flocks, grounded desert foxes, snow-hares & waving banners.
import * as THREE from 'three';
import { basM, box, cone, cyl, glowM, meshAt as at, sph, stdM } from './textures.js';

const { Group, Mesh, BufferGeometry: Buf, Vector3: V3, CircleGeometry: Circ, PlaneGeometry: Pl, DoubleSide } = THREE;
const { sin, cos, atan2, abs, sign, ceil, PI } = Math;

function makeBannerTexture(isSun) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isSun ? '#e5632a' : '#1b94bd'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = isSun ? '#ffe070' : '#94f5ff'; ctx.fillRect(0, 0, 128, 10); ctx.fillRect(0, 54, 128, 10);
  ctx.beginPath(); ctx.arc(44, 32, 13, 0, 6.283); ctx.fill();
  ctx.fillStyle = isSun ? '#fff8df' : '#0b2238'; ctx.beginPath(); ctx.arc(44, 32, 6, 0, 6.283); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}

export function buildCreaturesAndBanners(scene, terrain) {
  const root = new Group(); scene.add(root);
  const sunBM = basM(0xf7b84b, { side: DoubleSide }), sunTM = basM(0x3b241a, { side: DoubleSide });
  const iceBM = basM(0xf4fcff, { side: DoubleSide }), iceTM = basM(0x164a6c, { side: DoubleSide });
  const wGeo = new Buf().setFromPoints([new V3(0, 0, 0.55), new V3(1.8, 0.12, -0.2), new V3(0, 0, -0.45)]);
  const tipGeo = new Buf().setFromPoints([new V3(1.25, 0.08, 0.08), new V3(2.35, 0.16, -0.38), new V3(1.25, 0.06, -0.32)]);

  const birdGroups = [[-32, 132, 46, 14, 10, 0.34, 0.7, 1], [34, 124, 48, 14, 10, -0.32, 2.3, 0], [-42, 48, 62, 32, 26, 0.26, 0.4, 1], [48, 22, 68, 36, 30, -0.24, 1.9, 0]].map(([cx, cz, y, rx, rz, spd, a0, sun]) => {
    const fg = new Group(), bm = sun ? sunBM : iceBM, tm = sun ? sunTM : iceTM, members = []; root.add(fg);
    for (let i = 0; i < 6; i++) {
      const b = new Group(), lw = new Group(), rw = new Group();
      lw.add(new Mesh(wGeo, bm), new Mesh(tipGeo, tm)); rw.add(new Mesh(wGeo, bm), new Mesh(tipGeo, tm)); rw.scale.x = -1;
      b.add(at(cone(0.26, 1.5, 5), bm, 0, 0, 0, PI / 2), lw, rw);
      const rk = ceil(i / 2), sd = i === 0 ? 0 : (i % 2 ? -1 : 1);
      b.position.set(sd * rk * 2.9, (rk % 2) * 0.6 - rk * 0.2, -rk * 2.3);
      fg.add(b); members.push({ lw, rw, ph: i * 0.65 });
    }
    return { fg, cx, cz, y, rx, rz, spd, a0, members };
  });

  const foxFur = stdM(0xe66d28, 0.64), cream = stdM(0xfff3de, 0.7), darkM = stdM(0x1e2433, 0.5);
  const hareFur = stdM(0xf4fbff, 0.56), iceTint = stdM(0x62f2ff, 0.32, { emissive: 0x157ca3, emissiveIntensity: 0.4 });
  const shMat = glowM(0x162235, 0.26), critters = [];

  function addFox(hx, hz, yaw, roam = 2.4, sc = 1.05) {
    const g = new Group(), body = new Group(), tail = new Group();
    g.add(at(new Circ(0.76, 14), shMat, 0, 0.05, 0, -PI / 2), body);
    tail.position.set(0, 0.68, -0.58); tail.add(at(cone(0.23, 0.92, 6), foxFur, 0, 0.22, -0.35, -1.05, 0, 0, 1.06), at(sph(0.19, 6, 6), cream, 0, 0.43, -0.72));
    body.add(at(box(0.6, 0.5, 1.15), foxFur, 0, 0.56, 0, 0, 0, 0, 1.06), at(box(0.52, 0.35, 0.4), cream, 0, 0.48, 0.44), at(box(0.5, 0.44, 0.54), foxFur, 0, 0.94, 0.65, 0, 0, 0, 1.07), at(cone(0.17, 0.36, 5), cream, 0, 0.86, 1.04, PI / 2), at(sph(0.07, 6, 6), darkM, 0, 0.86, 1.22), tail);
    for (const sx of [-0.21, 0.21]) body.add(at(cone(0.14, 0.44, 4), foxFur, sx, 1.3, 0.6, 0, 0, -sx * 0.9, 1.07));
    const legs = [[-0.2, 0.36], [0.2, 0.36], [-0.2, -0.36], [0.2, -0.36]].map(([lx, lz]) => { const l = at(cyl(0.075, 0.065, 0.44, 6), darkM, lx, 0.22, lz); body.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    critters.push({ g, body, tail, legs, hx, hz, roam, spd: 0.68 + (critters.length % 3) * 0.15, ph: critters.length * 1.3, kind: 'fox' });
  }

  function addSnowCritter(hx, hz, yaw, isFawn = false, roam = 2.2, sc = 1.12) {
    const g = new Group(), body = new Group(); g.add(at(new Circ(0.68, 14), shMat, 0, 0.05, 0, -PI / 2), body);
    const torso = at(sph(isFawn ? 0.43 : 0.4, 10, 8), hareFur, 0, isFawn ? 0.86 : 0.45, 0, 0, 0, 0, 1.07); torso.scale.set(0.88, isFawn ? 0.92 : 0.85, isFawn ? 1.52 : 1.26);
    const tail = at(sph(0.17, 8, 8), iceTint, 0, isFawn ? 0.94 : 0.42, isFawn ? -0.64 : -0.5);
    body.add(torso, at(sph(0.28, 10, 8), hareFur, 0, isFawn ? 1.36 : 0.76, isFawn ? 0.6 : 0.42, 0, 0, 0, 1.07), tail);
    for (const sx of [-0.13, 0.13]) body.add(at(cyl(0.055, 0.08, isFawn ? 0.36 : 0.56, 6), isFawn ? iceTint : hareFur, sx * (isFawn ? 1.4 : 1), isFawn ? 1.7 : 1.16, isFawn ? 0.56 : 0.36, 0, 0, -sx * 1.4, 1.07));
    const legs = [[-0.17, 0.27], [0.17, 0.27], [-0.17, -0.27], [0.17, -0.27]].map(([lx, lz]) => { const l = at(cyl(0.062, 0.052, isFawn ? 0.66 : 0.34, 6), isFawn ? iceTint : hareFur, lx, isFawn ? 0.33 : 0.17, lz); body.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    critters.push({ g, body, tail, legs, hx, hz, roam, spd: 0.82 + (critters.length % 3) * 0.16, ph: critters.length * 1.7, kind: isFawn ? 'fawn' : 'hare' });
  }

  addFox(-9.8, 198.5, 0.85, 1.2, 1.08); addSnowCritter(11.6, 197.5, -0.92, false, 1.2, 1.18);
  addFox(-18.2, 233.5, 0.52, 1.4, 1.08); addSnowCritter(19.5, 226, -0.65, true, 1.6, 1.14);
  for (const [fx, fz] of [[-96, 144], [-108, 156], [-72, 148], [-44, 170], [-24, 114], [-116, 122], [-34, -142]]) addFox(fx, fz, 0.6, 3, 1.05);
  for (const [hx, hz, fawn] of [[104, 138, true], [114, 124, false], [78, 130, false], [42, 160, true], [26, 116, false], [118, 96, true], [18, -140, false]]) addSnowCritter(hx, hz, -0.8, fawn, 3, 1.08);

  const poleMat = stdM(0x5c3c24, 0.82), goldCap = stdM(0xffcf52, 0.28, { metalness: 0.72 });
  const sunFlag = basM(0xffffff, { map: makeBannerTexture(true), side: DoubleSide }), iceFlag = basM(0xffffff, { map: makeBannerTexture(false), side: DoubleSide }), banners = [];
  for (const [x, z, isSun, h, yaw] of [[-16.5, 194, 1, 8.2, 0.22], [17.5, 193, 0, 8.2, 2.92], [-19.5, 232, 1, 8.8, 0.18], [20.5, 232, 0, 8.8, 2.95], [-104, 152, 1, 8.6, 0.3], [110, 136, 0, 8.6, 2.7], [-12.5, 96, 1, 8.4, 0.25], [15.5, 96, 0, 8.4, 2.8]]) {
    const g = new Group(); g.position.set(x, terrain.surfaceHeight(x, z), z);
    const fg = new Pl(3.2, 1.5, 8, 2); fg.translate(1.6, 0, 0);
    g.add(at(cyl(0.13, 0.2, h, 8), poleMat, 0, h * 0.5), at(sph(0.28, 8, 8), goldCap, 0, h + 0.14), at(fg, isSun ? sunFlag : iceFlag, 0, h - 1.05, 0, 0, yaw));
    root.add(g); banners.push({ geo: fg, baseX: Array.from(fg.attributes.position.array), ph: x * 0.2 + z * 0.1 });
  }

  return {
    update(dt, elapsed) {
      for (const b of birdGroups) {
        const a = b.a0 + elapsed * b.spd;
        b.fg.position.set(b.cx + cos(a) * b.rx, b.y + sin(elapsed * 1.1 + b.a0) * 1.6, b.cz + sin(a) * b.rz);
        b.fg.rotation.y = atan2(-sin(a) * b.rx * sign(b.spd), cos(a) * b.rz * sign(b.spd));
        for (const m of b.members) { const fl = sin(elapsed * 8.2 + m.ph) * 0.55; m.lw.rotation.z = fl; m.rw.rotation.z = -fl; }
      }
      for (const c of critters) {
        const t = elapsed * c.spd + c.ph, nx = c.hx + cos(t) * c.roam, nz = c.hz + sin(t * 1.15) * c.roam * 0.72;
        c.g.position.set(nx, terrain.surfaceHeight(nx, nz), nz);
        c.g.rotation.y = atan2(-sin(t) * c.roam, cos(t * 1.15) * c.roam * 0.83);
        c.body.position.y = abs(sin(elapsed * (c.kind === 'hare' ? 7.2 : 5.4) + c.ph)) * (c.kind === 'hare' ? 0.34 : 0.15);
        if (c.tail) c.tail.rotation.y = sin(elapsed * 7.5 + c.ph) * 0.32;
        c.legs.forEach((lg, idx) => { lg.rotation.x = sin(elapsed * 6.8 + c.ph + (idx < 2 ? 0 : PI)) * 0.42; });
      }
      for (const b of banners) {
        const pos = b.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) pos.setZ(i, sin(elapsed * 6.4 - b.baseX[i * 3] * 2.2 + b.ph) * (b.baseX[i * 3] / 3.2) * 0.44);
        pos.needsUpdate = true;
      }
    },
  };
}
