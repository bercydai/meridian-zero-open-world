// Living atmosphere: airy sunlit 3D clouds, jewel-like Terminator Seam light-vein & rising stardust, airships & updraft rings.
import * as THREE from 'three';
import { THERMAL_VENTS } from './config.js';
import { createRng } from './rng.js';
import { box, createGlowTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, BufferGeometry: Buf, BufferAttribute: BA, Float32BufferAttribute: F32, ShaderMaterial: ShM, Points, PointsMaterial, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, atan2, abs, sign, PI } = Math;

export function buildAmbientLife(scene, terrain, seed) {
  const rng = createRng(seed ^ 0x3b91a), root = new Group(), glowTex = createGlowTexture();
  scene.add(root);

  const sunCloud = stdM(0xfff8ec, 0.88, { emissive: 0xd99a5b, emissiveIntensity: 0.36 });
  const iceCloud = stdM(0xeaf8ff, 0.88, { emissive: 0x4ca8d6, emissiveIntensity: 0.3 });
  const clouds = [];
  for (let i = 0; i < 16; i++) {
    const cg = new Group(); let cx = rng.range(-560, 560); const cz = rng.range(-520, 220);
    if (abs(cx) < 140 && cz < 80) cx += cx < 0 ? -145 : 145;
    const mat = cx < terrain.baseSeamX(cz) ? sunCloud : iceCloud, puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = at(sph(rng.range(11, 18), 10, 8), mat, (p - (puffs - 1) * 0.5) * 18, (p % 2) * 2.2, rng.range(-5, 5));
      puff.scale.set(1.75, 0.32, 1.05); cg.add(puff);
    }
    cg.position.set(cx, rng.range(164, 214), cz); root.add(cg); clouds.push({ mesh: cg, baseX: cx, speed: rng.range(1.2, 2.4) });
  }

  const seamGroup = new Group(), seamU = { uTime: { value: 0 } }; root.add(seamGroup);
  function buildRibbon(segs, sampleFn) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) { sampleFn(i / segs, pos, uv); if (i < segs) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const geo = new Buf(); geo.setAttribute('position', new F32(pos, 3)); geo.setAttribute('uv', new F32(uv, 2)); geo.setIndex(idx);
    return geo;
  }

  seamGroup.add(new Mesh(buildRibbon(140, (t, pos, uv) => {
    const z = -400 + 648 * t, x = terrain.baseSeamX(z), hw = 1.45;
    pos.push(x - hw, terrain.groundHeight(x - hw, z) + 0.18, z, x + hw, terrain.groundHeight(x + hw, z) + 0.18, z); uv.push(t * 40, 0, t * 40, 1);
  }), new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: seamU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float jag=sin(vUv.x*5.)*.07+sin(vUv.x*13.+1.2)*.035,u=vUv.y-.5-jag,d=abs(u),core=exp(-d*d*340.)*1.15*(.86+.14*sin(vUv.x*3.-uTime*3.2)),rim=exp(-pow((d-.11)*12.,2.))*.85;vec3 col=mix(vec3(1.,.68,.24),vec3(.28,.92,1.),smoothstep(-.06,.06,u))*rim+vec3(1.,.97,.86)*core;gl_FragColor=vec4(col,clamp(core+rim*.72,0.,.92)*smoothstep(.48,.18,d));}`,
  })));

  seamGroup.add(new Mesh(buildRibbon(80, (t, pos, uv) => { const z = -400 + 648 * t, x = terrain.baseSeamX(z), y0 = terrain.groundHeight(x, z) - 0.4; pos.push(x, y0, z, x, y0 + 24, z); uv.push(t * 24, 0, t * 24, 1); }), new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: seamU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float fade=smoothstep(0.,.12,vUv.y)*pow(1.-vUv.y,2.2),rays=.45+.55*sin(vUv.x*8.+uTime*.9)*cos(vUv.y*4.-uTime*1.2);gl_FragColor=vec4(mix(vec3(1.,.76,.34),vec3(.32,.92,1.),.5+.5*sin(vUv.x*2.2-uTime*.6)),fade*rays*.20);}`,
  })));

  const pCount = 240, pPos = new Float32Array(pCount * 3), pCol = new Float32Array(pCount * 3), pMeta = [];
  for (let i = 0; i < pCount; i++) {
    const z = rng.range(-380, 224), side = i % 2 ? 1 : -1, x = terrain.baseSeamX(z) + side * rng.range(0.2, 1.5), gy = terrain.groundHeight(x, z), maxH = rng.range(10, 25), ph = rng.range(0, maxH);
    pPos[i * 3] = x; pPos[i * 3 + 1] = gy + ph; pPos[i * 3 + 2] = z;
    pCol[i * 3] = side < 0 ? 1 : 0.36; pCol[i * 3 + 1] = side < 0 ? 0.8 : 0.95; pCol[i * 3 + 2] = side < 0 ? 0.34 : 1;
    pMeta.push({ x, gy, z, maxH, spd: rng.range(2.6, 6.2), ph, drift: rng.range(-0.35, 0.35) });
  }
  const spGeo = new Buf(); spGeo.setAttribute('position', new BA(pPos, 3)); spGeo.setAttribute('color', new BA(pCol, 3));
  seamGroup.add(new Points(spGeo, new PointsMaterial({ size: 0.65, map: glowTex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, blending: AdditiveBlending })));

  const hull = stdM(0xf7f1e3, 0.42), cab = stdM(0x26344a, 0.45, { metalness: 0.55 }), finMats = [stdM(0xe66d2e, 0.5), stdM(0x45d8f5, 0.5)];
  const airships = [0, 1].map((i) => {
    const sh = new Group(), fm = finMats[i], bal = at(sph(6.5, 16, 12), hull, 0, 0, 0, 0, 0, 0, 1.025); bal.scale.set(0.72, 0.75, 2.35);
    sh.add(bal, at(tor(4.8, 0.36, 8, 22), fm, 0, 0, 0, 0, PI / 2), at(box(2.3, 1.9, 6.8), cab, 0, -6), at(box(0.4, 6.8, 4.6), fm, 0, 0.8, -13.2), at(box(9.4, 0.4, 4), fm, 0, 0, -13.2));
    root.add(sh); return { mesh: sh, cx: i ? 172 : -162, cz: i ? -135 : -118, rx: 112, rz: 115, alt: i ? 118 : 108, angle: i ? 2.55 : 1.05, speed: i ? -0.045 : 0.052 };
  });

  const ventRings = THERMAL_VENTS.map((vent) => {
    const vg = new Group(), col = vent.zone === 'sun' ? 0xffd066 : 0x62f2ff; vg.position.set(vent.x, terrain.surfaceHeight(vent.x, vent.z), vent.z);
    vg.add(at(cyl(vent.radius * 0.24, vent.radius * 0.34, vent.topHeight, 14, true), glowM(col, 0.045, true), 0, vent.topHeight * 0.5));
    const rings = [0, 1, 2].map((k) => { const r = at(tor(vent.radius * (0.44 + k * 0.08), 0.24, 8, 26), glowM(col, 0.62), 0, 8 + (k / 3) * (vent.topHeight - 12), 0, PI / 2); vg.add(r); return r; });
    root.add(vg); return { vent, rings };
  });

  return {
    update(dt, elapsed) {
      seamU.uTime.value = elapsed; seamGroup.position.x = terrain.getLibration();
      const attr = spGeo.attributes.position;
      for (let i = 0; i < pCount; i++) { const m = pMeta[i]; attr.setXYZ(i, m.x + sin(elapsed * 1.8 + m.ph) * m.drift, m.gy + 0.4 + ((m.ph + elapsed * m.spd) % m.maxH), m.z); }
      attr.needsUpdate = true;
      for (const c of clouds) c.mesh.position.x = c.baseX + sin(elapsed * 0.04 * c.speed) * 24;
      for (const s of airships) {
        s.angle += s.speed * dt;
        s.mesh.position.set(s.cx + cos(s.angle) * s.rx, s.alt + sin(elapsed * 0.8 + s.angle) * 2, s.cz + sin(s.angle) * s.rz);
        s.mesh.rotation.y = atan2(-sin(s.angle) * s.rx * sign(s.speed), cos(s.angle) * s.rz * sign(s.speed));
      }
      for (const vr of ventRings) vr.rings.forEach((r, k) => { const ph = (elapsed * 0.22 + k * 0.33) % 1, sc = 0.84 + sin(ph * PI) * 0.28; r.position.y = 6 + ph * (vr.vent.topHeight - 10); r.scale.set(sc, sc, 1); r.material.opacity = sin(ph * PI) * 0.62; });
    },
  };
}
