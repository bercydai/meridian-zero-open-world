// Monumental 3D landmarks, 5-arch textured Basalt Viaduct, luminous 3D route ribbon, sky beams, shrines & shards.
import * as THREE from 'three';
import { addToonOutline, createRoadDeckTexture, createStoneMasonryTexture } from './textures.js';

const M = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  return m;
};

const makeBeam = (h, r, col, op = 0.14) => {
  const g = new THREE.CylinderGeometry(r * 0.45, r, h, 14, 1, true);
  g.translate(0, h * 0.5, 0);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
};

export function buildLandmarksAndRoutes(scene, terrain, worldData) {
  const root = new THREE.Group();
  scene.add(root);
  const deckTex = createRoadDeckTexture(), stoneTex = createStoneMasonryTexture();
  const slate = new THREE.MeshStandardMaterial({ color: 0x42516c, roughness: 0.45, metalness: 0.58 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9c5a7, map: stoneTex, roughness: 0.72 });
  const roadDeck = new THREE.MeshStandardMaterial({ color: 0xd8dde8, map: deckTex, roughness: 0.65, metalness: 0.18 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xde8b4c, map: stoneTex, roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffcb52, emissive: 0xa6600d, emissiveIntensity: 0.52, roughness: 0.25, metalness: 0.85 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x62f2ff, emissive: 0x1080a8, emissiveIntensity: 0.62, roughness: 0.2, metalness: 0.78 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf0f4fa, roughness: 0.36, metalness: 0.32 });

  const landmarkVisuals = new Map(), animatedParts = [], convergenceBeams = new Map();

  for (const lm of worldData.landmarks) {
    const g = new THREE.Group();
    g.position.set(lm.x, lm.y, lm.z);
    root.add(g);
    const accent = lm.zone === 'sun' ? 0xffb845 : lm.zone === 'night' ? 0x4ef2ff : 0xffe8a3;
    const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.82, side: THREE.DoubleSide });

    if (lm.id === 'outpost') {
      const pad = M(new THREE.CylinderGeometry(16, 18.5, 1.8, 12), stone, 0, -0.85, 0);
      pad.receiveShadow = true; g.add(pad, M(new THREE.RingGeometry(4.2, 4.9, 32), ringMat, 5.4, 0.22, -16, -Math.PI / 2));
    } else if (lm.id === 'viaduct') {
      const bg = new THREE.Group(); bg.position.set(0, -lm.y, 0); g.add(bg);
      const segs = 26, z0s = -32, z1s = 96;
      for (let i = 0; i < segs; i++) {
        const za = z0s + ((z1s - z0s) * i) / segs, zb = z0s + ((z1s - z0s) * (i + 1)) / segs, zm = (za + zb) * 0.5;
        const ya = terrain.bridgeDeckHeight(2, za), yb = terrain.bridgeDeckHeight(2, zb), ym = (ya + yb) * 0.5, dz = zb - za;
        const p = -Math.atan2(yb - ya, dz);
        const slab = M(new THREE.BoxGeometry(19.2, 1.9, dz + 0.35), roadDeck, 0, ym - 0.95, zm - lm.z, p);
        slab.receiveShadow = true;
        bg.add(slab, M(new THREE.BoxGeometry(0.68, 1.4, dz + 0.25), gold, -9.2, ym + 0.7, zm - lm.z, p), M(new THREE.BoxGeometry(0.68, 1.4, dz + 0.25), cyan, 9.2, ym + 0.7, zm - lm.z, p));
        if (i % 4 === 2) {
          bg.add(M(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffdc78 }), -9.2, ym + 2.2, zm - lm.z), M(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x6af5ff }), 9.2, ym + 2.2, zm - lm.z));
        }
      }
      for (const az of [-16, 10, 36, 62, 84]) {
        const a = M(new THREE.TorusGeometry(11.5, 2.2, 7, 16, Math.PI), stone, 0, terrain.bridgeDeckHeight(2, az) - 13.5, az - lm.z, 0, Math.PI / 2);
        a.scale.set(1, 1, 4.1); bg.add(a);
      }
      for (const pz of [-28, -3, 23, 49, 74, 94]) bg.add(M(new THREE.BoxGeometry(18.6, 26, 4.2), stone, 0, terrain.bridgeDeckHeight(2, pz) - 14, pz - lm.z));
      for (const tz of [-8, 36, 76]) {
        const dy = terrain.bridgeDeckHeight(2, tz), lz = tz - lm.z, mid = tz === 36, th = mid ? 46 : 34;
        for (const sx of [-9.7, 9.7]) {
          const py = M(new THREE.BoxGeometry(2.6, th + 14, 3.2), sx < 0 ? warmStone : slate, sx, dy + th * 0.5 - 7, lz);
          py.castShadow = true;
          bg.add(py, M(new THREE.BoxGeometry(0.62, th, 3.4), sx < 0 ? gold : cyan, sx + (sx < 0 ? 1.25 : -1.25), dy + th * 0.5, lz));
        }
        bg.add(M(new THREE.BoxGeometry(23.5, 3.0, 3.4), mid ? gold : stone, 0, dy + th - 2, lz));
        if (mid) { const cr = M(new THREE.TorusGeometry(6.5, 0.75, 8, 28), gold, 0, dy + th + 5.5, lz); bg.add(cr); animatedParts.push({ mesh: cr, axis: 'y', speed: 0.55 }); }
        const cMat = new THREE.LineBasicMaterial({ color: mid ? 0xffe8a6 : 0x9ce2fa, transparent: true, opacity: 0.78 });
        for (const sx of [-9.1, 9.1]) for (const off of [-22, -12, 12, 22]) {
          const zt = Math.max(z0s, Math.min(z1s, tz + off));
          bg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx, dy + th - 2.5, lz), new THREE.Vector3(sx, terrain.bridgeDeckHeight(2, zt) + 0.85, zt - lm.z)]), cMat));
        }
      }
    } else if (lm.id === 'conservatory') {
      const glass = new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xd9660b, emissiveIntensity: 0.62, roughness: 0.15, transparent: true, opacity: 0.76 });
      const halo = M(new THREE.TorusGeometry(18, 1.15, 10, 32), gold, 0, 52, 0, Math.PI * 0.35);
      g.add(addToonOutline(M(new THREE.CylinderGeometry(31, 35, 8, 12), warmStone, 0, 3.5), 1.02), M(new THREE.SphereGeometry(28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), glass, 0, 7), M(new THREE.SphereGeometry(28.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshBasicMaterial({ color: 0xffe494, wireframe: true, transparent: true, opacity: 0.78 }), 0, 7), M(new THREE.ConeGeometry(5.2, 56, 6), gold, 0, 32), halo);
      animatedParts.push({ mesh: halo, axis: 'z', speed: 0.7 });
    } else if (lm.id === 'prism_arch') {
      const cMat = new THREE.MeshStandardMaterial({ color: 0x82f6ff, emissive: 0x1a8ec9, emissiveIntensity: 0.76, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.85 });
      const pr = M(new THREE.OctahedronGeometry(6.4, 0), cyan, 0, 31);
      g.add(M(new THREE.TorusGeometry(31, 5.0, 6, 20, Math.PI), cMat, 0, 9, 0, 0, 0.28), M(new THREE.TorusGeometry(31, 1.5, 6, 20, Math.PI), cyan, 0, 9, 0, 0, 0.28), M(new THREE.ConeGeometry(6, 32, 5), cMat, -29, 16, 0, 0, 0, -0.14), M(new THREE.ConeGeometry(6, 32, 5), cMat, 29, 16, 0, 0, 0, 0.14), pr);
      animatedParts.push({ mesh: pr, axis: 'y', speed: 0.9, bob: 2.2, baseY: 31 });
    } else if (lm.id === 'helio_tower') {
      g.add(M(new THREE.CylinderGeometry(16, 23, 12, 8), warmStone, 0, 5), M(new THREE.CylinderGeometry(4.4, 10.2, 80, 8), slate, 0, 46), M(new THREE.OctahedronGeometry(8.2, 1), new THREE.MeshBasicMaterial({ color: 0xffec9c }), 0, 92));
      for (let r = 0; r < 3; r++) {
        const ring = M(new THREE.TorusGeometry(14.5 + r * 5.8, 1.3, 8, 28), gold, 0, 78 + r * 4, 0, 0.65 + r * 0.45, r * 0.9);
        g.add(ring); animatedParts.push({ mesh: ring, axis: r % 2 === 0 ? 'y' : 'x', speed: 0.55 + r * 0.22 });
      }
    } else if (lm.id === 'zenith_dish') {
      const piv = new THREE.Group(); piv.position.y = 49;
      const bowl = M(new THREE.SphereGeometry(26, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.36), white, 0, 0, 0, 0, 0, -0.52);
      bowl.scale.set(1, -0.78, 1);
      piv.add(bowl, M(new THREE.TorusGeometry(23, 1.25, 8, 32), cyan, 11.2, 9, 0, Math.PI / 2, -0.52), M(new THREE.CylinderGeometry(0.65, 1.25, 32, 8), cyan, 14.8, 17, 0, 0, 0, -0.52));
      g.add(M(new THREE.CylinderGeometry(16, 20, 14, 8), slate, 0, 6), M(new THREE.CylinderGeometry(5.5, 8.5, 35, 8), white, 0, 29), piv);
      animatedParts.push({ mesh: piv, axis: 'y', speed: 0.28 });
    } else if (lm.id === 'convergence') {
      const o1 = M(new THREE.TorusGeometry(22, 1.5, 10, 36), gold, 0, 70), o2 = M(new THREE.TorusGeometry(15, 1.3, 10, 32), cyan, 0, 70, 0, Math.PI * 0.42), core = M(new THREE.OctahedronGeometry(7.2, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 70);
      g.add(M(new THREE.CylinderGeometry(28, 36, 8, 12), stone, 0, 3), M(new THREE.BoxGeometry(10, 108, 12), warmStone, -24, 55, 0, 0, 0, -0.1), M(new THREE.BoxGeometry(2.8, 104, 13.4), gold, -18, 55, 0, 0, 0, -0.1), M(new THREE.BoxGeometry(10, 108, 12), slate, 24, 55, 0, 0, 0, 0.1), M(new THREE.BoxGeometry(2.8, 104, 13.4), cyan, 18, 55, 0, 0, 0, 0.1), o1, o2, core);
      animatedParts.push({ mesh: o1, axis: 'y', speed: 0.48 }, { mesh: o2, axis: 'x', speed: 0.72 }, { mesh: core, axis: 'y', speed: 1.2 });
    }

    const beam = makeBeam(lm.isFinalGate ? 310 : 195, lm.isFinalGate ? 2.8 : 1.35, accent, lm.calibratable ? 0.15 : 0.12);
    beam.position.y = lm.towerHeight * 0.65; g.add(beam);
    let padRing = null;
    if (lm.calibratable || lm.isFinalGate) {
      const rIn = lm.id === 'viaduct' ? 4.3 : 7.8;
      padRing = M(new THREE.RingGeometry(rIn, rIn + 1.1, 36), ringMat.clone(), 0, 0.35, 0, -Math.PI / 2); g.add(padRing);
    }
    const orb = M(new THREE.SphereGeometry(2, 12, 12), new THREE.MeshBasicMaterial({ color: accent }), 0, lm.towerHeight + 4);
    g.add(orb);
    landmarkVisuals.set(lm.id, { group: g, beam, padRing, orb, lm });
  }

  const gateLm = worldData.landmarks.find((l) => l.isFinalGate), gateTop = new THREE.Vector3(gateLm.x, gateLm.y + 70, gateLm.z);
  for (const lm of worldData.landmarks) {
    if (!lm.calibratable) continue;
    const start = new THREE.Vector3(lm.x, lm.y + lm.towerHeight * 0.8, lm.z), len = start.distanceTo(gateTop);
    const bGeo = new THREE.CylinderGeometry(1.7, 1.7, len, 10, 1, true);
    bGeo.translate(0, len * 0.5, 0); bGeo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ color: lm.zone === 'sun' ? 0xffc64d : lm.zone === 'night' ? 0x52f2ff : 0xfff0aa, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false }));
    mesh.position.copy(start); mesh.lookAt(gateTop); mesh.visible = false;
    root.add(mesh); convergenceBeams.set(lm.id, mesh);
  }

  const shrineMeshes = new Map(), shardMeshes = new Map(), shardGeo = new THREE.OctahedronGeometry(1.3, 0);
  for (const sh of worldData.shrines) {
    const sg = new THREE.Group(); sg.position.set(sh.x, sh.y, sh.z);
    const col = sh.zone === 'sun' ? 0xffaa42 : sh.zone === 'night' ? 0x4ef0ff : 0xf6eab2;
    const miniBeam = makeBeam(58, 0.62, col, 0.16); miniBeam.position.y = 4;
    sg.add(M(new THREE.ConeGeometry(1.9, 9.5, 4), stone, 0, 4.75), M(new THREE.TorusGeometry(3.2, 0.25, 8, 24), new THREE.MeshBasicMaterial({ color: col }), 0, 6.8, 0, Math.PI / 2), miniBeam);
    root.add(sg); shrineMeshes.set(sh.id, { group: sg, miniBeam });
  }
  for (const sh of worldData.shards) {
    const col = sh.zone === 'sun' ? 0xffcc52 : sh.zone === 'night' ? 0x56f4ff : 0xffffff;
    const mesh = M(shardGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.4 }), sh.x, sh.y, sh.z);
    mesh.add(M(new THREE.RingGeometry(1.75, 2.1, 20), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }), 0, 0, 0, Math.PI / 2));
    root.add(mesh); shardMeshes.set(sh.id, mesh);
  }

  const routeGroup = new THREE.Group(); root.add(routeGroup);
  const routeUniforms = { uTime: { value: 0 }, uColorA: { value: new THREE.Color(0xffc852) }, uColorB: { value: new THREE.Color(0x52f2ff) } };
  const routeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: routeUniforms,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;uniform vec3 uColorA,uColorB;varying vec2 vUv;void main(){float a=abs(vUv.y-.5)*2.;float c=1.-smoothstep(.18,.95,a);float e=smoothstep(.55,.8,a)*(1.-smoothstep(.82,1.,a));float ch=fract(vUv.x*1.15-uTime*2.2-a*.48);float cv=smoothstep(0.,.16,ch)*(1.-smoothstep(.16,.46,ch));gl_FragColor=vec4(mix(uColorA,uColorB,clamp(vUv.x*.014,0.,1.))+vec3(.36)*cv,c*.44+e*.68+cv*c*.54);}`,
  });

  let routeRibbon = null;
  const routeGates = [], gateGeo = new THREE.TorusGeometry(2.2, 0.14, 6, 18, Math.PI), gateMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.72 });
  const targetBeam = makeBeam(240, 1.65, 0xffe07d, 0.22); root.add(targetBeam);

  function updateRouteVisual(route) {
    if (routeRibbon) { routeGroup.remove(routeRibbon); routeRibbon.geometry.dispose(); routeRibbon = null; }
    while (routeGates.length) routeGroup.remove(routeGates.pop());
    if (!route || route.samples.length < 2) return;
    const pts = route.samples, w = 2.35, pos = [], uvs = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
      let tx = p1.x - p0.x, tz = p1.z - p0.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const rx = -tz * w, rz = tx * w, p = pts[i], y = p.y + 0.52, u = p.dist * 0.085;
      pos.push(p.x - rx, y, p.z - rz, p.x + rx, y, p.z + rz); uvs.push(u, 0, u, 1);
      if (i < pts.length - 1) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      if (i > 1 && i < pts.length - 2 && i % 5 === 0) {
        const gt = M(gateGeo, gateMat, p.x, p.y + 0.25, p.z, 0, Math.atan2(tx, tz) + Math.PI / 2);
        routeGroup.add(gt); routeGates.push(gt);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    routeRibbon = new THREE.Mesh(geo, routeMat); routeGroup.add(routeRibbon);
    const end = pts[pts.length - 1]; targetBeam.position.set(end.x, end.y, end.z);
  }

  function syncWorldStates(ws) {
    let cal = 0;
    for (const lm of ws.landmarks) {
      const v = landmarkVisuals.get(lm.id); if (!v) continue;
      if (lm.calibrated) { cal++; v.beam.material.opacity = 0.28; v.beam.scale.set(1.3, 1.3, 1.3); if (v.padRing) v.padRing.material.color.setHex(0x69ff9c); }
      const cb = convergenceBeams.get(lm.id); if (cb) cb.visible = Boolean(lm.calibrated);
    }
    const gv = landmarkVisuals.get('convergence');
    if (gv) { const d = cal >= 5; gv.beam.material.opacity = d ? 0.62 : 0.14 + cal * 0.06; gv.beam.scale.set(d ? 2.4 : 1, d ? 1.5 : 1, d ? 2.4 : 1); }
    for (const sh of ws.shrines) { const v = shrineMeshes.get(sh.id); if (v && sh.discovered) v.miniBeam.material.opacity = 0.36; }
    for (const sh of ws.shards) { const m = shardMeshes.get(sh.id); if (m) m.visible = !sh.collected; }
  }

  return {
    updateRouteVisual, syncWorldStates,
    update(dt, elapsed) {
      routeUniforms.uTime.value = elapsed;
      for (const it of animatedParts) { it.mesh.rotation[it.axis] += it.speed * dt; if (it.bob) it.mesh.position.y = it.baseY + Math.sin(elapsed * 1.8) * it.bob; }
      for (const sh of worldData.shards) { if (sh.collected) continue; const m = shardMeshes.get(sh.id); if (m) { m.rotation.y = elapsed * 2.1 + sh.phase; m.position.y = sh.y + Math.sin(elapsed * 2.6 + sh.phase) * 0.45; } }
      for (const [, v] of landmarkVisuals) if (v.padRing) { const s = 1 + Math.sin(elapsed * 3) * 0.05; v.padRing.scale.set(s, s, 1); }
    },
  };
}
