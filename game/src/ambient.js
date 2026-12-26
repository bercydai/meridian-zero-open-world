// Living atmosphere: sunlit 3D clouds, dynamic libration Terminator Seam curtain & particles, airships & wind rings.
import * as THREE from 'three';
import { THERMAL_VENTS } from './config.js';
import { createRng } from './rng.js';
import { addM, box, createGlowTexture, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, BufferGeometry: Buf, BufferAttribute: BA, Float32BufferAttribute: F32, ShaderMaterial: ShM, Points, PointsMaterial, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, atan2, abs, sign, PI } = Math;

export function buildAmbientLife(scene, terrain, seed) {
  const rng = createRng(seed ^ 0x3b91a), root = new Group(), gTex = createGlowTexture(); scene.add(root);
  const sC = stdM(0xffe9cc, 0.92, { emissive: 0xc97b42, emissiveIntensity: 0.28 }), iC = stdM(0xd4ecfa, 0.92, { emissive: 0x3b86b8, emissiveIntensity: 0.24 }), clouds = [];
  for (let i = 0; i < 16; i++) {
    const cg = new Group(); let cx = rng.range(-560, 560); const cz = rng.range(-520, 220);
    if (abs(cx) < 140 && cz < 80) cx += cx < 0 ? -145 : 145;
    const mat = cx < terrain.baseSeamX(cz) ? sC : iC, pf = 3 + (i % 3);
    for (let p = 0; p < pf; p++) { const m = at(sph(rng.range(11, 18), 10, 8), mat, (p - (pf - 1) * 0.5) * 18, (p % 2) * 2.2, rng.range(-5, 5), 0, 0, 0, 0, 0); m.scale.set(1.75, 0.32, 1.05); cg.add(m); }
    cg.position.set(cx, rng.range(164, 214), cz); root.add(cg); clouds.push({ m: cg, bx: cx, sp: rng.range(1.2, 2.4) });
  }

  const sGrp = new Group(), sU = { uTime: { value: 0 }, uLib: { value: 0 } }; root.add(sGrp);
  function mkRib(n, fn) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { fn(i / n, pos, uv); if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new Buf(); g.setAttribute('position', new F32(pos, 3)); g.setAttribute('uv', new F32(uv, 2)); g.setIndex(idx); return g;
  }
  sGrp.add(new Mesh(mkRib(140, (t, p, u) => { const z = -400 + 648 * t, x = terrain.baseSeamX(z); p.push(x - 1.55, terrain.groundHeight(x - 1.55, z) + 0.18, z, x + 1.55, terrain.groundHeight(x + 1.55, z) + 0.18, z); u.push(t * 40, 0, t * 40, 1); }), new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: sU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uLib;varying vec2 vUv;void main(){float j=sin(vUv.x*5.)*.07+sin(vUv.x*13.+1.2)*.035,u=vUv.y-.5-j,d=abs(u),c=exp(-d*d*300.)*1.2*(.86+.14*sin(vUv.x*3.-uTime*3.2)),r=exp(-pow((d-.12)*11.,2.))*.9;gl_FragColor=vec4(mix(vec3(1.,.68,.24),vec3(.28,.92,1.),smoothstep(-.06,.06,u))*r+vec3(1.,.97,.86)*c,clamp((c+r*.75)*(1.+abs(uLib)*.5),0.,.96)*smoothstep(.48,.16,d));}`,
  })));
  sGrp.add(new Mesh(mkRib(80, (t, p, u) => { const z = -400 + 648 * t, x = terrain.baseSeamX(z), y = terrain.groundHeight(x, z) - 0.4; p.push(x, y, z, x, y + 36, z); u.push(t * 24, 0, t * 24, 1); }), new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: sU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uLib;varying vec2 vUv;void main(){float f=smoothstep(0.,.12,vUv.y)*pow(1.-vUv.y,2.1),ry=.45+.55*sin(vUv.x*8.+uTime*1.1)*cos(vUv.y*4.-uTime*1.3);gl_FragColor=vec4(mix(vec3(.28,.92,1.),vec3(1.,.76,.32),smoothstep(-.35,.35,uLib+.15*sin(vUv.x*2.2-uTime*.6))),f*ry*(.18+abs(uLib)*.34));}`,
  })));

  const pN = 220, pP = new Float32Array(pN * 3), pC = new Float32Array(pN * 3), pM = [];
  for (let i = 0; i < pN; i++) {
    const z = rng.range(-380, 224), sd = i % 2 ? 1 : -1, x = terrain.baseSeamX(z) + sd * rng.range(0.2, 1.5), gy = terrain.groundHeight(x, z), mh = rng.range(10, 28), ph = rng.range(0, mh);
    pP[i * 3] = x; pP[i * 3 + 1] = gy + ph; pP[i * 3 + 2] = z; pC[i * 3] = sd < 0 ? 1 : 0.36; pC[i * 3 + 1] = sd < 0 ? 0.8 : 0.95; pC[i * 3 + 2] = sd < 0 ? 0.34 : 1;
    pM.push({ x, gy, z, mh, sp: rng.range(2.6, 6.2), ph, dr: rng.range(-0.35, 0.35) });
  }
  const spG = new Buf(); spG.setAttribute('position', new BA(pP, 3)); spG.setAttribute('color', new BA(pC, 3));
  sGrp.add(new Points(spG, new PointsMaterial({ size: 0.65, map: gTex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, blending: AdditiveBlending })));

  const hll = stdM(0xf7f1e3, 0.42), cab = stdM(0x26344a, 0.45, { metalness: 0.55 }), fM = [stdM(0xe66d2e, 0.5), stdM(0x45d8f5, 0.5)];
  const ships = [0, 1].map((i) => {
    const sh = new Group(), fm = fM[i], bl = at(sph(6.5, 16, 12), hll, 0, 0, 0, 0, 0, 0, 1.025); bl.scale.set(0.72, 0.75, 2.35);
    sh.add(bl); addM(sh, [[tor(4.8, 0.36, 8, 22), fm, 0, 0, 0, 0, PI / 2], [box(2.3, 1.9, 6.8), cab, 0, -6], [box(0.4, 6.8, 4.6), fm, 0, 0.8, -13.2], [box(9.4, 0.4, 4), fm, 0, 0, -13.2]]);
    root.add(sh); return { m: sh, cx: i ? 172 : -162, cz: i ? -135 : -118, rx: 112, rz: 115, alt: i ? 118 : 108, a: i ? 2.55 : 1.05, sp: i ? -0.045 : 0.052 };
  });

  const vRings = THERMAL_VENTS.map((v) => {
    const vg = new Group(), col = v.zone === 'sun' ? 0xffd066 : 0x62f2ff; vg.position.set(v.x, terrain.surfaceHeight(v.x, v.z), v.z);
    const rs = [0, 1, 2].map((k) => { const r = at(tor(v.radius * (0.28 + k * 0.05), 0.16, 8, 24), glowM(col, 0.42), 0, 8 + (k / 3) * (v.topHeight - 16), 0, PI / 2); vg.add(r); return r; });
    root.add(vg); return { v, rs };
  });

  return {
    update(dt, el) {
      const lib = terrain.getLibration(); sU.uTime.value = el; sU.uLib.value = lib / 48; sGrp.position.x = lib;
      const a = spG.attributes.position; for (let i = 0; i < pN; i++) { const m = pM[i]; a.setXYZ(i, m.x + sin(el * 1.8 + m.ph) * m.dr, m.gy + 0.4 + ((m.ph + el * m.sp) % m.mh), m.z); } a.needsUpdate = true;
      for (const c of clouds) c.m.position.x = c.bx + sin(el * 0.04 * c.sp) * 24;
      for (const s of ships) { s.a += s.sp * dt; s.m.position.set(s.cx + cos(s.a) * s.rx, s.alt + sin(el * 0.8 + s.a) * 2, s.cz + sin(s.a) * s.rz); s.m.rotation.y = atan2(-sin(s.a) * s.rx * sign(s.sp), cos(s.a) * s.rz * sign(s.sp)); }
      for (const vr of vRings) vr.rs.forEach((r, k) => { const ph = (el * 0.22 + k * 0.33) % 1, sc = 0.84 + sin(ph * PI) * 0.22; r.position.y = 6 + ph * (vr.v.topHeight - 16); r.scale.set(sc, sc, 1); r.material.opacity = sin(ph * PI) * 0.42; });
    },
  };
}
