// Monumental 3D landmarks, sweeping 5-Arch Viaduct Aqueduct, 3 simultaneous color-coded 3D route ribbons, shrines & shards.
import * as THREE from 'three';
import { basM, box, cone, createRoadDeckTexture, createStoneMasonryTexture, cyl, glowM, meshAt as at, stdM, tor } from './textures.js';

const { Group, Mesh, PlaneGeometry: Pl, SphereGeometry: Sph, OctahedronGeometry: Oct, RingGeometry: Ring, BufferGeometry: Buf, Float32BufferAttribute: F32, ShaderMaterial: ShM, Vector3: V3, Color, DoubleSide, AdditiveBlending } = THREE;
const { sin, atan2, hypot, max, min, PI } = Math;

function makeSkyBeam(h, r, col, op = 0.075) {
  const geo = cyl(r * 0.35, r, h, 12, true); geo.translate(0, h * 0.5, 0);
  return new Mesh(geo, glowM(col, op, true));
}

export function buildLandmarksAndRoutes(scene, terrain, worldData) {
  const root = new Group(); scene.add(root);
  const deckTex = createRoadDeckTexture(), stoneTex = createStoneMasonryTexture();
  const slate = stdM(0x3f4e68, 0.48, { metalness: 0.52 }), stone = stdM(0xdcc9ad, 0.74, { map: stoneTex });
  const roadDeck = stdM(0xd8dde8, 0.66, { map: deckTex, metalness: 0.16 }), warmStone = stdM(0xd98a50, 0.72, { map: stoneTex });
  const gold = stdM(0xffcb52, 0.28, { emissive: 0x99580c, emissiveIntensity: 0.45, metalness: 0.8 });
  const cyan = stdM(0x62f2ff, 0.22, { emissive: 0x10769e, emissiveIntensity: 0.52, metalness: 0.74 });
  const white = stdM(0xf0f4fa, 0.38, { metalness: 0.28 });

  const lmVis = new Map(), anims = [], convBeams = new Map();

  for (const lm of worldData.landmarks) {
    const g = new Group(); g.position.set(lm.x, lm.y, lm.z); root.add(g);
    const acc = lm.zone === 'sun' ? 0xffbe52 : lm.zone === 'night' ? 0x56ecff : 0xffe8a3;

    if (lm.id === 'outpost') {
      const pad = at(cyl(14, 16.5, 1.4, 12), stone, 0, -0.7); pad.receiveShadow = true; g.add(pad);
    } else if (lm.id === 'viaduct') {
      const bg = new Group(); bg.position.set(0, -lm.y, 0); g.add(bg);
      for (let i = 0; i < 26; i++) {
        const za = -32 + (128 * i) / 26, zb = -32 + (128 * (i + 1)) / 26, zm = (za + zb) * 0.5;
        const ya = terrain.bridgeDeckHeight(2, za), yb = terrain.bridgeDeckHeight(2, zb), ym = (ya + yb) * 0.5, dz = zb - za, pitch = -atan2(yb - ya, dz);
        const slab = at(box(19.2, 1.9, dz + 0.35), roadDeck, 0, ym - 0.95, zm - lm.z, pitch); slab.receiveShadow = true;
        bg.add(slab, at(box(0.68, 1.35, dz + 0.25), gold, -9.2, ym + 0.68, zm - lm.z, pitch), at(box(0.68, 1.35, dz + 0.25), cyan, 9.2, ym + 0.68, zm - lm.z, pitch));
      }
      for (const az of [-16, 10, 36, 62, 84]) { const a = at(tor(11.6, 2.2, 7, 16, PI), stone, 0, terrain.bridgeDeckHeight(2, az) - 13.5, az - lm.z, 0, PI / 2); a.scale.set(1, 1, 4.1); bg.add(a); }
      for (const pz of [-28, -3, 23, 49, 74, 94]) bg.add(at(box(18.6, 26, 4.2), stone, 0, terrain.bridgeDeckHeight(2, pz) - 14, pz - lm.z));
      for (const tz of [-8, 36, 76]) {
        const dy = terrain.bridgeDeckHeight(2, tz), lz = tz - lm.z, mid = tz === 36, th = mid ? 44 : 28;
        for (const sx of [-9.7, 9.7]) bg.add(at(box(2.6, th + 12, 3.2), sx < 0 ? warmStone : slate, sx, dy + th * 0.5 - 6, lz), at(box(0.55, th, 3.4), sx < 0 ? gold : cyan, sx + (sx < 0 ? 1.25 : -1.25), dy + th * 0.5, lz));
        bg.add(at(box(23.2, 2.8, 3.4), mid ? gold : stone, 0, dy + th - 2, lz));
        if (mid) {
          const crown = at(tor(6.8, 0.72, 8, 28), gold, 0, dy + th + 5.8, lz); bg.add(crown); anims.push({ mesh: crown, axis: 'y', speed: 0.5 });
          [-4.2, 0, 4.2].forEach((tx, ti) => bg.add(at(new Pl(1.5, 9.5), basM([0xe86b2c, 0xffd262, 0x3ecae8][ti], { side: DoubleSide }), tx, dy + th - 8.2, lz + 1.8)));
        }
      }
    } else if (lm.id === 'conservatory') {
      const gl = stdM(0xffbc58, 0.16, { emissive: 0xc96010, emissiveIntensity: 0.48, transparent: true, opacity: 0.76 }), halo = at(tor(18, 1.1, 10, 32), gold, 0, 52, 0, PI * 0.35);
      g.add(at(cyl(31, 35, 8, 12), warmStone, 0, 3.5, 0, 0, 0, 0, 1.02), at(new Sph(28, 18, 12, 0, 6.283, 0, PI * 0.56), gl, 0, 7), at(new Sph(28.5, 12, 8, 0, 6.283, 0, PI * 0.56), basM(0xffe494, { wireframe: true, transparent: true, opacity: 0.65 }), 0, 7), at(cone(5, 54, 6), gold, 0, 32), halo);
      anims.push({ mesh: halo, axis: 'z', speed: 0.65 });
    } else if (lm.id === 'prism_arch') {
      const cM = stdM(0x86f2ff, 0.14, { emissive: 0x1680b8, emissiveIntensity: 0.58, metalness: 0.28, transparent: true, opacity: 0.85 }), prism = at(new Oct(6.2, 0), cyan, 0, 31);
      g.add(at(tor(31, 4.8, 6, 20, PI), cM, 0, 9, 0, 0, 0.28), at(tor(31, 1.4, 6, 20, PI), cyan, 0, 9, 0, 0, 0.28), at(cone(5.8, 32, 5), cM, -29, 16, 0, 0, 0, -0.14), at(cone(5.8, 32, 5), cM, 29, 16, 0, 0, 0, 0.14), prism);
      anims.push({ mesh: prism, axis: 'y', speed: 0.85, bob: 2, baseY: 31 });
    } else if (lm.id === 'helio_tower') {
      g.add(at(cyl(16, 23, 12, 8), warmStone, 0, 5), at(cyl(4.4, 10.2, 80, 8), slate, 0, 46), at(new Oct(8, 1), basM(0xffec9c), 0, 92));
      for (let r = 0; r < 3; r++) { const ring = at(tor(14.5 + r * 5.6, 1.25, 8, 28), gold, 0, 78 + r * 4, 0, 0.65 + r * 0.45, r * 0.9); g.add(ring); anims.push({ mesh: ring, axis: r % 2 ? 'x' : 'y', speed: 0.52 + r * 0.2 }); }
    } else if (lm.id === 'zenith_dish') {
      const piv = new Group(); piv.position.y = 49;
      const bowl = at(new Sph(26, 24, 14, 0, 6.283, 0, PI * 0.36), white, 0, 0, 0, 0, 0, -0.52); bowl.scale.set(1, -0.78, 1);
      piv.add(bowl, at(tor(23, 1.2, 8, 32), cyan, 11.2, 9, 0, PI / 2, -0.52), at(cyl(0.65, 1.2, 32, 8), cyan, 14.8, 17, 0, 0, 0, -0.52));
      g.add(at(cyl(16, 20, 14, 8), slate, 0, 6), at(cyl(5.5, 8.5, 35, 8), white, 0, 29), piv);
      anims.push({ mesh: piv, axis: 'y', speed: 0.26 });
    } else if (lm.id === 'convergence') {
      const o1 = at(tor(22, 1.45, 10, 36), gold, 0, 70), o2 = at(tor(15, 1.25, 10, 32), cyan, 0, 70, 0, PI * 0.42), core = at(new Oct(7, 1), basM(0xffffff), 0, 70);
      g.add(at(cyl(28, 36, 8, 12), stone, 0, 3), at(box(10, 108, 12), warmStone, -24, 55, 0, 0, 0, -0.1), at(box(2.6, 104, 13.4), gold, -18, 55, 0, 0, 0, -0.1), at(box(10, 108, 12), slate, 24, 55, 0, 0, 0, 0.1), at(box(2.6, 104, 13.4), cyan, 18, 55, 0, 0, 0, 0.1), o1, o2, core);
      anims.push({ mesh: o1, axis: 'y', speed: 0.45 }, { mesh: o2, axis: 'x', speed: 0.68 }, { mesh: core, axis: 'y', speed: 1.1 });
    }

    const beam = makeSkyBeam(lm.isFinalGate ? 270 : 165, lm.isFinalGate ? 1.8 : 0.78, acc, lm.calibratable ? 0.08 : 0.06);
    beam.position.y = lm.towerHeight * 0.72; g.add(beam);
    const pr = lm.id === 'viaduct' ? 4.2 : 7.6;
    const padRing = (lm.calibratable || lm.isFinalGate) ? at(new Ring(pr, pr + 1, 36), glowM(acc, 0.76), 0, 0.35, 0, -PI / 2) : null;
    if (padRing) g.add(padRing);
    lmVis.set(lm.id, { group: g, beam, padRing, lm });
  }

  const gateLm = worldData.landmarks.find((l) => l.isFinalGate), gateTop = new V3(gateLm.x, gateLm.y + 70, gateLm.z);
  for (const lm of worldData.landmarks) {
    if (!lm.calibratable) continue;
    const start = new V3(lm.x, lm.y + lm.towerHeight * 0.8, lm.z), len = start.distanceTo(gateTop), bGeo = cyl(1.2, 1.2, len, 10, true);
    bGeo.translate(0, len * 0.5, 0); bGeo.rotateX(PI / 2);
    const m = new Mesh(bGeo, glowM(lm.zone === 'sun' ? 0xffc64d : lm.zone === 'night' ? 0x52f2ff : 0xfff0aa, 0.58, true));
    m.position.copy(start); m.lookAt(gateTop); m.visible = false; root.add(m); convBeams.set(lm.id, m);
  }

  const shMeshes = new Map(), sdMeshes = new Map(), sdGeo = new Oct(1.2, 0);
  for (const sh of worldData.shrines) {
    const sg = new Group(), col = sh.zone === 'sun' ? 0xffb24c : sh.zone === 'night' ? 0x56ecff : 0xf6eab2, miniBeam = makeSkyBeam(42, 0.4, col, 0.085);
    sg.position.set(sh.x, sh.y, sh.z); miniBeam.position.y = 4;
    sg.add(at(cone(1.8, 9, 4), stone, 0, 4.5), at(tor(3, 0.24, 8, 24), basM(col), 0, 6.6, 0, PI / 2), miniBeam);
    root.add(sg); shMeshes.set(sh.id, { group: sg, miniBeam });
  }
  for (const sh of worldData.shards) {
    const col = sh.zone === 'sun' ? 0xffcc52 : sh.zone === 'night' ? 0x56f4ff : 0xffffff;
    const m = at(sdGeo, stdM(col, 0.18, { emissive: col, emissiveIntensity: 0.85, metalness: 0.35 }), sh.x, sh.y, sh.z);
    m.add(at(new Ring(1.65, 1.95, 20), glowM(col, 0.65), 0, 0, 0, PI / 2));
    root.add(m); sdMeshes.set(sh.id, m);
  }

  const routeGroup = new Group(); root.add(routeGroup);
  const routeU = { uTime: { value: 0 }, uColorA: { value: new Color(0xffca54) }, uColorB: { value: new Color(0x52f2ff) } };
  const activeRouteMat = new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: routeU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;uniform vec3 uColorA,uColorB;varying vec2 vUv;void main(){float a=abs(vUv.y-.5)*2.,core=1.-smoothstep(.18,.92,a),edge=smoothstep(.58,.80,a)*(1.-smoothstep(.84,1.,a)),chev=fract(vUv.x*1.05-uTime*2.-a*.45),arrow=smoothstep(0.,.16,chev)*(1.-smoothstep(.16,.42,chev));gl_FragColor=vec4(mix(uColorA,uColorB,clamp(vUv.x*.015,0.,1.))+vec3(.32)*arrow,core*.38+edge*.58+arrow*core*.48);}`,
  });
  const altMats = { fastest: glowM(0xffd86b, 0.56), sun: glowM(0xff8e30, 0.72), night: glowM(0x3ce4ff, 0.72) };

  let routeMeshes = [];
  const targetBeam = makeSkyBeam(200, 1.05, 0xffe07d, 0.12); root.add(targetBeam);

  function buildRibbon(samples, w, yOff, mat) {
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i < samples.length; i++) {
      const p0 = samples[max(0, i - 1)], p1 = samples[min(samples.length - 1, i + 1)];
      let tx = p1.x - p0.x, tz = p1.z - p0.z; const len = hypot(tx, tz) || 1; tx /= len; tz /= len;
      const rx = -tz * w, rz = tx * w, p = samples[i];
      pos.push(p.x - rx, p.y + yOff, p.z - rz, p.x + rx, p.y + yOff, p.z + rz); uvs.push(p.dist * 0.085, 0, p.dist * 0.085, 1);
      if (i < samples.length - 1) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new Buf(); geo.setAttribute('position', new F32(pos, 3)); geo.setAttribute('uv', new F32(uvs, 2)); geo.setIndex(idx);
    return new Mesh(geo, mat);
  }

  function updateRouteVisual(activeRoute, routeOptions = null) {
    for (const m of routeMeshes) { routeGroup.remove(m); m.geometry.dispose(); }
    routeMeshes = [];
    if (!activeRoute || activeRoute.samples.length < 2) return;
    if (routeOptions) for (const p of ['fastest', 'sun', 'night']) {
      const r = routeOptions[p];
      if (r && r.preference !== activeRoute.preference && r.samples.length >= 2) { const alt = buildRibbon(r.samples, 1.55, 0.36, altMats[p]); routeGroup.add(alt); routeMeshes.push(alt); }
    }
    const main = buildRibbon(activeRoute.samples, 2, 0.48, activeRouteMat);
    routeGroup.add(main); routeMeshes.push(main);
    const end = activeRoute.samples[activeRoute.samples.length - 1]; targetBeam.position.set(end.x, end.y, end.z);
  }

  function syncWorldStates(ws) {
    let cal = 0;
    for (const lm of ws.landmarks) {
      const v = lmVis.get(lm.id); if (!v) continue;
      if (lm.calibrated) { cal++; v.beam.material.opacity = 0.2; v.beam.scale.setScalar(1.2); if (v.padRing) v.padRing.material.color.setHex(0x69ff9c); }
      const cb = convBeams.get(lm.id); if (cb) cb.visible = Boolean(lm.calibrated);
    }
    const gv = lmVis.get('convergence');
    if (gv) { const done = cal >= 5; gv.beam.material.opacity = done ? 0.46 : 0.07 + cal * 0.04; gv.beam.scale.set(done ? 2 : 1, done ? 1.3 : 1, done ? 2 : 1); }
    for (const sh of ws.shrines) { const v = shMeshes.get(sh.id); if (v && sh.discovered) v.miniBeam.material.opacity = 0.22; }
    for (const sh of ws.shards) { const m = sdMeshes.get(sh.id); if (m) m.visible = !sh.collected; }
  }

  return {
    updateRouteVisual, syncWorldStates,
    update(dt, elapsed) {
      routeU.uTime.value = elapsed;
      for (const it of anims) { it.mesh.rotation[it.axis] += it.speed * dt; if (it.bob) it.mesh.position.y = it.baseY + sin(elapsed * 1.8) * it.bob; }
      for (const sh of worldData.shards) { if (sh.collected) continue; const m = sdMeshes.get(sh.id); if (m) { m.rotation.y = elapsed * 2 + sh.phase; m.position.y = sh.y + sin(elapsed * 2.5 + sh.phase) * 0.42; } }
      for (const [, v] of lmVis) if (v.padRing) { const s = 1 + sin(elapsed * 3) * 0.05; v.padRing.scale.set(s, s, 1); }
    },
  };
}
