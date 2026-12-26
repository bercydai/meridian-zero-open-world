// Outpost Plaza, 3 Villages, 4 Watchtowers, 4 Coastal Lighthouses, signposts & 5 Quest NPCs.
import * as THREE from 'three';
import { LIGHTHOUSES, NPC_SPECS, VILLAGES, WATCHTOWERS } from './config.js';
import { addM, basM, box, cone, createNameplateSprite, createSailLatticeTexture, createSignpostTexture, createStoneMasonryTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, PlaneGeometry: Pl, DodecahedronGeometry: Dod, OctahedronGeometry: Oct, CircleGeometry: Circ, PointLight, DoubleSide } = THREE;
const { sin, cos, atan2, hypot, abs, PI } = Math;

export function buildSettlement(scene, ter) {
  const root = new Group(); scene.add(root);
  const wll = stdM(0xf4e8d2, 0.72, { map: createStoneMasonryTexture() }), rS = stdM(0xd65e32, 0.6), rI = stdM(0x267fa8, 0.56);
  const wd = stdM(0x6f4a2d, 0.82), slt = stdM(0x3b4963, 0.52, { metalness: 0.42 }), wG = basM(0xffe48a), wC = basM(0x72f5ff);
  const sS = stdM(0xffffff, 0.56, { map: createSailLatticeTexture(true), side: DoubleSide }), sI = stdM(0xffffff, 0.56, { map: createSailLatticeTexture(false), side: DoubleSide });
  const shM = glowM(0x162235, 0.24), wms = [], npcs = [], flm = [], lbs = [];

  function addCab(x, z, ry, isS, sc = 1) {
    const g = new Group(), b = at(box(6.8, 4.3, 5.4), wll, 0, 2.65, 0, 0, 0, 0, 1.025, true), rf = isS ? rS : rI, wn = isS ? wG : wC;
    g.position.set(x, ter.groundHeight(x, z), z); g.rotation.y = ry; g.scale.setScalar(sc); b.receiveShadow = true; g.add(b);
    addM(g, [[box(7.4, 0.9, 6.2), slt, 0, 0.45], [cone(5.6, 3.1, 4), rf, 0, 6.25, 0, 0, PI / 4, 0, 1.03], [box(2.8, 0.22, 1.8), rf, 0, 3.25, 3.4, 0.25], [box(1.4, 2.4, 0.25), wd, 0, 1.7, 2.75], [sph(0.24, 8, 8), wn, 0.95, 2.75, 3.6], [box(0.9, 2.8, 0.9), slt, 2, 6.4, -1]]);
    for (const sx of [-1.2, 1.2]) g.add(at(cyl(0.1, 0.1, 2.8, 6), wd, sx, 1.8, 4.1));
    for (const sx of [-2.15, 2.15]) addM(g, [[box(1.36, 1.36, 0.22), wd, sx, 2.95, 2.72], [box(1.06, 1.06, 0.26), wn, sx, 2.95, 2.75]]);
    root.add(g);
  }
  function addTent(x, z, ry, isS) {
    const g = new Group(); g.position.set(x, ter.groundHeight(x, z), z); g.rotation.y = ry;
    addM(g, [[cone(3.2, 2.8, 4), isS ? rS : rI, 0, 3.2, 0, 0, PI / 4, 0, 1.03], [box(3.2, 0.9, 1.1), wd, 0, 0.45]]);
    for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) g.add(at(cyl(0.1, 0.1, 2.4, 6), wd, px, 1.2, pz));
    root.add(g);
  }
  function addWM(x, z, ry, isS) {
    const g = new Group(), hb = new Group(); g.position.set(x, ter.groundHeight(x, z), z); g.rotation.y = ry; hb.position.set(0, 15, 2.25);
    addM(g, [[cyl(2.1, 3.6, 16.8, 8), wll, 0, 8.4, 0, 0, 0, 0, 1.025], [cone(2.6, 2.9, 8), isS ? rS : rI, 0, 18, 0, 0, 0, 0, 1.035]]);
    g.add(hb); hb.add(at(cyl(0.72, 0.72, 1.1, 8), wd, 0, 0, 0, PI / 2));
    for (let i = 0; i < 4; i++) { const a = new Group(); a.rotation.z = (i * PI) / 2; addM(a, [[box(0.32, 9.6, 0.22), wd, 0, 4.8], [new Pl(2.25, 7.6), isS ? sS : sI, 1.22, 5.4, 0.06]]); hb.add(a); }
    root.add(g); wms.push({ hb, sp: isS ? 0.68 : -0.74 });
  }
  function addWT(x, z, isS) {
    const g = new Group(); g.position.set(x, ter.groundHeight(x, z), z);
    for (const [px, pz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) g.add(at(cyl(0.24, 0.34, 12.5, 6), wd, px, 6.2, pz));
    addM(g, [[box(5.6, 0.8, 5.6), wd, 0, 11.4, 0, 0, 0, 0, 1.03], [box(5.8, 1.3, 5.8), slt, 0, 12.3], [cone(4.6, 3.2, 4), isS ? rS : rI, 0, 16.4, 0, 0, PI / 4, 0, 1.03], [sph(0.68, 8, 8), isS ? wG : wC, 0, 13.7]]);
    root.add(g);
  }
  function addLH(x, z, isS, h = 32) {
    const g = new Group(), pv = new Group(), bh = (h - 7) / 5, rf = isS ? rS : rI; g.position.set(x, ter.groundHeight(x, z), z); pv.position.y = h + 0.2;
    addM(g, [[cyl(4.2, 6, 5.2, 10), slt, 0, 2.2, 0, 0, 0, 0, 1.025], [cyl(3.1, 2.6, 1.2, 10), slt, 0, h - 2.2], [cyl(2, 2, 3.4, 10), isS ? wG : wC, 0, h + 0.1], [cone(2.6, 3.2, 10), rf, 0, h + 3.2, 0, 0, 0, 0, 1.035]]);
    g.add(pv); for (let i = 0; i < 5; i++) g.add(at(cyl(3.6 - ((i + 1) / 5) * 1.4, 3.6 - (i / 5) * 1.4, bh + 0.15, 10), i % 2 ? rf : wll, 0, 4.4 + (i + 0.5) * bh, 0, 0, 0, 0, 1.025));
    const bm = glowM(isS ? 0xffe08a : 0x76f4ff, 0.042, true); for (const d of [-1, 1]) pv.add(at(cone(2.2, 18, 10, true), bm, d * 10, 0, 0, 0, 0, (d * PI) / 2));
    root.add(g); lbs.push({ pv, sp: isS ? 0.45 : -0.42, ph: x * 0.05 });
  }
  function addFn(x1, z1, x2, z2, n = 3) {
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = ter.groundHeight(x, z); root.add(at(cyl(0.11, 0.14, 1.45, 6), wd, x, y + 0.72, z));
      if (i < n) { const nx = x1 + (x2 - x1) * ((i + 1) / n), nz = z1 + (z2 - z1) * ((i + 1) / n), ny = ter.groundHeight(nx, nz), dx = nx - x, dz = nz - z, l = hypot(dx, dz); for (const h of [0.58, 1.08]) root.add(at(box(0.1, 0.12, l), wd, (x + nx) * 0.5, (y + ny) * 0.5 + h, (z + nz) * 0.5, 0, atan2(dx, dz))); }
    }
  }
  function addFr(x, z) {
    const g = new Group(); g.position.set(x, ter.surfaceHeight(x, z), z);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(at(new Dod(0.3, 0), slt, cos(a) * 0.82, 0.16, sin(a) * 0.82)); }
    const f1 = at(cone(0.44, 1.2, 6), basM(0xff7b1c), 0, 0.68), f2 = at(cone(0.26, 0.82, 6), basM(0xffe066), 0, 0.6), gl = new PointLight(0xff9b36, 1.5, 16);
    gl.position.y = 1.5; g.add(f1, f2, gl); root.add(g); flm.push({ f1, f2, gl });
  }
  function addSg(x, z, ry, t, sub, acc) {
    const g = new Group(), bm = basM(0xffffff, { map: createSignpostTexture(t, sub, acc) }); g.position.set(x, ter.surfaceHeight(x, z), z); g.rotation.y = ry;
    addM(g, [[cyl(0.12, 0.16, 3.2, 6), wd, 0, 1.6], [box(3.4, 1.22, 0.18), [wd, wd, wd, wd, bm, bm], 0, 2.7, 0.22]]); root.add(g);
  }

  addCab(-25, 232, 0.55, true); addCab(-29, 244, 0.88, true); addCab(26, 232, -0.6, false); addWM(-39, 212, 0.35, true); addWM(41, 210, -0.35, false); addWM(-34, 102, 0.25, true); addCab(-26, 108, 0.45, true);
  addFn(-20, 240, -20, 224, 3); addFn(21, 240, 22, 224, 3); addFr(-13.8, 236.5);
  addSg(16.8, 190, -0.34, 'FROSTPINE RIDGE', '244m ↗', '#56f2ff'); addSg(-14.2, 186, 0.34, 'SUNWARD OASIS', '↖ 243m', '#ff9d3b'); addSg(12.2, 104, -0.32, 'PRISM ARCH', '240m →', '#56f2ff');
  for (const v of VILLAGES) { const s = v.zone !== 'night'; addCab(v.x - 9, v.z - 5, 0.45, s, 0.92); addCab(v.x + 8, v.z + 6, -0.75, v.zone === 'seam' ? false : s, 0.88); addCab(v.x - 4, v.z + 11, 1.15, s, 0.82); addTent(v.x + 5, v.z - 8, 0.2, s); addFr(v.x, v.z + 1); }
  for (const wt of WATCHTOWERS) addWT(wt.x, wt.z, wt.zone === 'sun');
  for (const lh of LIGHTHOUSES) addLH(lh.x, lh.z, lh.zone === 'sun', lh.h);

  const sk = stdM(0xf2c8a2, 0.7), qM = basM(0xffdc5e);
  for (const sp of NPC_SPECS) {
    const ny = ter.surfaceHeight(sp.x, sp.z), g = new Group(), cm = stdM(sp.coatColor, 0.52), hm = stdM(sp.hatColor, 0.48), qD = at(new Oct(0.28, 0), qM, 0, 4.35), pl = createNameplateSprite(sp.name, sp.role, sp.zone === 'sun' ? '#ffae52' : '#6cf2ff');
    pl.position.set(0, 3.6, 0); g.position.set(sp.x, ny, sp.z); g.rotation.y = sp.yaw;
    addM(g, [[new Circ(0.9, 16), shM, 0, 0.05, 0, -PI / 2], [cyl(0.24, 0.28, 0.84, 8), slt, 0, 0.42], [cyl(0.36, 0.56, 1.14, 10), cm, 0, 1.34, 0, 0, 0, 0, 1.045], [tor(0.42, 0.09, 6, 14), hm, 0, 1.84, 0, PI / 2], [sph(0.34, 12, 10), sk, 0, 2.2], [cyl(0.78, 0.84, 0.09, 14), hm, 0, 2.42, 0, 0, 0, 0, 1.035], [cone(0.42, 0.54, 12), hm, 0, 2.7], [cyl(0.05, 0.05, 2.2, 6), wd, 0.54, 1.1, 0.1, 0, 0, -0.1]]);
    g.add(qD, pl); root.add(g); npcs.push({ g, by: ny, qD, pl, x: sp.x, z: sp.z });
  }

  return {
    update(dt, el, f) {
      for (const w of wms) w.hb.rotation.z += w.sp * dt;
      for (const l of lbs) l.pv.rotation.y = l.ph + el * l.sp;
      npcs.forEach((n, i) => { n.g.position.y = n.by + abs(sin(el * 2.2 + i)) * 0.06; n.qD.rotation.y += dt * 2; n.qD.position.y = 4.35 + sin(el * 3.2 + i) * 0.16; if (f) n.pl.visible = hypot(n.x - f.x, n.z - f.z) < 48; });
      for (const f of flm) { f.f1.scale.set(1, 0.88 + sin(el * 14) * 0.15, 1); f.f2.scale.set(1, 0.9 + cos(el * 17) * 0.16, 1); f.gl.intensity = 1.4 + sin(el * 11) * 0.3; }
    },
  };
}
