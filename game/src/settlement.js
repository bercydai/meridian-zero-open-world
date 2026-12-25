// Outpost Village, 3 Roadside Mini-Villages, 4 Watchtower Outposts, 4 Rotating-Beam Lighthouses & 5 Quest NPCs.
import * as THREE from 'three';
import { LIGHTHOUSES, NPC_SPECS, VILLAGES, WATCHTOWERS } from './config.js';
import { addToonOutline, createNameplateSprite, createSailLatticeTexture, createSignpostTexture, createStoneMasonryTexture } from './textures.js';

const { Group, Mesh, BoxGeometry: Box, CylinderGeometry: Cyl, ConeGeometry: Con, SphereGeometry: Sph, PlaneGeometry: Pln, OctahedronGeometry: Oct, DodecahedronGeometry: Dod, MeshStandardMaterial: SM, MeshBasicMaterial: BM, DoubleSide: DS, AdditiveBlending: AB, PointLight } = THREE;
const { PI, sin, cos, abs, atan2, hypot } = Math;
const Mk = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, out = 0) => { const s = new Mesh(g, m); s.position.set(x, y, z); if (rx || ry || rz) s.rotation.set(rx, ry, rz); if (out) addToonOutline(s, out); return s; };

export function buildSettlement(scene, terrain) {
  const root = new Group(); scene.add(root);
  const stoneTex = createStoneMasonryTexture();
  const wall = new SM({ color: 0xf4e8d2, map: stoneTex, roughness: 0.72 }), rSun = new SM({ color: 0xd95f34, roughness: 0.58 }), rIce = new SM({ color: 0x2682ab, roughness: 0.54 });
  const wood = new SM({ color: 0x6f492b, roughness: 0.8 }), slate = new SM({ color: 0x3b4963, roughness: 0.5, metalness: 0.45 });
  const winG = new BM({ color: 0xffe48a }), winC = new BM({ color: 0x72f5ff });
  const sailSun = new SM({ map: createSailLatticeTexture(true), side: DS, roughness: 0.55 }), sailIce = new SM({ map: createSailLatticeTexture(false), side: DS, roughness: 0.55 });
  const windmills = [], npcMeshes = [], flames = [], lightBeams = [];

  function addCabin(x, z, rotY, isSun, sc = 1) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = rotY; g.scale.setScalar(sc);
    const body = Mk(new Box(6.8, 4.3, 5.4), wall, 0, 2.65, 0, 0, 0, 0, 1.025); body.castShadow = body.receiveShadow = true;
    g.add(Mk(new Box(7.4, 0.9, 6.2), slate, 0, 0.45), body, Mk(new Con(5.6, 3.1, 4), isSun ? rSun : rIce, 0, 6.25, 0, 0, PI / 4, 0, 1.03),
      Mk(new Box(2.8, 0.22, 1.8), isSun ? rSun : rIce, 0, 3.25, 3.4, 0.25), Mk(new Box(1.4, 2.4, 0.25), wood, 0, 1.7, 2.75),
      Mk(new Sph(0.24, 8, 8), isSun ? winG : winC, 0.95, 2.75, 3.6), Mk(new Box(0.9, 2.8, 0.9), slate, 2, 6.4, -1));
    for (const sx of [-1.2, 1.2]) g.add(Mk(new Cyl(0.1, 0.1, 2.8, 6), wood, sx, 1.8, 4.1));
    for (const sx of [-2.15, 2.15]) g.add(Mk(new Box(1.36, 1.36, 0.22), wood, sx, 2.95, 2.72), Mk(new Box(1.06, 1.06, 0.26), isSun ? winG : winC, sx, 2.95, 2.75));
    root.add(g);
  }
  function addTent(x, z, rotY, isSun) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = rotY;
    g.add(Mk(new Con(3.2, 2.8, 4), isSun ? rSun : rIce, 0, 3.2, 0, 0, PI / 4, 0, 1.03), Mk(new Box(3.2, 0.9, 1.1), wood, 0, 0.45));
    for (const [px, pz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) g.add(Mk(new Cyl(0.1, 0.1, 2.4, 6), wood, px, 1.2, pz));
    root.add(g);
  }
  function addWindmill(x, z, rotY, isSun) {
    const g = new Group(), hub = new Group(); g.position.set(x, terrain.groundHeight(x, z), z); g.rotation.y = rotY; hub.position.set(0, 15, 2.25);
    g.add(Mk(new Cyl(2.1, 3.6, 16.8, 8), wall, 0, 8.4, 0, 0, 0, 0, 1.025), Mk(new Con(2.6, 2.9, 8), isSun ? rSun : rIce, 0, 18, 0, 0, 0, 0, 1.04), hub);
    hub.add(Mk(new Cyl(0.72, 0.72, 1.1, 8), wood, 0, 0, 0, PI / 2));
    for (let i = 0; i < 4; i++) { const arm = new Group(); arm.rotation.z = (i * PI) / 2; arm.add(Mk(new Box(0.32, 9.6, 0.22), wood, 0, 4.8), Mk(new Pln(2.25, 7.6), isSun ? sailSun : sailIce, 1.22, 5.4, 0.06)); hub.add(arm); }
    root.add(g); windmills.push({ hub, speed: isSun ? 0.72 : -0.78 });
  }
  function addWatchtower(x, z, isSun) {
    const g = new Group(); g.position.set(x, terrain.groundHeight(x, z), z);
    for (const [px, pz] of [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]]) g.add(Mk(new Cyl(0.24, 0.34, 12.5, 6), wood, px, 6.2, pz));
    g.add(Mk(new Box(5.6, 0.8, 5.6), wood, 0, 11.4, 0, 0, 0, 0, 1.03), Mk(new Box(5.8, 1.3, 5.8), slate, 0, 12.3), Mk(new Con(4.6, 3.2, 4), isSun ? rSun : rIce, 0, 16.4, 0, 0, PI / 4, 0, 1.03), Mk(new Sph(0.72, 8, 8), isSun ? winG : winC, 0, 13.7));
    root.add(g);
  }
  function addLighthouse(x, z, isSun, h = 31) {
    const g = new Group(), pivot = new Group(), bh = (h - 7) / 5; g.position.set(x, terrain.groundHeight(x, z), z); pivot.position.y = h + 0.2;
    g.add(Mk(new Cyl(4.2, 5.6, 4.5, 10), slate, 0, 2.2, 0, 0, 0, 0, 1.03), Mk(new Cyl(3.2, 2.7, 1.2, 10), slate, 0, h - 2.2),
      Mk(new Cyl(2.1, 2.1, 3.4, 10), isSun ? winG : winC, 0, h + 0.1), Mk(new Con(2.7, 3.2, 10), isSun ? rSun : rIce, 0, h + 3.2, 0, 0, 0, 0, 1.04), pivot);
    for (let i = 0; i < 5; i++) g.add(Mk(new Cyl(3.8 - ((i + 1) / 5) * 1.45, 3.8 - (i / 5) * 1.45, bh + 0.15, 10), i % 2 ? (isSun ? rSun : rIce) : wall, 0, 4.4 + (i + 0.5) * bh, 0, 0, 0, 0, 1.025));
    const bMat = new BM({ color: isSun ? 0xffdc78 : 0x62f6ff, transparent: true, opacity: 0.22, side: DS, depthWrite: false, blending: AB });
    for (const dir of [-1, 1]) pivot.add(Mk(new Con(8.5, 68, 12, 1, true), bMat, dir * 35, 0, 0, 0, 0, dir * PI / 2));
    root.add(g); lightBeams.push({ pivot, speed: isSun ? 0.52 : -0.48, ph: x * 0.05 });
  }
  function addFence(x1, z1, x2, z2, segs = 3) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = terrain.groundHeight(x, z); root.add(Mk(new Cyl(0.11, 0.14, 1.45, 6), wood, x, y + 0.72, z));
      if (i < segs) { const nx = x1 + (x2 - x1) * ((i + 1) / segs), nz = z1 + (z2 - z1) * ((i + 1) / segs), ny = terrain.groundHeight(nx, nz), dx = nx - x, dz = nz - z, len = hypot(dx, dz); for (const ho of [0.58, 1.08]) root.add(Mk(new Box(0.1, 0.12, len), wood, (x + nx) * 0.5, (y + ny) * 0.5 + ho, (z + nz) * 0.5, 0, atan2(dx, dz))); }
    }
  }
  function addCampfire(x, z) {
    const g = new Group(); g.position.set(x, terrain.surfaceHeight(x, z), z);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(Mk(new Dod(0.32, 0), slate, cos(a) * 0.85, 0.18, sin(a) * 0.85)); }
    const f1 = Mk(new Con(0.46, 1.25, 6), new BM({ color: 0xff7b1c }), 0, 0.72), f2 = Mk(new Con(0.28, 0.85, 6), new BM({ color: 0xffe066 }), 0, 0.62);
    const glow = new PointLight(0xff9b36, 1.7, 18); glow.position.y = 1.6; g.add(f1, f2, glow); root.add(g); flames.push({ f1, f2, glow });
  }
  function addSignpost(x, z, rotY, title, sub, accent) {
    const g = new Group(), bm = new BM({ map: createSignpostTexture(title, sub, accent) }); g.position.set(x, terrain.surfaceHeight(x, z), z); g.rotation.y = rotY;
    g.add(Mk(new Cyl(0.14, 0.18, 3.3, 6), wood, 0, 1.65), Mk(new Box(3.4, 1.28, 0.18), [wood, wood, wood, wood, bm, bm], 0, 2.75)); root.add(g);
  }

  addCabin(-20.5, 214, 0.55, true); addCabin(-26.5, 226, 0.85, true); addCabin(22.5, 212, -0.62, false);
  addWindmill(-31, 194, 0.35, true); addWindmill(33, 192, -0.35, false); addWindmill(-28, 102, 0.25, true); addCabin(-21, 108, 0.45, true);
  addFence(-16, 224, -16, 208, 3); addFence(17.5, 224, 18.5, 206, 3); addCampfire(-9.2, 223.2);
  addSignpost(11.8, 210, -0.28, 'VIADUCT BRIDGE', '180m ↑', '#ffd262'); addSignpost(-11.2, 209, 0.25, 'OASIS HAMLET', '← 110m', '#ff9d3b'); addSignpost(11.4, 104, -0.32, 'PRISM ARCH', '240m →', '#56f2ff');

  for (const v of VILLAGES) { const s = v.zone !== 'night'; addCabin(v.x - 9, v.z - 5, 0.45, s, 0.92); addCabin(v.x + 8, v.z + 6, -0.75, v.zone === 'seam' ? false : s, 0.88); addCabin(v.x - 4, v.z + 11, 1.15, s, 0.82); addTent(v.x + 5, v.z - 8, 0.2, s); addCampfire(v.x, v.z + 1); }
  for (const wt of WATCHTOWERS) addWatchtower(wt.x, wt.z, wt.zone === 'sun');
  for (const lh of LIGHTHOUSES) addLighthouse(lh.x, lh.z, lh.zone === 'sun', lh.h);

  const skin = new SM({ color: 0xf2c8a2, roughness: 0.7 }), qMat = new BM({ color: 0xffdc5e });
  for (const spec of NPC_SPECS) {
    const ny = terrain.surfaceHeight(spec.x, spec.z), g = new Group(); g.position.set(spec.x, ny, spec.z); g.rotation.y = spec.yaw;
    const cm = new SM({ color: spec.coatColor, roughness: 0.55 }), hm = new SM({ color: spec.hatColor, roughness: 0.5 });
    const qDiam = Mk(new Oct(0.32, 0), qMat, 0, 4.45), plate = createNameplateSprite(spec.name, spec.role, spec.zone === 'sun' ? '#ffae52' : '#6cf2ff'); plate.position.set(0, 3.65, 0);
    g.add(Mk(new Cyl(0.28, 0.32, 0.84, 8), slate, 0, 0.42), Mk(new Cyl(0.38, 0.56, 1.18, 8), cm, 0, 1.34, 0, 0, 0, 0, 1.06),
      Mk(new Sph(0.35, 10, 10), skin, 0, 2.18), Mk(new Cyl(0.78, 0.84, 0.1, 12), hm, 0, 2.4, 0, 0, 0, 0, 1.04),
      Mk(new Con(0.42, 0.56, 10), hm, 0, 2.68), Mk(new Cyl(0.05, 0.05, 2.2, 6), wood, 0.54, 1.1, 0.1, 0, 0, -0.1), qDiam, plate);
    root.add(g); npcMeshes.push({ group: g, baseY: ny, qDiam });
  }

  return {
    update(dt, elapsed) {
      for (const wm of windmills) wm.hub.rotation.z += wm.speed * dt;
      for (const lb of lightBeams) lb.pivot.rotation.y = lb.ph + elapsed * lb.speed;
      npcMeshes.forEach((n, i) => { n.group.position.y = n.baseY + abs(sin(elapsed * 2.2 + i)) * 0.07; n.qDiam.rotation.y += dt * 2.2; n.qDiam.position.y = 4.45 + sin(elapsed * 3.4 + i) * 0.18; });
      for (const f of flames) { f.f1.scale.set(1, 0.88 + sin(elapsed * 14) * 0.16, 1); f.f2.scale.set(1, 0.9 + cos(elapsed * 17) * 0.18, 1); f.glow.intensity = 1.5 + sin(elapsed * 11) * 0.35; }
    },
  };
}
