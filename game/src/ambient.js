// Living atmosphere: dual-tinted cloud deck, ground-hugging glowing seam-rift mist,
// floating seam crystals, cruising survey airships, sky birds & 6 interactive thermal updrafts.
import * as THREE from 'three';
import { THERMAL_VENTS } from './config.js';
import { createRng } from './rng.js';
import { addToonOutline } from './textures.js';

export function buildAmbientLife(scene, terrain, seed) {
  const rng = createRng(seed ^ 0x3b91a), root = new THREE.Group();
  scene.add(root);

  // 1. Stylized sunlit cream & aurora-tinted 3D clouds
  const sunC = new THREE.MeshStandardMaterial({ color: 0xfff0d9, emissive: 0x6e3512, emissiveIntensity: 0.24, roughness: 0.9 });
  const nightC = new THREE.MeshStandardMaterial({ color: 0xcbeeff, emissive: 0x124b73, emissiveIntensity: 0.26, roughness: 0.88 });
  const clouds = [];
  for (let i = 0; i < 22; i++) {
    const cg = new THREE.Group();
    let cx = rng.range(-560, 560); const cz = rng.range(-520, 320);
    if (Math.abs(cx) < 95 && cz < -110) cx += cx < 0 ? -110 : 110;
    const mat = cx < terrain.seamX(cz) ? sunC : nightC, n = 3 + (i % 3);
    for (let p = 0; p < n; p++) {
      const pf = new THREE.Mesh(new THREE.SphereGeometry(rng.range(12, 22), 10, 8), mat);
      pf.scale.set(1.5, 0.55, 1.05); pf.position.set((p - (n - 1) * 0.5) * 18, (p % 2) * 3.5, rng.range(-6, 6));
      cg.add(pf);
    }
    cg.position.set(cx, rng.range(120, 184), cz); root.add(cg);
    clouds.push({ mesh: cg, baseX: cx, speed: rng.range(1.4, 3.2) });
  }

  // 2. Ethereal ground-hugging Terminator Seam Mist & Floating Dual-Pole Seam Crystals (no harsh flat glass wall!)
  const vSegs = 56, vPos = [], vUv = [], vIdx = [];
  for (let i = 0; i <= vSegs; i++) {
    const t = i / vSegs, z = -420 + 700 * t, x = terrain.seamX(z), y0 = terrain.groundHeight(x, z) - 1;
    vPos.push(x, y0, z, x, y0 + 26, z); vUv.push(t * 16, 0, t * 16, 1);
    if (i < vSegs) { const b = i * 2; vIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const vGeo = new THREE.BufferGeometry();
  vGeo.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
  vGeo.setAttribute('uv', new THREE.Float32BufferAttribute(vUv, 2));
  vGeo.setIndex(vIdx);
  const veilU = { uTime: { value: 0 } };
  const seamMist = new THREE.Mesh(vGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: veilU,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float f=smoothstep(0.,.18,vUv.y)*pow(1.-vUv.y,2.2);float s=.45+.55*sin(vUv.x*5.5-uTime*1.1)*cos(vUv.y*6.-uTime*1.5);vec3 c=mix(vec3(1.,.76,.36),vec3(.34,.92,1.),.5+.5*sin(vUv.x*1.8+uTime*.5));gl_FragColor=vec4(c,f*s*.24);}`,
  }));
  root.add(seamMist);

  // Floating luminous mineral stones hovering along the central canyon seam
  const floatRocks = [];
  const fGold = new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0x9e5608, emissiveIntensity: 0.6, roughness: 0.25 });
  const fCyan = new THREE.MeshStandardMaterial({ color: 0x56f2ff, emissive: 0x107ea8, emissiveIntensity: 0.6, roughness: 0.25 });
  for (let i = 0; i < 16; i++) {
    const fz = -340 + i * 38, fx = terrain.seamX(fz) + (i % 2 === 0 ? -16 : 16);
    const fy = terrain.groundHeight(fx, fz) + rng.range(7, 16);
    const rock = new THREE.Mesh(new THREE.OctahedronGeometry(rng.range(1.1, 2.0), 0), i % 2 === 0 ? fGold : fCyan);
    rock.position.set(fx, fy, fz); root.add(rock);
    floatRocks.push({ mesh: rock, baseY: fy, ph: i * 0.9 });
  }

  // 3. Two stylized outlined Survey Airships patrolling the sunlit & aurora skies
  const hull = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.4 });
  const finO = new THREE.MeshStandardMaterial({ color: 0xff7a2b, emissive: 0x6b2204, emissiveIntensity: 0.3 });
  const finC = new THREE.MeshStandardMaterial({ color: 0x4aefff, emissive: 0x0f7594, emissiveIntensity: 0.35 });
  const cab = new THREE.MeshStandardMaterial({ color: 0x26344a, roughness: 0.45, metalness: 0.55 });
  const airships = [];
  for (let i = 0; i < 2; i++) {
    const sh = new THREE.Group(), fm = i === 0 ? finO : finC;
    const bal = addToonOutline(new THREE.Mesh(new THREE.SphereGeometry(7.2, 16, 12), hull), 1.03);
    bal.scale.set(0.72, 0.75, 2.35);
    const st = new THREE.Mesh(new THREE.TorusGeometry(5.3, 0.4, 8, 22), fm); st.rotation.y = Math.PI / 2;
    const gon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 7.6), cab); gon.position.y = -6.5;
    const vf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 5.2), fm); vf.position.set(0, 0.8, -14.5);
    const hf = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 4.6), fm); hf.position.set(0, 0, -14.5);
    const bc = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffcb52 : 0x56f4ff })); bc.position.set(0, -8.1, 2.5);
    sh.add(bal, st, gon, vf, hf, bc); root.add(sh);
    airships.push({ mesh: sh, cx: i === 0 ? -138 : 152, cz: i === 0 ? -95 : -115, rx: 112, rz: 115, alt: i === 0 ? 96 : 108, angle: i === 0 ? 1.05 : 2.55, speed: i === 0 ? 0.055 : -0.048 });
  }

  // 4. Flocking sky birds & 6 Thermal Updraft / Aurora Vortex columns
  const bGold = new THREE.MeshBasicMaterial({ color: 0xffe49e, side: THREE.DoubleSide }), bCyan = new THREE.MeshBasicMaterial({ color: 0x8ef7ff, side: THREE.DoubleSide });
  const wGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.8), new THREE.Vector3(2.4, 0, -0.3), new THREE.Vector3(0, 0, -0.6)]);
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Group(), m = i % 2 === 0 ? bGold : bCyan, lw = new THREE.Mesh(wGeo, m), rw = new THREE.Mesh(wGeo, m);
    rw.scale.x = -1; b.add(lw, rw); root.add(b);
    birds.push({ group: b, lw, rw, cx: (i % 2 === 0 ? -1 : 1) * rng.range(35, 165), cz: rng.range(-160, 175), r: rng.range(24, 58), y: rng.range(36, 68), a: rng.range(0, 6.28), spd: rng.range(0.32, 0.58), ph: rng.range(0, 6.28) });
  }

  const ventRings = [];
  for (const vent of THERMAL_VENTS) {
    const vg = new THREE.Group(), gy = terrain.surfaceHeight(vent.x, vent.z), col = vent.zone === 'sun' ? 0xffcb57 : 0x52f2ff;
    vg.position.set(vent.x, gy, vent.z);
    const cm = new THREE.Mesh(new THREE.CylinderGeometry(vent.radius * 0.42, vent.radius * 0.56, vent.topHeight, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    cm.position.y = vent.topHeight * 0.5; vg.add(cm);
    const rings = [];
    for (let k = 0; k < 4; k++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(vent.radius * (0.46 + k * 0.08), 0.36, 8, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.84 }));
      r.rotation.x = Math.PI / 2; r.position.y = 6 + (k / 4) * (vent.topHeight - 10); vg.add(r); rings.push(r);
    }
    root.add(vg); ventRings.push({ vent, rings });
  }

  return {
    update(dt, elapsed) {
      veilU.uTime.value = elapsed;
      seamMist.position.x = terrain.getLibration();
      for (const c of clouds) c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.045 * c.speed) * 28;
      for (const fr of floatRocks) { fr.mesh.position.y = fr.baseY + Math.sin(elapsed * 1.9 + fr.ph) * 1.4; fr.mesh.rotation.y += dt * 0.8; }
      for (const s of airships) {
        s.angle += s.speed * dt;
        s.mesh.position.set(s.cx + Math.cos(s.angle) * s.rx, s.alt + Math.sin(elapsed * 0.8 + s.angle) * 2.2, s.cz + Math.sin(s.angle) * s.rz);
        s.mesh.rotation.y = Math.atan2(-Math.sin(s.angle) * s.rx * Math.sign(s.speed), Math.cos(s.angle) * s.rz * Math.sign(s.speed));
      }
      for (const b of birds) {
        b.a += b.spd * dt;
        b.group.position.set(b.cx + Math.cos(b.a) * b.r, b.y + Math.sin(elapsed * 1.4 + b.ph) * 2.5, b.cz + Math.sin(b.a) * b.r);
        b.group.rotation.y = Math.atan2(-Math.sin(b.a), Math.cos(b.a));
        const fl = Math.sin(elapsed * 9.5 + b.ph) * 0.55; b.lw.rotation.z = fl; b.rw.rotation.z = -fl;
      }
      for (const vr of ventRings) for (let k = 0; k < vr.rings.length; k++) {
        const r = vr.rings[k], ph = (elapsed * 0.24 + k * 0.25) % 1, sc = 0.82 + Math.sin(ph * Math.PI) * 0.32;
        r.position.y = 5 + ph * (vr.vent.topHeight - 8); r.scale.set(sc, sc, 1); r.material.opacity = Math.sin(ph * Math.PI) * 0.86;
      }
    },
  };
}
