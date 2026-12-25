// Living creatures & dynamic motion: V-formation bird flocks, Sunward desert foxes, Nightward snow-hares & frost-fawns,
// vibrant vertex-waving expedition cloth banners & overhead festive pennant garlands.
import * as THREE from 'three';
import { addToonOutline } from './textures.js';

const { Group, Mesh, BoxGeometry: Box, CylinderGeometry: Cyl, ConeGeometry: Con, SphereGeometry: Sph, PlaneGeometry: Pln, BufferGeometry: BG, Line, LineBasicMaterial: LM, MeshStandardMaterial: SM, MeshBasicMaterial: BM, DoubleSide: DS, Vector3: V3, CanvasTexture } = THREE;
const { PI, sin, cos, abs, atan2, ceil, sign } = Math;
const Mk = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, out = 0) => { const s = new Mesh(g, m); s.position.set(x, y, z); if (rx || ry || rz) s.rotation.set(rx, ry, rz); if (out) addToonOutline(s, out); return s; };

function makeBannerTex(isSun) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const ctx = c.getContext('2d');
  ctx.fillStyle = isSun ? '#f06224' : '#169ec9'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = isSun ? '#ffe066' : '#8ef7ff'; ctx.fillRect(0, 0, 128, 11); ctx.fillRect(0, 53, 128, 11);
  ctx.beginPath(); ctx.arc(44, 32, 14, 0, 6.283); ctx.fill();
  ctx.fillStyle = isSun ? '#fff8df' : '#0b2238'; ctx.beginPath(); ctx.arc(44, 32, 6.5, 0, 6.283); ctx.fill();
  const t = new CanvasTexture(c); t.needsUpdate = true; return t;
}

export function buildCreaturesAndBanners(scene, terrain) {
  const root = new Group(); scene.add(root);
  const sBM = new BM({ color: 0xffb83d, side: DS }), sTM = new BM({ color: 0x261510, side: DS }), iBM = new BM({ color: 0xf4fcff, side: DS }), iTM = new BM({ color: 0x0e3d5c, side: DS });
  const wGeo = new BG().setFromPoints([new V3(0, 0, 0.7), new V3(2.1, 0.15, -0.25), new V3(0, 0, -0.55)]);
  const tipG = new BG().setFromPoints([new V3(1.5, 0.1, 0.1), new V3(2.8, 0.2, -0.45), new V3(1.5, 0.08, -0.4)]);

  const birdGroups = [[-16, 174, 41.5, 11, 9, 0.36, 0.8, 7, 1], [19, 168, 43, 11, 9, -0.34, 2.3, 7, 0], [-32, 62, 58, 34, 28, 0.28, 0.4, 7, 1], [44, 26, 66, 38, 32, -0.26, 1.9, 7, 0]].map(([cx, cz, y, rx, rz, spd, a0, count, sun]) => {
    const fg = new Group(), bm = sun ? sBM : iBM, tm = sun ? sTM : iTM, members = []; root.add(fg);
    for (let i = 0; i < count; i++) {
      const b = new Group(), lw = new Group(), rw = new Group();
      lw.add(new Mesh(wGeo, bm), new Mesh(tipG, tm)); rw.add(new Mesh(wGeo, bm), new Mesh(tipG, tm)); rw.scale.x = -1;
      b.add(Mk(new Con(0.32, 1.8, 5), bm, 0, 0, 0, PI / 2), lw, rw);
      const rk = ceil(i / 2), sd = i ? (i % 2 ? -1 : 1) : 0; b.position.set(sd * rk * 3.1, (rk % 2) * 0.7 - rk * 0.25, -rk * 2.5);
      fg.add(b); members.push({ lw, rw, ph: i * 0.65 });
    }
    return { fg, f: { cx, cz, y, rx, rz, spd, a0 }, members };
  });

  const foxFur = new SM({ color: 0xeb6c25, roughness: 0.62 }), cream = new SM({ color: 0xfff3de, roughness: 0.7 }), darkM = new SM({ color: 0x1c2230, roughness: 0.5 });
  const hareFur = new SM({ color: 0xf4fbff, roughness: 0.55 }), iceT = new SM({ color: 0x62f2ff, emissive: 0x157ca3, emissiveIntensity: 0.45, roughness: 0.3 }), critters = [];

  function addFox(hx, hz, yaw, roam = 2.6, sc = 1.08) {
    const g = new Group(), body = new Group(), tail = new Group(); g.add(body); tail.position.set(0, 0.68, -0.58);
    tail.add(Mk(new Con(0.24, 0.95, 6), foxFur, 0, 0.22, -0.36, -1.05, 0, 0, 1.07), Mk(new Sph(0.2, 6, 6), cream, 0, 0.44, -0.74));
    body.add(Mk(new Box(0.62, 0.52, 1.18), foxFur, 0, 0.58, 0, 0, 0, 0, 1.07), Mk(new Box(0.54, 0.36, 0.42), cream, 0, 0.5, 0.44),
      Mk(new Box(0.52, 0.46, 0.56), foxFur, 0, 0.96, 0.66, 0, 0, 0, 1.08), Mk(new Con(0.18, 0.38, 5), cream, 0, 0.88, 1.06, PI / 2), Mk(new Sph(0.07, 6, 6), darkM, 0, 0.88, 1.24), tail);
    for (const sx of [-0.22, 0.22]) body.add(Mk(new Con(0.15, 0.46, 4), foxFur, sx, 1.32, 0.62, 0, 0, -sx * 0.9, 1.08));
    const legs = [[-0.2, 0.38], [0.2, 0.38], [-0.2, -0.38], [0.2, -0.38]].map(([lx, lz]) => { const l = Mk(new Cyl(0.08, 0.07, 0.44, 6), darkM, lx, 0.22, lz); body.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    critters.push({ g, body, tail, legs, hx, hz, roam, spd: 0.72 + (critters.length % 3) * 0.16, ph: critters.length * 1.3, kind: 'fox' });
  }
  function addSnow(hx, hz, yaw, fawn = false, roam = 2.4, sc = 1.15) {
    const g = new Group(), body = new Group(); g.add(body);
    const torso = Mk(new Sph(fawn ? 0.44 : 0.42, 10, 8), hareFur, 0, fawn ? 0.88 : 0.46, 0, 0, 0, 0, 1.08); torso.scale.set(0.88, fawn ? 0.92 : 0.85, fawn ? 1.55 : 1.28);
    const tail = Mk(new Sph(0.18, 8, 8), iceT, 0, fawn ? 0.96 : 0.42, fawn ? -0.66 : -0.52);
    body.add(torso, Mk(new Sph(0.29, 10, 8), hareFur, 0, fawn ? 1.38 : 0.78, fawn ? 0.62 : 0.44, 0, 0, 0, 1.08), tail);
    for (const sx of [-0.14, 0.14]) body.add(Mk(new Cyl(0.055, 0.08, fawn ? 0.38 : 0.6, 6), fawn ? iceT : hareFur, sx * (fawn ? 1.4 : 1), fawn ? 1.72 : 1.2, fawn ? 0.58 : 0.38, 0, 0, -sx * 1.4, 1.08));
    const legs = [[-0.18, 0.28], [0.18, 0.28], [-0.18, -0.28], [0.18, -0.28]].map(([lx, lz]) => { const l = Mk(new Cyl(0.065, 0.055, fawn ? 0.68 : 0.34, 6), fawn ? iceT : hareFur, lx, fawn ? 0.34 : 0.17, lz); body.add(l); return l; });
    g.scale.setScalar(sc); g.position.set(hx, terrain.surfaceHeight(hx, hz), hz); g.rotation.y = yaw; root.add(g);
    critters.push({ g, body, tail, legs, hx, hz, roam, spd: 0.85 + (critters.length % 3) * 0.18, ph: critters.length * 1.7, kind: fawn ? 'fawn' : 'hare' });
  }

  addFox(-6.6, 224.2, 0.85, 1.2, 1.18); addFox(-13.4, 214.2, 0.42, 1.8, 1.12);
  addSnow(8.2, 228.8, -0.95, false, 1.1, 1.32); addSnow(12.2, 215.2, -0.55, true, 1.5, 1.22);
  for (const [fx, fz] of [[-86, 148], [-98, 162], [-66, 152], [-42, 174], [-22, 114], [-110, 128], [-34, -142]]) addFox(fx, fz, 0.6, 3.2, 1.1);
  for (const [hx, hz, f] of [[96, 142, 1], [108, 130, 0], [74, 134, 0], [40, 166, 1], [24, 118, 0], [116, 98, 1], [18, -140, 0]]) addSnow(hx, hz, -0.8, Boolean(f), 3.2, 1.12);

  const poleM = new SM({ color: 0x5c3c24, roughness: 0.82 }), goldC = new SM({ color: 0xffcf52, metalness: 0.75, roughness: 0.25 });
  const sunFM = new BM({ map: makeBannerTex(true), side: DS }), iceFM = new BM({ map: makeBannerTex(false), side: DS }), banners = [];
  for (const [x, z, s, h, yaw] of [[-13.8, 222.5, 1, 9.2, 0.18], [14.8, 222, 0, 9.2, 2.95], [-10.8, 204, 1, 8.8, 0.22], [12.2, 203, 0, 8.8, 2.9], [-92, 158, 1, 9, 0.3], [102, 140, 0, 9, 2.7], [-12.5, 96, 1, 8.6, 0.25], [15.5, 96, 0, 8.6, 2.8]]) {
    const g = new Group(), fg = new Pln(3.5, 1.7, 8, 2); g.position.set(x, terrain.surfaceHeight(x, z), z); fg.translate(1.75, 0, 0);
    g.add(Mk(new Cyl(0.14, 0.22, h, 8), poleM, 0, h * 0.5), Mk(new Sph(0.32, 8, 8), goldC, 0, h + 0.15), Mk(fg, s ? sunFM : iceFM, 0, h - 1.15, 0, 0, yaw));
    root.add(g); banners.push({ geo: fg, baseX: Array.from(fg.attributes.position.array), ph: x * 0.2 + z * 0.1 });
  }

  const pennants = [], pMats = [0xff8c2b, 0xffd659, 0x4ef2ff, 0xf7f2e8].map((c) => new BM({ color: c, side: DS }));
  const triG = new BG().setFromPoints([new V3(-0.48, 0, 0), new V3(0.48, 0, 0), new V3(0, -1.15, 0)]), ropeM = new LM({ color: 0x3b2d22 });
  for (const [x1, z1, x2, z2, h] of [[-13.8, 222.5, 14.8, 222, 8.5], [-10.8, 204, 12.2, 203, 8.1], [-104, 152, -88, 160, 7.6], [96, 134, 112, 144, 7.6]]) {
    const y1 = terrain.surfaceHeight(x1, z1) + h, y2 = terrain.surfaceHeight(x2, z2) + h, pts = [], yaw = atan2(x2 - x1, z2 - z1) + PI / 2;
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new V3(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - sin(t * PI) * 1.45, z1 + (z2 - z1) * t)); }
    root.add(new Line(new BG().setFromPoints(pts), ropeM));
    for (let i = 1; i < 12; i++) { const m = Mk(triG, pMats[i % 4], pts[i].x, pts[i].y, pts[i].z, 0, yaw); root.add(m); pennants.push({ mesh: m, ph: i * 0.55 + x1 * 0.1 }); }
  }

  return {
    update(dt, elapsed) {
      for (const { fg, f, members } of birdGroups) {
        const a = f.a0 + elapsed * f.spd;
        fg.position.set(f.cx + cos(a) * f.rx, f.y + sin(elapsed * 1.1 + f.a0) * 1.8, f.cz + sin(a) * f.rz);
        fg.rotation.y = atan2(-sin(a) * f.rx * sign(f.spd), cos(a) * f.rz * sign(f.spd));
        for (const m of members) { const fl = sin(elapsed * 8.5 + m.ph) * 0.58; m.lw.rotation.z = fl; m.rw.rotation.z = -fl; }
      }
      for (const c of critters) {
        const t = elapsed * c.spd + c.ph, nx = c.hx + cos(t) * c.roam, nz = c.hz + sin(t * 1.15) * c.roam * 0.72;
        c.g.position.set(nx, terrain.surfaceHeight(nx, nz), nz); c.g.rotation.y = atan2(-sin(t) * c.roam, cos(t * 1.15) * c.roam * 0.83);
        c.body.position.y = abs(sin(elapsed * (c.kind === 'hare' ? 7.5 : 5.6) + c.ph)) * (c.kind === 'hare' ? 0.38 : 0.16);
        if (c.tail) c.tail.rotation.y = sin(elapsed * 8 + c.ph) * 0.35;
        c.legs.forEach((lg, idx) => { lg.rotation.x = sin(elapsed * 7 + c.ph + (idx < 2 ? 0 : PI)) * 0.45; });
      }
      for (const b of banners) {
        const pos = b.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = b.baseX[i * 3]; pos.setZ(i, sin(elapsed * 6.8 - x * 2.3 + b.ph) * (x / 3.5) * 0.48); }
        pos.needsUpdate = true;
      }
      for (const p of pennants) p.mesh.rotation.x = 0.25 + sin(elapsed * 7.2 + p.ph) * 0.38;
    },
  };
}
