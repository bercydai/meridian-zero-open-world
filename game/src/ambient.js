// Atmosphere: clouds, blazing Terminator Seam glowing ground fissure, feathered dual-color light-wall curtain,
// crisp rising spark particles, patrolling survey airships & interactive thermal updraft rings.
import * as THREE from 'three';
import { THERMAL_VENTS } from './config.js';
import { createRng } from './rng.js';
import { addToonOutline, createGlowTexture } from './textures.js';

const { Group, Mesh, BoxGeometry: Box, CylinderGeometry: Cyl, SphereGeometry: Sph, TorusGeometry: Tor, OctahedronGeometry: Oct, BufferGeometry: BG, BufferAttribute: BA, Float32BufferAttribute: F32, Points, PointsMaterial: PM, ShaderMaterial: ShM, MeshStandardMaterial: SM, MeshBasicMaterial: BM, DoubleSide: DS, AdditiveBlending: AB } = THREE;
const { PI, sin, cos, abs, atan2, sign } = Math;

export function buildAmbientLife(scene, terrain, seed) {
  const rng = createRng(seed ^ 0x3b91a), root = new Group(), glowTex = createGlowTexture(); scene.add(root);

  const sunC = new SM({ color: 0xfff0d9, emissive: 0x6e3512, emissiveIntensity: 0.24, roughness: 0.9 }), nightC = new SM({ color: 0xcbeeff, emissive: 0x124b73, emissiveIntensity: 0.26, roughness: 0.88 }), clouds = [];
  for (let i = 0; i < 20; i++) {
    const cg = new Group(); let cx = rng.range(-560, 560); const cz = rng.range(-520, 320);
    if (abs(cx) < 105 && cz < -80) cx += cx < 0 ? -115 : 115;
    const mat = cx < terrain.baseSeamX(cz) ? sunC : nightC, n = 3 + (i % 3);
    for (let p = 0; p < n; p++) { const pf = new Mesh(new Sph(rng.range(12, 22), 10, 8), mat); pf.scale.set(1.5, 0.55, 1.05); pf.position.set((p - (n - 1) * 0.5) * 18, (p % 2) * 3.5, rng.range(-6, 6)); cg.add(pf); }
    cg.position.set(cx, rng.range(128, 186), cz); root.add(cg); clouds.push({ mesh: cg, baseX: cx, speed: rng.range(1.4, 3.2) });
  }

  // Terminator Seam VFX: Glowing Jagged Ground Fissure + Feathered Light-Wall Curtain + Crisp Rising Spark Particles
  const seamGroup = new Group(), seamU = { uTime: { value: 0 } }; root.add(seamGroup);
  const ribbon = (segs, fn) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segs; i++) { fn(i / segs, pos, uv); if (i < segs) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new BG(); g.setAttribute('position', new F32(pos, 3)); g.setAttribute('uv', new F32(uv, 2)); g.setIndex(idx); return g;
  };
  seamGroup.add(new Mesh(ribbon(140, (t, p, u) => {
    const z = -400 + 648 * t, x = terrain.baseSeamX(z), hw = 3.5;
    p.push(x - hw, terrain.groundHeight(x - hw, z) + 0.26, z, x + hw, terrain.groundHeight(x + hw, z) + 0.26, z); u.push(t * 42, 0, t * 42, 1);
  }), new ShM({
    transparent: true, depthWrite: false, side: DS, uniforms: seamU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float jag=sin(vUv.x*5.2)*.09+sin(vUv.x*13.7+1.4)*.05+cos(vUv.x*27.)*.025,u=vUv.y-.5-jag,d=abs(u),pulse=.84+.16*sin(vUv.x*3.4-uTime*3.6),core=exp(-d*d*260.)*1.35,rim=exp(-pow((d-.11)*11.,2.)),edge=smoothstep(.48,.16,d);vec3 sc=mix(vec3(1.,.58,.12),vec3(.18,.94,1.),smoothstep(-.05,.05,u));gl_FragColor=vec4(mix(vec3(.07,.06,.11),sc*1.35,rim)+vec3(1.,.98,.86)*core*pulse,clamp(edge*.88+core+rim*.65,0.,1.)*smoothstep(.5,.36,d));}`,
  })));
  seamGroup.add(new Mesh(ribbon(90, (t, p, u) => {
    const z = -400 + 648 * t, x = terrain.baseSeamX(z), y0 = terrain.groundHeight(x, z) - 0.5;
    p.push(x, y0, z, x, y0 + 38, z); u.push(t * 28, 0, t * 28, 1);
  }), new ShM({
    transparent: true, depthWrite: false, side: DS, blending: AB, uniforms: seamU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float v=smoothstep(0.,.08,vUv.y)*pow(1.-vUv.y,2.2),rays=.42+.58*pow(.5+.5*sin(vUv.x*9.5+sin(vUv.y*5.-uTime*1.8)*.7),2.),w=.7+.3*sin(vUv.y*14.-uTime*3.2+vUv.x*2.);gl_FragColor=vec4(mix(vec3(1.,.7,.24),vec3(.22,.94,1.),.5+.5*sin(vUv.x*2.4+vUv.y*3.2-uTime*.8)),v*rays*w*.30);}`,
  })));

  const pN = 520, pPos = new Float32Array(pN * 3), pCol = new Float32Array(pN * 3), pMeta = [];
  for (let i = 0; i < pN; i++) {
    const z = i < 150 ? rng.range(90, 238) : rng.range(-390, 238), sd = i % 2 ? 1 : -1, x = terrain.baseSeamX(z) + sd * rng.range(0.3, 2.3), gy = terrain.groundHeight(x, z), maxH = rng.range(14, 40), ph = rng.range(0, maxH);
    pPos[i * 3] = x; pPos[i * 3 + 1] = gy + ph; pPos[i * 3 + 2] = z;
    pCol[i * 3] = sd < 0 ? 1 : 0.24; pCol[i * 3 + 1] = sd < 0 ? 0.72 : 0.94; pCol[i * 3 + 2] = sd < 0 ? 0.18 : 1;
    pMeta.push({ x, gy, z, maxH, spd: rng.range(4, 10.5), ph, drift: rng.range(-0.5, 0.5) });
  }
  const spGeo = new BG(); spGeo.setAttribute('position', new BA(pPos, 3)); spGeo.setAttribute('color', new BA(pCol, 3));
  seamGroup.add(new Points(spGeo, new PM({ size: 1.35, map: glowTex, vertexColors: true, transparent: true, opacity: 0.76, depthWrite: false, blending: AB })));

  const floatRocks = [], fG = new SM({ color: 0xffc857, emissive: 0xb86008, emissiveIntensity: 0.75, roughness: 0.22 }), fC = new SM({ color: 0x56f2ff, emissive: 0x1088b8, emissiveIntensity: 0.78, roughness: 0.22 });
  for (let i = 0; i < 20; i++) {
    const fz = -340 + i * 28, sd = i % 2 ? 1 : -1, fx = terrain.baseSeamX(fz) + sd * (i > 15 ? 3.2 : 12), fy = terrain.groundHeight(fx, fz) + (i > 15 ? 1.5 : rng.range(6, 15));
    const r = new Mesh(new Oct(i > 15 ? 0.78 : rng.range(1.1, 1.9), 0), sd < 0 ? fG : fC); r.position.set(fx, fy, fz); r.scale.set(0.68, 1.7, 0.68); seamGroup.add(r); floatRocks.push({ mesh: r, baseY: fy, ph: i * 0.9 });
  }

  const hull = new SM({ color: 0xf7f1e3, roughness: 0.4 }), cab = new SM({ color: 0x26344a, roughness: 0.45, metalness: 0.55 });
  const finM = [new SM({ color: 0xff7a2b, emissive: 0x6b2204, emissiveIntensity: 0.3 }), new SM({ color: 0x4aefff, emissive: 0x0f7594, emissiveIntensity: 0.35 })];
  const airships = [0, 1].map((i) => {
    const sh = new Group(), fm = finM[i], bal = addToonOutline(new Mesh(new Sph(7.2, 16, 12), hull), 1.03); bal.scale.set(0.72, 0.75, 2.35);
    const st = new Mesh(new Tor(5.3, 0.4, 8, 22), fm); st.rotation.y = PI / 2;
    const gon = new Mesh(new Box(2.6, 2.2, 7.6), cab); gon.position.y = -6.5;
    const vf = new Mesh(new Box(0.45, 7.6, 5.2), fm); vf.position.set(0, 0.8, -14.5);
    const hf = new Mesh(new Box(10.5, 0.45, 4.6), fm); hf.position.set(0, 0, -14.5);
    const bc = new Mesh(new Sph(1.1, 8, 8), new BM({ color: i ? 0x56f4ff : 0xffcb52 })); bc.position.set(0, -8.1, 2.5);
    sh.add(bal, st, gon, vf, hf, bc); root.add(sh);
    return { mesh: sh, cx: i ? 152 : -138, cz: i ? -115 : -95, rx: 112, rz: 115, alt: i ? 108 : 96, angle: i ? 2.55 : 1.05, speed: i ? -0.048 : 0.055 };
  });

  const ventRings = THERMAL_VENTS.map((vent) => {
    const vg = new Group(), col = vent.zone === 'sun' ? 0xffcb57 : 0x52f2ff; vg.position.set(vent.x, terrain.surfaceHeight(vent.x, vent.z), vent.z);
    const cm = new Mesh(new Cyl(vent.radius * 0.42, vent.radius * 0.56, vent.topHeight, 16, 1, true), new BM({ color: col, transparent: true, opacity: 0.13, side: DS, depthWrite: false, blending: AB }));
    cm.position.y = vent.topHeight * 0.5; vg.add(cm);
    const rings = [0, 1, 2, 3].map((k) => { const r = new Mesh(new Tor(vent.radius * (0.46 + k * 0.08), 0.36, 8, 28), new BM({ color: col, transparent: true, opacity: 0.84 })); r.rotation.x = PI / 2; r.position.y = 6 + (k / 4) * (vent.topHeight - 10); vg.add(r); return r; });
    root.add(vg); return { vent, rings };
  });

  return {
    update(dt, elapsed) {
      seamU.uTime.value = elapsed; seamGroup.position.x = terrain.getLibration();
      const attr = spGeo.attributes.position;
      for (let i = 0; i < pN; i++) { const m = pMeta[i]; attr.setXYZ(i, m.x + sin(elapsed * 2.1 + m.ph) * m.drift, m.gy + 0.5 + ((m.ph + elapsed * m.spd) % m.maxH), m.z); }
      attr.needsUpdate = true;
      for (const c of clouds) c.mesh.position.x = c.baseX + sin(elapsed * 0.045 * c.speed) * 28;
      for (const fr of floatRocks) { fr.mesh.position.y = fr.baseY + sin(elapsed * 2.1 + fr.ph) * 0.9; fr.mesh.rotation.y += dt * 0.9; }
      for (const s of airships) {
        s.angle += s.speed * dt; s.mesh.position.set(s.cx + cos(s.angle) * s.rx, s.alt + sin(elapsed * 0.8 + s.angle) * 2.2, s.cz + sin(s.angle) * s.rz);
        s.mesh.rotation.y = atan2(-sin(s.angle) * s.rx * sign(s.speed), cos(s.angle) * s.rz * sign(s.speed));
      }
      for (const vr of ventRings) vr.rings.forEach((r, k) => { const ph = (elapsed * 0.24 + k * 0.25) % 1, sc = 0.82 + sin(ph * PI) * 0.32; r.position.y = 5 + ph * (vr.vent.topHeight - 8); r.scale.set(sc, sc, 1); r.material.opacity = sin(ph * PI) * 0.86; });
    },
  };
}
