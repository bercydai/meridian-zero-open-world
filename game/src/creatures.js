// Living creatures & waving standards: V-formation birds, unobstructed foxes, snow-hares & banners.
import * as THREE from 'three';
import { addM, basM, box, cone, cyl, glowM, meshAt as at, sph, stdM } from './textures.js';

const { Group, Mesh, BufferGeometry: Buf, Vector3: V3, CircleGeometry: Circ, PlaneGeometry: Pl, DoubleSide } = THREE;
const { sin, cos, atan2, abs, sign, ceil, PI } = Math;

function mkBan(isS) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = isS ? '#b53917' : '#0e5c8a'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = isS ? '#f7c94f' : '#6ceeff'; x.fillRect(0, 0, 128, 10); x.fillRect(0, 54, 128, 10);
  x.beginPath(); x.arc(44, 32, 13, 0, 6.283); x.fill(); x.fillStyle = isS ? '#fff6d6' : '#081b2e'; x.beginPath(); x.arc(44, 32, 6, 0, 6.283); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

export function buildCreaturesAndBanners(scene, terrain) {
  const root = new Group(); scene.add(root);
  const sB = basM(0xf7b84b, { side: DoubleSide }), sT = basM(0x3b241a, { side: DoubleSide }), iB = basM(0xf4fcff, { side: DoubleSide }), iT = basM(0x164a6c, { side: DoubleSide });
  const wG = new Buf().setFromPoints([new V3(0, 0, 0.55), new V3(1.8, 0.12, -0.2), new V3(0, 0, -0.45)]);
  const tG = new Buf().setFromPoints([new V3(1.25, 0.08, 0.08), new V3(2.35, 0.16, -0.38), new V3(1.25, 0.06, -0.32)]);

  const birds = [[-32, 132, 46, 14, 10, 0.34, 0.7, 1], [34, 124, 48, 14, 10, -0.32, 2.3, 0], [-42, 48, 62, 32, 26, 0.26, 0.4, 1], [48, 22, 68, 36, 30, -0.24, 1.9, 0]].map(([cx, cz, y, rx, rz, spd, a0, sun]) => {
    const fg = new Group(), bm = sun ? sB : iB, tm = sun ? sT : iT, mem = []; root.add(fg);
    for (let i = 0; i < 6; i++) {
      const b = new Group(), lw = new Group(), rw = new Group();
      lw.add(new Mesh(wG, bm), new Mesh(tG, tm)); rw.add(new Mesh(wG, bm), new Mesh(tG, tm)); rw.scale.x = -1;
      b.add(at(cone(0.26, 1.5, 5), bm, 0, 0, 0, PI / 2), lw, rw);
      const rk = ceil(i / 2), sd = i === 0 ? 0 : (i % 2 ? -1 : 1);
      b.position.set(sd * rk * 2.9, (rk % 2) * 0.6 - rk * 0.2, -rk * 2.3); fg.add(b); mem.push({ lw, rw, ph: i * 0.65 });
    }
    return { fg, cx, cz, y, rx, rz, spd, a0, mem };
  });

  const fur = stdM(0xe66d28, 0.64), crm = stdM(0xfff3de, 0.7), drk = stdM(0x1e2433, 0.5), hF = stdM(0xf4fbff, 0.56);
  const iTn = stdM(0x62f2ff, 0.32, { emissive: 0x157ca3, emissiveIntensity: 0.4 }), shM = glowM(0x162235, 0.24), crits = [];

  function addFox(hx, hz, yaw, roam = 2.4, sc = 1.05) {
    const g = new Group(), b = new Group(), tl = new Group(), bd = at(sph(0.36, 10, 8), fur, 0, 0.56, 0, 0, 0, 0, 1.05), hd = at(sph(0.28, 10, 8), fur, 0, 0.94, 0.62, 0, 0, 0, 1.05);
    bd.scale.set(0.86, 0.78, 1.65); hd.scale.set(0.95, 0.86, 1.15); g.add(at(new Circ(0.62, 14), shM, 0, 0.05, 0, -PI / 2, 0, 0, 0, 0), b);
    tl.position.set(0, 0.68, -0.56); addM(tl, [[cone(0.22, 0.98, 7), fur, 0, 0.24, -0.36, -1.05, 0, 0, 1.05], [sph(0.18, 8, 6), crm, 0, 0.46, -0.74]]);
    b.add(bd, hd, tl); addM(b, [[sph(0.26, 8, 6), crm, 0, 0.52, 0.42], [cone(0.16, 0.42, 6), crm, 0, 0.86, 1.02, PI / 2], [sph(0.065, 6, 6), drk, 0, 0.86, 1.22], [cone(0.13, 0.46, 5), fur, -0.19, 1.28, 0.58, 0, 0, 0.2, 1.06], [cone(0.13, 0.46, 5), fur, 0.19, 1.28, 0.58, 0, 0, -0.2, 1.06]]);
    const legs = [[-0.18, 0.34], [0.18, 0.34], [-0.18, -0.34], [0.18, -0.34]].map(([lx, lz]) => { const l = at(cyl(0.072, 0.058, 0.46, 6), drk, lx, 0.23, lz); b.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    crits.push({ g, b, tl, legs, hx, hz, roam, spd: 0.68 + (crits.length % 3) * 0.15, ph: crits.length * 1.3, k: 'fox' });
  }
  function addSnow(hx, hz, yaw, fn = false, roam = 2.2, sc = 1.12) {
    const g = new Group(), b = new Group(); g.add(at(new Circ(0.64, 14), shM, 0, 0.05, 0, -PI / 2), b);
    const t = at(sph(fn ? 0.43 : 0.4, 10, 8), hF, 0, fn ? 0.86 : 0.45, 0, 0, 0, 0, 1.06); t.scale.set(0.88, fn ? 0.92 : 0.85, fn ? 1.52 : 1.26);
    const tl = at(sph(0.17, 8, 8), iTn, 0, fn ? 0.94 : 0.42, fn ? -0.64 : -0.5);
    b.add(t, at(sph(0.28, 10, 8), hF, 0, fn ? 1.36 : 0.76, fn ? 0.6 : 0.42, 0, 0, 0, 1.06), tl);
    for (const sx of [-0.13, 0.13]) b.add(at(cyl(0.055, 0.08, fn ? 0.36 : 0.56, 6), fn ? iTn : hF, sx * (fn ? 1.4 : 1), fn ? 1.7 : 1.16, fn ? 0.56 : 0.36, 0, 0, -sx * 1.4, 1.06));
    const legs = [[-0.17, 0.27], [0.17, 0.27], [-0.17, -0.27], [0.17, -0.27]].map(([lx, lz]) => { const l = at(cyl(0.062, 0.052, fn ? 0.66 : 0.34, 6), fn ? iTn : hF, lx, fn ? 0.33 : 0.17, lz); b.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    crits.push({ g, b, tl, legs, hx, hz, roam, spd: 0.82 + (crits.length % 3) * 0.16, ph: crits.length * 1.7, k: fn ? 'fawn' : 'hare' });
  }

  addFox(-9.2, 198.8, 0.85, 0.9, 1.12); addSnow(13.1, 196.4, -1.15, false, 0.6, 1.22);
  addFox(-18.2, 233.5, 0.52, 1.4, 1.08); addSnow(19.5, 226, -0.65, true, 1.6, 1.14);
  for (const [fx, fz] of [[-96, 144], [-108, 156], [-72, 148], [-44, 170], [-24, 114], [-116, 122], [-34, -142]]) addFox(fx, fz, 0.6, 3, 1.05);
  for (const [hx, hz, f] of [[104, 138, true], [114, 124, false], [78, 130, false], [42, 160, true], [26, 116, false], [118, 96, true], [18, -140, false]]) addSnow(hx, hz, -0.8, f, 3, 1.08);

  const pM = stdM(0x5c3c24, 0.82), gC = stdM(0xffcf52, 0.28, { metalness: 0.72 }), sF = basM(0xffffff, { map: mkBan(true), side: DoubleSide }), iF = basM(0xffffff, { map: mkBan(false), side: DoubleSide }), bans = [];
  for (const [x, z, isS, h, yaw] of [[-19, 193, 1, 8.2, 0.22], [20, 192, 0, 8.2, 2.92], [-19.5, 232, 1, 8.8, 0.18], [20.5, 232, 0, 8.8, 2.95], [-104, 152, 1, 8.6, 0.3], [110, 136, 0, 8.6, 2.7], [-12.5, 96, 1, 8.4, 0.25], [15.5, 96, 0, 8.4, 2.8]]) {
    const g = new Group(), fg = new Pl(3.2, 1.5, 8, 2); g.position.set(x, terrain.surfaceHeight(x, z), z); fg.translate(1.6, 0, 0);
    g.add(at(cyl(0.13, 0.2, h, 8), pM, 0, h * 0.5), at(sph(0.28, 8, 8), gC, 0, h + 0.14), at(fg, isS ? sF : iF, 0, h - 1.05, 0, 0, yaw));
    root.add(g); bans.push({ geo: fg, bx: Array.from(fg.attributes.position.array), ph: x * 0.2 + z * 0.1 });
  }

  return {
    update(dt, el) {
      for (const b of birds) {
        const a = b.a0 + el * b.spd; b.fg.position.set(b.cx + cos(a) * b.rx, b.y + sin(el * 1.1 + b.a0) * 1.6, b.cz + sin(a) * b.rz);
        b.fg.rotation.y = atan2(-sin(a) * b.rx * sign(b.spd), cos(a) * b.rz * sign(b.spd));
        for (const m of b.mem) { const f = sin(el * 8.2 + m.ph) * 0.55; m.lw.rotation.z = f; m.rw.rotation.z = -f; }
      }
      for (const c of crits) {
        const t = el * c.spd + c.ph, nx = c.hx + cos(t) * c.roam, nz = c.hz + sin(t * 1.15) * c.roam * 0.72;
        c.g.position.set(nx, terrain.surfaceHeight(nx, nz), nz); c.g.rotation.y = atan2(-sin(t) * c.roam, cos(t * 1.15) * c.roam * 0.83);
        c.b.position.y = abs(sin(el * (c.k === 'hare' ? 7.2 : 5.4) + c.ph)) * (c.k === 'hare' ? 0.34 : 0.15);
        if (c.tl) c.tl.rotation.y = sin(el * 7.5 + c.ph) * 0.32;
        c.legs.forEach((lg, idx) => { lg.rotation.x = sin(el * 6.8 + c.ph + (idx < 2 ? 0 : PI)) * 0.42; });
      }
      for (const b of bans) { const pos = b.geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, sin(el * 6.4 - b.bx[i * 3] * 2.2 + b.ph) * (b.bx[i * 3] / 3.2) * 0.44); pos.needsUpdate = true; }
    },
  };
}
