// Monumental landmarks, Arched 5-Span Viaduct, soft beacons, 3 diverging routes, shrines & shards.
import * as THREE from 'three';
import { addM, basM, box, cone, createRoadDeckTexture, createStoneMasonryTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, SphereGeometry: Sph, OctahedronGeometry: Oct, RingGeometry: Ring, BufferGeometry: Buf, Float32BufferAttribute: F32, ShaderMaterial: ShM, Color, DoubleSide, AdditiveBlending } = THREE;
const { sin, atan2, hypot, max, min, PI } = Math;

function mkBcn(h, r, col, op = 0.14) {
  const g = cyl(r * 0.18, r, h, 12, true); g.translate(0, h * 0.5, 0);
  return new Mesh(g, new ShM({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uCol: { value: new Color(col) }, uOp: { value: op } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform vec3 uCol;uniform float uOp;varying vec2 vUv;void main(){gl_FragColor=vec4(uCol,smoothstep(0.,.12,vUv.y)*pow(1.-vUv.y,2.2)*uOp);}` }));
}

export function buildLandmarksAndRoutes(scene, ter, wd) {
  const root = new Group(); scene.add(root);
  const dT = createRoadDeckTexture(), sT = createStoneMasonryTexture();
  const slt = stdM(0x3f4e68, 0.48, { metalness: 0.52 }), stn = stdM(0xdcc9ad, 0.74, { map: sT }), dck = stdM(0xd8dde8, 0.66, { map: dT, metalness: 0.16 }), wS = stdM(0xd98a50, 0.72, { map: sT });
  const gd = stdM(0xffcb52, 0.26, { emissive: 0x99580c, emissiveIntensity: 0.45, metalness: 0.8 }), cy = stdM(0x62f2ff, 0.22, { emissive: 0x10769e, emissiveIntensity: 0.52, metalness: 0.74 });
  const wh = stdM(0xf0f4fa, 0.38, { metalness: 0.28 }), lmV = new Map(), anims = [];

  for (const lm of wd.landmarks) {
    const g = new Group(); g.position.set(lm.x, lm.y, lm.z); root.add(g);
    const acc = lm.zone === 'sun' ? 0xffbe52 : lm.zone === 'night' ? 0x56ecff : 0xffe8a3;
    if (lm.id === 'outpost') { const p = at(cyl(14, 16.5, 1.4, 12), stn, 0, -0.7); p.receiveShadow = true; g.add(p); }
    else if (lm.id === 'viaduct') {
      const bg = new Group(); bg.position.set(0, -lm.y, 0); g.add(bg);
      for (let i = 0; i < 26; i++) {
        const za = -32 + (128 * i) / 26, zb = -32 + (128 * (i + 1)) / 26, zm = (za + zb) * 0.5, ya = ter.bridgeDeckHeight(2, za), yb = ter.bridgeDeckHeight(2, zb), ym = (ya + yb) * 0.5, dz = zb - za, pt = -atan2(yb - ya, dz);
        const s = at(box(19.2, 1.9, dz + 0.35), dck, 0, ym - 0.95, zm - lm.z, pt); s.receiveShadow = true;
        bg.add(s, at(box(0.68, 1.25, dz + 0.25), gd, -9.2, ym + 0.62, zm - lm.z, pt), at(box(0.68, 1.25, dz + 0.25), cy, 9.2, ym + 0.62, zm - lm.z, pt));
        if (i % 4 === 1) addM(bg, [[cyl(0.14, 0.18, 3.2, 6), wS, -9.2, ym + 2.2, zm - lm.z], [sph(0.32, 8, 8), basM(0xffde82), -9.2, ym + 3.9, zm - lm.z], [cyl(0.14, 0.18, 3.2, 6), slt, 9.2, ym + 2.2, zm - lm.z], [sph(0.32, 8, 8), basM(0x74f5ff), 9.2, ym + 3.9, zm - lm.z]]);
      }
      for (const az of [-16, 10, 36, 62, 84]) { const a = at(tor(11.6, 2.2, 7, 16, PI), stn, 0, ter.bridgeDeckHeight(2, az) - 13.5, az - lm.z, 0, PI / 2); a.scale.set(1, 1, 4.1); bg.add(a); }
      for (const pz of [-28, -3, 23, 49, 74, 94]) bg.add(at(box(18.6, 26, 4.2), stn, 0, ter.bridgeDeckHeight(2, pz) - 14, pz - lm.z));
      for (const tz of [-6, 36, 74]) {
        const dy = ter.bridgeDeckHeight(2, tz), lz = tz - lm.z, mid = tz === 36, th = mid ? 32 : 21;
        for (const sx of [-9.8, 9.8]) addM(bg, [[cyl(1.15, 1.85, th + 10, 8), sx < 0 ? wS : slt, sx, dy + th * 0.5 - 5, lz], [cone(1.4, 4.2, 8), sx < 0 ? gd : cy, sx, dy + th + 2.1, lz]]);
        bg.add(at(tor(9.8, mid ? 1.15 : 0.85, 8, 24, PI), mid ? gd : stn, 0, dy + th - 9.5, lz));
        if (mid) { const cr = at(tor(4.8, 0.56, 8, 28), gd, 0, dy + th + 5.6, lz); bg.add(cr, at(sph(1.05, 10, 10), basM(0xfff0b2), 0, dy + th + 5.6, lz, 0, 0, 0, 0, 0)); anims.push({ m: cr, a: 'y', s: 0.55 }); }
      }
    } else if (lm.id === 'conservatory') {
      const gl = stdM(0xffbc58, 0.16, { emissive: 0xc96010, emissiveIntensity: 0.45, transparent: true, opacity: 0.78 }), h = at(tor(18, 1.1, 10, 32), gd, 0, 52, 0, PI * 0.35);
      addM(g, [[cyl(31, 35, 8, 12), wS, 0, 3.5, 0, 0, 0, 0, 1.02], [new Sph(28, 20, 14, 0, 6.283, 0, PI * 0.56), gl, 0, 7], [cone(4.6, 54, 6), gd, 0, 32]]);
      for (let r = 0; r < 4; r++) g.add(at(tor(28.3, 0.48, 6, 28, PI), gd, 0, 7, 0, 0, (r * PI) / 4));
      g.add(h); anims.push({ m: h, a: 'z', s: 0.65 });
    } else if (lm.id === 'prism_arch') {
      const cM = stdM(0x86f2ff, 0.14, { emissive: 0x1680b8, emissiveIntensity: 0.58, metalness: 0.28, transparent: true, opacity: 0.86 }), pr = at(new Oct(6.2, 0), cy, 0, 31);
      addM(g, [[tor(31, 4.8, 6, 20, PI), cM, 0, 9, 0, 0, 0.28], [tor(31, 1.4, 6, 20, PI), cy, 0, 9, 0, 0, 0.28], [cone(5.8, 32, 5), cM, -29, 16, 0, 0, 0, -0.14], [cone(5.8, 32, 5), cM, 29, 16, 0, 0, 0, 0.14]]);
      g.add(pr); anims.push({ m: pr, a: 'y', s: 0.85, b: 2, by: 31 });
    } else if (lm.id === 'helio_tower') {
      addM(g, [[cyl(16, 23, 12, 8), wS, 0, 5], [cyl(4.4, 10.2, 80, 8), slt, 0, 46], [new Oct(8, 1), basM(0xffec9c), 0, 92]]);
      for (let r = 0; r < 3; r++) { const rg = at(tor(14.5 + r * 5.6, 1.25, 8, 28), gd, 0, 78 + r * 4, 0, 0.65 + r * 0.45, r * 0.9); g.add(rg); anims.push({ m: rg, a: r % 2 ? 'x' : 'y', s: 0.52 + r * 0.2 }); }
    } else if (lm.id === 'zenith_dish') {
      const pv = new Group(); pv.position.y = 49; const bw = at(new Sph(26, 24, 14, 0, 6.283, 0, PI * 0.36), wh, 0, 0, 0, 0, 0, -0.52); bw.scale.set(1, -0.78, 1);
      pv.add(bw, at(tor(23, 1.2, 8, 32), cy, 11.2, 9, 0, PI / 2, -0.52), at(cyl(0.65, 1.2, 32, 8), cy, 14.8, 17, 0, 0, 0, -0.52));
      g.add(at(cyl(16, 20, 14, 8), slt, 0, 6), at(cyl(5.5, 8.5, 35, 8), wh, 0, 29), pv); anims.push({ m: pv, a: 'y', s: 0.26 });
    } else if (lm.id === 'convergence') {
      const o1 = at(tor(22, 1.45, 10, 36), gd, 0, 70), o2 = at(tor(15, 1.25, 10, 32), cy, 0, 70, 0, PI * 0.42), cr = at(new Oct(7, 1), basM(0xffffff), 0, 70);
      addM(g, [[cyl(28, 36, 8, 12), stn, 0, 3], [box(10, 108, 12), wS, -24, 55, 0, 0, 0, -0.1], [box(2.6, 104, 13.4), gd, -18, 55, 0, 0, 0, -0.1], [box(10, 108, 12), slt, 24, 55, 0, 0, 0, 0.1], [box(2.6, 104, 13.4), cy, 18, 55, 0, 0, 0, 0.1]]);
      g.add(o1, o2, cr); anims.push({ m: o1, a: 'y', s: 0.45 }, { m: o2, a: 'x', s: 0.68 }, { m: cr, a: 'y', s: 1.1 });
    }
    const bcn = mkBcn(lm.isFinalGate ? 240 : 120, lm.isFinalGate ? 1.5 : 0.62, acc, lm.calibratable ? 0.12 : 0.08); bcn.position.y = lm.towerHeight * 0.82; g.add(bcn);
    const pad = (lm.calibratable && lm.id !== 'viaduct') || lm.isFinalGate ? at(new Ring(7.2, 8.1, 36), glowM(acc, 0.62), 0, 0.35, 0, -PI / 2) : null;
    if (pad) g.add(pad); lmV.set(lm.id, { bcn, pad });
  }

  const shM = new Map(), sdM = new Map(), sdG = new Oct(1.15, 0);
  for (const sh of wd.shrines) { const sg = new Group(), c = sh.zone === 'sun' ? 0xffb24c : sh.zone === 'night' ? 0x56ecff : 0xf6eab2, r = at(tor(2.8, 0.22, 8, 24), basM(c), 0, 6.4, 0, PI / 2); sg.position.set(sh.x, sh.y, sh.z); sg.add(at(cone(1.7, 8.6, 4), stn, 0, 4.3), r); root.add(sg); shM.set(sh.id, r); }
  for (const sh of wd.shards) { const c = sh.zone === 'sun' ? 0xffcc52 : sh.zone === 'night' ? 0x56f4ff : 0xffffff, m = at(sdG, stdM(c, 0.18, { emissive: c, emissiveIntensity: 0.85, metalness: 0.35 }), sh.x, sh.y, sh.z); m.add(at(new Ring(1.55, 1.85, 20), glowM(c, 0.56), 0, 0, 0, PI / 2)); root.add(m); sdM.set(sh.id, m); }

  const rG = new Group(); root.add(rG);
  const rU = { uTime: { value: 0 }, uA: { value: new Color(0xffca54) }, uB: { value: new Color(0x52f2ff) } };
  const actM = new ShM({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: rU, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float uTime;uniform vec3 uA,uB;varying vec2 vUv;void main(){float a=abs(vUv.y-.5)*2.,f=smoothstep(.45,1.25,vUv.x),cr=1.-smoothstep(.18,.92,a),eg=smoothstep(.58,.8,a)*(1.-smoothstep(.84,1.,a)),cv=fract(vUv.x*1.05-uTime*2.-a*.45),ar=smoothstep(0.,.16,cv)*(1.-smoothstep(.16,.42,cv));gl_FragColor=vec4(mix(uA,uB,clamp(vUv.x*.015,0.,1.))+vec3(.32)*ar,(cr*.36+eg*.56+ar*cr*.46)*f);}` });
  const altM = { fastest: glowM(0xffd86b, 0.54), sun: glowM(0xff8e30, 0.68), night: glowM(0x3ce4ff, 0.68) };
  let rMs = []; const tBcn = mkBcn(160, 0.9, 0xffe07d, 0.22); root.add(tBcn);

  function mkRib(samples, w, yO, mat, sD = 5.5) {
    const pts = samples.filter((s) => s.dist >= sD); if (pts.length < 2) return null;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[max(0, i - 1)], p1 = pts[min(pts.length - 1, i + 1)]; let tx = p1.x - p0.x, tz = p1.z - p0.z; const l = hypot(tx, tz) || 1; tx /= l; tz /= l;
      const rx = -tz * w, rz = tx * w, p = pts[i]; pos.push(p.x - rx, p.y + yO, p.z - rz, p.x + rx, p.y + yO, p.z + rz); uvs.push(p.dist * 0.085, 0, p.dist * 0.085, 1);
      if (i < pts.length - 1) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new Buf(); g.setAttribute('position', new F32(pos, 3)); g.setAttribute('uv', new F32(uvs, 2)); g.setIndex(idx); return new Mesh(g, mat);
  }

  return {
    updateRouteVisual(act, opts = null) {
      for (const m of rMs) { rG.remove(m); m.geometry.dispose(); }
      rMs = []; if (!act || act.samples.length < 2) return;
      if (opts) for (const p of ['fastest', 'sun', 'night']) { const r = opts[p]; if (r && r.preference !== act.preference) { const a = mkRib(r.samples, 1.35, 0.34, altM[p], 12.5); if (a) { rG.add(a); rMs.push(a); } } }
      const main = mkRib(act.samples, 1.9, 0.44, actM, 5.2); if (main) { rG.add(main); rMs.push(main); }
      const end = act.samples[act.samples.length - 1]; tBcn.position.set(end.x, end.y, end.z);
    },
    syncWorldStates(ws) {
      let cal = 0;
      for (const lm of ws.landmarks) { const v = lmV.get(lm.id); if (v && lm.calibrated) { cal++; v.bcn.material.uniforms.uOp.value = 0.24; v.bcn.material.uniforms.uCol.value.setHex(0x69ff9c); if (v.pad) v.pad.material.color.setHex(0x69ff9c); } }
      const gv = lmV.get('convergence'); if (gv) gv.bcn.material.uniforms.uOp.value = cal >= 5 ? 0.42 : 0.1 + cal * 0.04;
      for (const sh of ws.shrines) if (sh.discovered) shM.get(sh.id)?.material.color.setHex(0x69ff9c);
      for (const sh of ws.shards) { const m = sdM.get(sh.id); if (m) m.visible = !sh.collected; }
    },
    update(dt, el) {
      rU.uTime.value = el;
      for (const it of anims) { it.m.rotation[it.a] += it.s * dt; if (it.b) it.m.position.y = it.by + sin(el * 1.8) * it.b; }
      for (const sh of wd.shards) { if (sh.collected) continue; const m = sdM.get(sh.id); if (m) { m.rotation.y = el * 2 + sh.phase; m.position.y = sh.y + sin(el * 2.5 + sh.phase) * 0.42; } }
      for (const [, v] of lmV) if (v.pad) { const s = 1 + sin(el * 3) * 0.05; v.pad.scale.set(s, s, 1); }
    },
  };
}
