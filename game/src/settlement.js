// Outpost Village Plaza, 3 Roadside Mini-Villages, 4 Watchtowers, 4 Coastal Lighthouses, crisp signposts & 5 Quest NPCs.
import * as THREE from 'three';
import { LIGHTHOUSES, NPC_SPECS, VILLAGES, WATCHTOWERS } from './config.js';
import { basM, box, cone, createNameplateSprite, createSailLatticeTexture, createSignpostTexture, createStoneMasonryTexture, cyl, glowM, meshAt as at, sph, stdM } from './textures.js';

const { Group, PlaneGeometry: Pl, DodecahedronGeometry: Dod, OctahedronGeometry: Oct, CircleGeometry: Circ, PointLight, DoubleSide } = THREE;
const { sin, cos, atan2, hypot, abs, PI } = Math;

export function buildSettlement(scene, terrain) {
  const root = new Group(); scene.add(root);
  const wall = stdM(0xf4e8d2, 0.72, { map: createStoneMasonryTexture() }), roofSun = stdM(0xd65e32, 0.6), roofIce = stdM(0x267fa8, 0.56);
  const wood = stdM(0x6f4a2d, 0.82), slate = stdM(0x3b4963, 0.52, { metalness: 0.42 }), winG = basM(0xffe48a), winC = basM(0x72f5ff);
  const sailSun = stdM(0xffffff, 0.56, { map: createSailLatticeTexture(true), side: DoubleSide }), sailIce = stdM(0xffffff, 0.56, { map: createSailLatticeTexture(false), side: DoubleSide });
  const shMat = glowM(0x162235, 0.28), windmills = [], npcMeshes = [], flames = [], lightBeams = [];

  function addCabin(x, z, ry, isSun, sc = 1) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = ry; g.scale.setScalar(sc);
    const body = at(box(6.8, 4.3, 5.4), wall, 0, 2.65, 0, 0, 0, 0, 1.025, true); body.receiveShadow = true;
    const roof = isSun ? roofSun : roofIce, win = isSun ? winG : winC;
    g.add(at(box(7.4, 0.9, 6.2), slate, 0, 0.45), body, at(cone(5.6, 3.1, 4), roof, 0, 6.25, 0, 0, PI / 4, 0, 1.03), at(box(2.8, 0.22, 1.8), roof, 0, 3.25, 3.4, 0.25), at(box(1.4, 2.4, 0.25), wood, 0, 1.7, 2.75), at(sph(0.24, 8, 8), win, 0.95, 2.75, 3.6), at(box(0.9, 2.8, 0.9), slate, 2, 6.4, -1));
    for (const sx of [-1.2, 1.2]) g.add(at(cyl(0.1, 0.1, 2.8, 6), wood, sx, 1.8, 4.1));
    for (const sx of [-2.15, 2.15]) g.add(at(box(1.36, 1.36, 0.22), wood, sx, 2.95, 2.72), at(box(1.06, 1.06, 0.26), win, sx, 2.95, 2.75));
    root.add(g);
  }

  function addTent(x, z, ry, isSun) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = ry;
    g.add(at(cone(3.2, 2.8, 4), isSun ? roofSun : roofIce, 0, 3.2, 0, 0, PI / 4, 0, 1.03), at(box(3.2, 0.9, 1.1), wood, 0, 0.45));
    for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) g.add(at(cyl(0.1, 0.1, 2.4, 6), wood, px, 1.2, pz));
    root.add(g);
  }

  function addWindmill(x, z, ry, isSun) {
    const g = new Group(), hub = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = ry; hub.position.set(0, 15, 2.25);
    g.add(at(cyl(2.1, 3.6, 16.8, 8), wall, 0, 8.4, 0, 0, 0, 0, 1.025), at(cone(2.6, 2.9, 8), isSun ? roofSun : roofIce, 0, 18, 0, 0, 0, 0, 1.035), hub);
    hub.add(at(cyl(0.72, 0.72, 1.1, 8), wood, 0, 0, 0, PI / 2));
    for (let i = 0; i < 4; i++) { const arm = new Group(); arm.rotation.z = (i * PI) / 2; arm.add(at(box(0.32, 9.6, 0.22), wood, 0, 4.8), at(new Pl(2.25, 7.6), isSun ? sailSun : sailIce, 1.22, 5.4, 0.06)); hub.add(arm); }
    root.add(g); windmills.push({ hub, speed: isSun ? 0.68 : -0.74 });
  }

  function addWatchtower(x, z, isSun) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z);
    for (const [px, pz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) g.add(at(cyl(0.24, 0.34, 12.5, 6), wood, px, 6.2, pz));
    g.add(at(box(5.6, 0.8, 5.6), wood, 0, 11.4, 0, 0, 0, 0, 1.03), at(box(5.8, 1.3, 5.8), slate, 0, 12.3), at(cone(4.6, 3.2, 4), isSun ? roofSun : roofIce, 0, 16.4, 0, 0, PI / 4, 0, 1.03), at(sph(0.68, 8, 8), isSun ? winG : winC, 0, 13.7));
    root.add(g);
  }

  function addLighthouse(x, z, isSun, h = 32) {
    const g = new Group(), pivot = new Group(), bh = (h - 7) / 5, roof = isSun ? roofSun : roofIce;
    g.position.set(x, terrain.groundHeight(x, z), z); pivot.position.y = h + 0.2;
    g.add(at(cyl(4, 5.4, 4.5, 10), slate, 0, 2.2, 0, 0, 0, 0, 1.025), at(cyl(3.1, 2.6, 1.2, 10), slate, 0, h - 2.2), at(cyl(2, 2, 3.4, 10), isSun ? winG : winC, 0, h + 0.1), at(cone(2.6, 3.2, 10), roof, 0, h + 3.2, 0, 0, 0, 0, 1.035), pivot);
    for (let i = 0; i < 5; i++) g.add(at(cyl(3.6 - ((i + 1) / 5) * 1.4, 3.6 - (i / 5) * 1.4, bh + 0.15, 10), i % 2 ? roof : wall, 0, 4.4 + (i + 0.5) * bh, 0, 0, 0, 0, 1.025));
    const bMat = glowM(isSun ? 0xffe08a : 0x76f4ff, 0.075, true);
    for (const dir of [-1, 1]) pivot.add(at(cone(3, 22, 10, true), bMat, dir * 12, 0, 0, 0, 0, (dir * PI) / 2));
    root.add(g); lightBeams.push({ pivot, speed: isSun ? 0.45 : -0.42, ph: x * 0.05 });
  }

  function addFence(x1, z1, x2, z2, segs = 3) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = terrain.groundHeight(x, z);
      root.add(at(cyl(0.11, 0.14, 1.45, 6), wood, x, y + 0.72, z));
      if (i < segs) {
        const nx = x1 + (x2 - x1) * ((i + 1) / segs), nz = z1 + (z2 - z1) * ((i + 1) / segs), ny = terrain.groundHeight(nx, nz), dx = nx - x, dz = nz - z, len = hypot(dx, dz);
        for (const ho of [0.58, 1.08]) root.add(at(box(0.1, 0.12, len), wood, (x + nx) * 0.5, (y + ny) * 0.5 + ho, (z + nz) * 0.5, 0, atan2(dx, dz)));
      }
    }
  }

  function addCampfire(x, z) {
    const g = new Group(); g.position.set(x, terrain.surfaceHeight(x, z), z);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(at(new Dod(0.3, 0), slate, cos(a) * 0.82, 0.16, sin(a) * 0.82)); }
    const f1 = at(cone(0.44, 1.2, 6), basM(0xff7b1c), 0, 0.68), f2 = at(cone(0.26, 0.82, 6), basM(0xffe066), 0, 0.6), glow = new PointLight(0xff9b36, 1.5, 16);
    glow.position.y = 1.5; g.add(f1, f2, glow); root.add(g); flames.push({ f1, f2, glow });
  }

  function addSignpost(x, z, ry, title, sub, acc) {
    const g = new Group(), bm = basM(0xffffff, { map: createSignpostTexture(title, sub, acc) });
    g.position.set(x, terrain.surfaceHeight(x, z), z); g.rotation.y = ry;
    g.add(at(cyl(0.12, 0.16, 3.2, 6), wood, 0, 1.6), at(box(3.4, 1.22, 0.18), [wood, wood, wood, wood, bm, bm], 0, 2.7, 0.22));
    root.add(g);
  }

  addCabin(-25, 232, 0.55, true); addCabin(-29, 244, 0.88, true); addCabin(26, 232, -0.6, false);
  addWindmill(-39, 212, 0.35, true); addWindmill(41, 210, -0.35, false); addWindmill(-34, 102, 0.25, true); addCabin(-26, 108, 0.45, true);
  addFence(-20, 240, -20, 224, 3); addFence(21, 240, 22, 224, 3); addCampfire(-13.8, 236.5);
  addSignpost(15.6, 189, -0.34, 'FROSTPINE RIDGE', '244m ↗', '#56f2ff');
  addSignpost(-13.6, 186, 0.34, 'SUNWARD OASIS', '↖ 243m', '#ff9d3b');
  addSignpost(12.2, 104, -0.32, 'PRISM ARCH', '240m →', '#56f2ff');

  for (const v of VILLAGES) {
    const s = v.zone !== 'night';
    addCabin(v.x - 9, v.z - 5, 0.45, s, 0.92); addCabin(v.x + 8, v.z + 6, -0.75, v.zone === 'seam' ? false : s, 0.88);
    addCabin(v.x - 4, v.z + 11, 1.15, s, 0.82); addTent(v.x + 5, v.z - 8, 0.2, s); addCampfire(v.x, v.z + 1);
  }
  for (const wt of WATCHTOWERS) addWatchtower(wt.x, wt.z, wt.zone === 'sun');
  for (const lh of LIGHTHOUSES) addLighthouse(lh.x, lh.z, lh.zone === 'sun', lh.h);

  const skin = stdM(0xf2c8a2, 0.7), qMat = basM(0xffdc5e);
  for (const sp of NPC_SPECS) {
    const ny = terrain.surfaceHeight(sp.x, sp.z), g = new Group(); g.position.set(sp.x, ny, sp.z); g.rotation.y = sp.yaw;
    const cm = stdM(sp.coatColor, 0.56), hm = stdM(sp.hatColor, 0.5), qDiam = at(new Oct(0.3, 0), qMat, 0, 4.35);
    const plate = createNameplateSprite(sp.name, sp.role, sp.zone === 'sun' ? '#ffae52' : '#6cf2ff'); plate.position.set(0, 3.6, 0);
    g.add(at(new Circ(0.95, 16), shMat, 0, 0.05, 0, -PI / 2), at(cyl(0.28, 0.32, 0.84, 8), slate, 0, 0.42), at(cyl(0.38, 0.56, 1.18, 8), cm, 0, 1.34, 0, 0, 0, 0, 1.055), at(sph(0.35, 10, 10), skin, 0, 2.18), at(cyl(0.78, 0.84, 0.1, 12), hm, 0, 2.4, 0, 0, 0, 0, 1.04), at(cone(0.42, 0.56, 10), hm, 0, 2.68), at(cyl(0.05, 0.05, 2.2, 6), wood, 0.54, 1.1, 0.1, 0, 0, -0.1), qDiam, plate);
    root.add(g); npcMeshes.push({ group: g, baseY: ny, qDiam });
  }

  return {
    update(dt, elapsed) {
      for (const wm of windmills) wm.hub.rotation.z += wm.speed * dt;
      for (const lb of lightBeams) lb.pivot.rotation.y = lb.ph + elapsed * lb.speed;
      npcMeshes.forEach((n, i) => { n.group.position.y = n.baseY + abs(sin(elapsed * 2.2 + i)) * 0.06; n.qDiam.rotation.y += dt * 2; n.qDiam.position.y = 4.35 + sin(elapsed * 3.2 + i) * 0.16; });
      for (const f of flames) { f.f1.scale.set(1, 0.88 + sin(elapsed * 14) * 0.15, 1); f.f2.scale.set(1, 0.9 + cos(elapsed * 17) * 0.16, 1); f.glow.intensity = 1.4 + sin(elapsed * 11) * 0.3; }
    },
  };
}
