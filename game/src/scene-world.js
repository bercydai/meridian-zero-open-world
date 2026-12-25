// World environment: libration-reactive split terminator sky, aurora curtains, textured terrain,
// shimmering mirror water/ice, natural arches, dense roadside wildflowers, pebbles, golden grass & frosted pines.
import * as THREE from 'three';
import { LANDMARK_SPECS, WATER_LEVEL, WORLD_SIZE } from './config.js';
import { createRng } from './rng.js';
import { createGlowTexture, createTerrainDetailTexture } from './textures.js';

export function buildWorldEnvironment(scene, terrain, worldData) {
  scene.fog = new THREE.FogExp2(0x2a3852, 0.00044);
  scene.add(new THREE.HemisphereLight(0xe2f0ff, 0x85583a, 1.24));

  const sunLight = new THREE.DirectionalLight(0xffd699, 2.25);
  sunLight.position.set(-420, 235, -80); sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 60; sunLight.shadow.camera.far = 1200; sunLight.shadow.bias = -0.0005;
  Object.assign(sunLight.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340 });
  scene.add(sunLight);
  const frostLight = new THREE.DirectionalLight(0x7aeaff, 1.32); frostLight.position.set(420, 250, 140); scene.add(frostLight);

  const softGlowTex = createGlowTexture(), detailTex = createTerrainDetailTexture();
  const skyU = { uTime: { value: 0 }, uLib: { value: 0 }, uSunDir: { value: new THREE.Vector3(-0.74, 0.24, -0.62).normalize() } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1260, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uLib;uniform vec3 uSunDir;varying vec3 vD;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.),sd=smoothstep(-.34,.34,d.x-uLib*.25);vec3 sS=mix(mix(vec3(1.,.8,.44),vec3(.94,.5,.26),smoothstep(0.,.26,h)),vec3(.26,.25,.46),smoothstep(.22,.78,h));vec3 nS=mix(mix(vec3(.14,.54,.74),vec3(.07,.24,.45),smoothstep(0.,.24,h)),vec3(.03,.08,.22),smoothstep(.2,.74,h));vec3 c=mix(sS,nS,sd);float sun=max(dot(d,uSunDir),0.);c+=vec3(1.,.85,.5)*pow(sun,12.)*.65+vec3(1.,.98,.88)*smoothstep(.996,.9986,sun)*1.45;if(h>.06&&sd>.22){float s=H(floor(vec2(atan(d.z,d.x)*150.,asin(clamp(d.y,-1.,1.))*150.)));if(s>.992)c+=vec3(.84,.96,1.)*(.65+.35*sin(uTime*2.4+s*80.))*sd*smoothstep(.06,.3,h);float b1=exp(-pow((h-.27-sin(d.z*8.+uTime*.4)*.04-cos(d.x*9.-uTime*.3)*.03)*13.,2.)),b2=exp(-pow((h-.4-sin(d.z*13.-uTime*.5)*.025)*11.,2.));c+=(vec3(.14,.98,.82)*b1+vec3(.48,.42,1.)*b2*.85)*(.55+.45*sin(d.z*56.+d.x*32.+uTime*.9))*sd*.68;}gl_FragColor=vec4(c,1.);}`,
  }));
  scene.add(skyDome);

  const aMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: skyU.uTime },
    vertexShader: `uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.x*11.+uTime*.55)*28.;p.z+=cos(uv.x*7.5-uTime*.42)*20.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float v=smoothstep(0.,.14,vUv.y)*pow(1.-vUv.y,1.65),e=smoothstep(0.,.16,vUv.x)*(1.-smoothstep(.84,1.,vUv.x)),r=.42+.58*pow(.5+.5*sin(vUv.x*92.+uTime*1.1),2.);gl_FragColor=vec4(mix(vec3(.12,.98,.82),vec3(.46,.4,1.),smoothstep(.15,.85,vUv.y)),v*e*r*.34);}`,
  });
  for (let i = 0; i < 3; i++) {
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(820, 120, 64, 6), aMat);
    rb.position.set(275 + i * 85, 182 + i * 26, -245 - i * 95); rb.rotation.y = -0.45 + i * 0.16; scene.add(rb);
  }

  const tGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 216, 216); tGeo.rotateX(-Math.PI / 2);
  const pos = tGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrain.groundHeight(pos.getX(i), pos.getZ(i)));
  tGeo.computeVertexNormals();
  const nrm = tGeo.attributes.normal, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), [r, g, b] = terrain.terrainColor(x, z, y, 1 - Math.max(0, Math.min(1, nrm.getY(i))));
    const st = (0.95 + 0.05 * Math.sin(y * 1.35)) * 1.07;
    cols[i * 3] = Math.min(1, r * st); cols[i * 3 + 1] = Math.min(1, g * st); cols[i * 3 + 2] = Math.min(1, b * st);
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const tMesh = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: detailTex, roughness: 0.84, metalness: 0.05 }));
  tMesh.receiveShadow = true; scene.add(tMesh);

  const wGeo = new THREE.PlaneGeometry(WORLD_SIZE * 0.98, WORLD_SIZE * 0.98, 40, 40); wGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wGeo, new THREE.ShaderMaterial({
    transparent: true, uniforms: { uTime: skyU.uTime, uLib: skyU.uLib },
    vertexShader: `varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float uTime,uLib;varying vec3 vW;void main(){float sm=sin(vW.z*.0054)*26.+cos(vW.z*.011)*10.+uLib*48.,sd=smoothstep(-32.,32.,vW.x-sm),rp=sin(vW.x*.18+uTime*1.7)*cos(vW.z*.16-uTime*1.3),fm=smoothstep(.76,.95,abs(sin(vW.x*.1+vW.z*.08+uTime*.4)));gl_FragColor=vec4(mix(vec3(.98,.66,.28)+vec3(.22,.18,.08)*rp+vec3(.2,.18,.12)*fm,vec3(.18,.7,.94)+vec3(.34,.4,.46)*fm,sd),.92);}`,
  }));
  water.position.y = WATER_LEVEL; scene.add(water);

  const rng = createRng(worldData.seed ^ 0x99123), dummy = new THREE.Object3D();
  const sunRock = new THREE.MeshStandardMaterial({ color: 0xe28644, roughness: 0.78 });
  const sunCap = new THREE.MeshStandardMaterial({ color: 0xf6bc70, roughness: 0.72 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xeba938, emissive: 0x452804, emissiveIntensity: 0.16, roughness: 0.85, side: THREE.DoubleSide });
  const flwSunMat = new THREE.MeshBasicMaterial({ color: 0xff6e40 });
  const flwIceMat = new THREE.MeshBasicMaterial({ color: 0x70f5ff });
  const pebMat = new THREE.MeshStandardMaterial({ color: 0x8a7d72, roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a362e, roughness: 0.88 });
  const pineLeaf = new THREE.MeshStandardMaterial({ color: 0x266f80, roughness: 0.74 });
  const pineSnow = new THREE.MeshStandardMaterial({ color: 0xe6f8ff, roughness: 0.58 });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0x78f4ff, emissive: 0x1a82bd, emissiveIntensity: 0.58, roughness: 0.15, metalness: 0.28, transparent: true, opacity: 0.88 });
  const basalt = new THREE.MeshStandardMaterial({ color: 0x3b4760, roughness: 0.72, metalness: 0.25 });

  // Natural sandstone arches & canyon river ice-floes
  for (const [ax, az, rot, sc] of [[-96, 128, 0.4, 1.15], [-162, 86, -0.35, 1.35], [-134, -68, 0.7, 1.4], [-240, -26, 0.15, 1.25], [-92, -162, -0.5, 1.2]]) {
    const a = new THREE.Mesh(new THREE.TorusGeometry(11 * sc, 2.4 * sc, 7, 16, Math.PI), sunRock);
    a.position.set(ax, terrain.groundHeight(ax, az) - 1, az); a.rotation.y = rot; a.castShadow = true; scene.add(a);
  }
  for (let i = 0; i < 12; i++) {
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(rng.range(3.5, 7), rng.range(4, 7.5), 0.7, 6), pineSnow);
    floe.position.set(rng.range(24, 185), WATER_LEVEL + 0.15, rng.range(-18, 86));
    scene.add(floe);
  }

  const sunProps = worldData.props.filter((p) => p.zone === 'sun'), nightProps = worldData.props.filter((p) => p.zone === 'night');
  const sB = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 2.2, 6.2, 7), sunRock, Math.max(1, sunProps.length));
  const sC = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.4, 1.4, 1.9, 7), sunCap, Math.max(1, sunProps.length));
  sunProps.forEach((p, i) => {
    dummy.position.set(p.x, p.y + p.scale * 2.6, p.z); dummy.rotation.set(0, p.rotY, 0); dummy.scale.set(p.scale, p.scale, p.scale); dummy.updateMatrix(); sB.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, p.y + p.scale * 6.2, p.z); dummy.scale.set(p.scale * 1.1, p.scale, p.scale * 1.1); dummy.updateMatrix(); sC.setMatrixAt(i, dummy.matrix);
  });
  sB.count = sC.count = sunProps.length; scene.add(sB, sC);

  const iceGeo = new THREE.OctahedronGeometry(2.2, 0); iceGeo.scale(0.58, 2.7, 0.58);
  const nIce = new THREE.InstancedMesh(iceGeo, iceMat, Math.max(1, nightProps.length));
  nightProps.forEach((p, i) => {
    dummy.position.set(p.x, p.y + p.scale * 3.6, p.z); dummy.rotation.set((p.variant - 1) * 0.14, p.rotY, (p.variant - 1) * 0.12);
    dummy.scale.set(p.scale, p.scale * 1.2, p.scale); dummy.updateMatrix(); nIce.setMatrixAt(i, dummy.matrix);
  });
  nIce.count = nightProps.length; scene.add(nIce);

  // Dense living flora: grass tufts, snow pines, plus foreground wildflowers & stepping pebbles!
  const grassPts = [], pinePts = [], flwSun = [], flwIce = [], pebPts = [];
  for (let t = 0; t < 2400 && (grassPts.length < 180 || pinePts.length < 140); t++) {
    const fx = rng.range(-460, 460), fz = rng.range(-410, 310), fy = terrain.groundHeight(fx, fz);
    if (fy < WATER_LEVEL + 1.2 || terrain.roadProximity(fx, fz).dist < 8.4) continue;
    if (LANDMARK_SPECS.some((lm) => Math.hypot(fx - lm.x, fz - lm.z) < lm.flatRadius * 0.82)) continue;
    if (fx < terrain.seamX(fz) + 8 && grassPts.length < 180) grassPts.push({ x: fx, y: fy, z: fz, s: rng.range(0.8, 1.9), r: rng.range(0, 3.14) });
    else if (fx >= terrain.seamX(fz) + 8 && pinePts.length < 140) pinePts.push({ x: fx, y: fy, z: fz, s: rng.range(0.9, 1.9), r: rng.range(0, 6.28) });
  }
  // Roadside & Outpost meadow wildflowers + pebbles so foreground ground pops with handcrafted life!
  for (let i = 0; i < 160; i++) {
    const nearOutpost = i < 75;
    const fx = nearOutpost ? rng.range(-38, 38) : rng.range(-240, 240);
    const fz = nearOutpost ? rng.range(180, 242) : rng.range(-180, 220);
    const fy = terrain.groundHeight(fx, fz);
    if (fy < WATER_LEVEL + 1.0 || terrain.roadProximity(fx, fz).dist < 6.4) continue;
    const item = { x: fx, y: fy, z: fz, s: rng.range(0.7, 1.4) };
    if (i % 3 === 0) pebPts.push(item);
    else if (fx < terrain.seamX(fz)) flwSun.push(item);
    else flwIce.push(item);
  }

  const gInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 2.3, 5), grassMat, Math.max(1, grassPts.length));
  grassPts.forEach((g, i) => { dummy.position.set(g.x, g.y + g.s * 0.9, g.z); dummy.rotation.set(0.12, g.r, 0.08); dummy.scale.set(g.s * 1.3, g.s, g.s * 1.3); dummy.updateMatrix(); gInst.setMatrixAt(i, dummy.matrix); });
  gInst.count = grassPts.length; scene.add(gInst);

  const fGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const fS = new THREE.InstancedMesh(fGeo, flwSunMat, Math.max(1, flwSun.length));
  flwSun.forEach((f, i) => { dummy.position.set(f.x, f.y + 0.45, f.z); dummy.rotation.set(0, i, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); fS.setMatrixAt(i, dummy.matrix); });
  fS.count = flwSun.length; scene.add(fS);

  const fI = new THREE.InstancedMesh(fGeo, flwIceMat, Math.max(1, flwIce.length));
  flwIce.forEach((f, i) => { dummy.position.set(f.x, f.y + 0.45, f.z); dummy.rotation.set(0, i, 0); dummy.scale.setScalar(f.s); dummy.updateMatrix(); fI.setMatrixAt(i, dummy.matrix); });
  fI.count = flwIce.length; scene.add(fI);

  const pebInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.65, 0), pebMat, Math.max(1, pebPts.length));
  pebPts.forEach((p, i) => { dummy.position.set(p.x, p.y + 0.2, p.z); dummy.rotation.set(i, i * 0.7, 0); dummy.scale.set(p.s * 1.4, p.s * 0.55, p.s * 1.2); dummy.updateMatrix(); pebInst.setMatrixAt(i, dummy.matrix); });
  pebInst.count = pebPts.length; scene.add(pebInst);

  const trk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.52, 3.2, 6), trunkMat, Math.max(1, pinePts.length));
  const fol = new THREE.InstancedMesh(new THREE.ConeGeometry(2.8, 7.8, 6), pineLeaf, Math.max(1, pinePts.length));
  const snw = new THREE.InstancedMesh(new THREE.ConeGeometry(1.9, 4.4, 6), pineSnow, Math.max(1, pinePts.length));
  pinePts.forEach((p, i) => {
    dummy.rotation.set(0, p.r, 0); dummy.scale.set(p.s, p.s, p.s);
    dummy.position.set(p.x, p.y + p.s * 1.5, p.z); dummy.updateMatrix(); trk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, p.y + p.s * 5.8, p.z); dummy.updateMatrix(); fol.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, p.y + p.s * 8.4, p.z); dummy.updateMatrix(); snw.setMatrixAt(i, dummy.matrix);
  });
  trk.count = fol.count = snw.count = pinePts.length; scene.add(trk, fol, snw);

  const postGeo = new THREE.CylinderGeometry(0.16, 0.22, 3.4, 6), lampGeo = new THREE.SphereGeometry(0.36, 8, 8);
  const flagGeo = new THREE.PlaneGeometry(1.4, 0.72); flagGeo.translate(0.7, 0, 0);
  const fG = new THREE.MeshBasicMaterial({ color: 0xff9436, side: THREE.DoubleSide }), fC = new THREE.MeshBasicMaterial({ color: 0x45e8ff, side: THREE.DoubleSide });
  const lG = new THREE.MeshBasicMaterial({ color: 0xffd059 }), lC = new THREE.MeshBasicMaterial({ color: 0x62f5ff }), flags = [];
  for (const seg of terrain.roadSegments) {
    if (seg.kind === 'bridge') continue;
    const dx = seg.b.x - seg.a.x, dz = seg.b.z - seg.a.z, len = Math.hypot(dx, dz), steps = Math.max(2, Math.floor(len / 44)), nx = -dz / len, nz = dx / len;
    for (let i = 1; i < steps; i++) for (const side of [-1, 1]) {
      const px = seg.a.x + (dx * i) / steps + nx * side * 8.2, pz = seg.a.z + (dz * i) / steps + nz * side * 8.2, py = terrain.groundHeight(px, pz), isSun = px < terrain.seamX(pz);
      const p = new THREE.Mesh(postGeo, basalt); p.position.set(px, py + 1.6, pz); scene.add(p);
      const l = new THREE.Mesh(lampGeo, isSun ? lG : lC); l.position.set(px, py + 3.45, pz); scene.add(l);
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) { const fl = new THREE.Mesh(flagGeo, isSun ? fG : fC); fl.position.set(px, py + 2.75, pz); scene.add(fl); flags.push({ mesh: fl, ph: px * 0.1 + pz * 0.1 }); }
    }
  }

  const mN = 460, mP = new Float32Array(mN * 3), mC = new Float32Array(mN * 3);
  for (let i = 0; i < mN; i++) {
    const mx = (((i * 73.13) % 1) - 0.5) * 900, mz = (((i * 41.79) % 1) - 0.5) * 900, isSun = mx < terrain.seamX(mz);
    mP[i * 3] = mx; mP[i * 3 + 1] = terrain.surfaceHeight(mx, mz) + 4 + (i % 40); mP[i * 3 + 2] = mz;
    mC[i * 3] = isSun ? 1 : 0.48; mC[i * 3 + 1] = isSun ? 0.84 : 0.95; mC[i * 3 + 2] = isSun ? 0.42 : 1;
  }
  const mGeo = new THREE.BufferGeometry(); mGeo.setAttribute('position', new THREE.BufferAttribute(mP, 3)); mGeo.setAttribute('color', new THREE.BufferAttribute(mC, 3));
  const motes = new THREE.Points(mGeo, new THREE.PointsMaterial({ size: 2.3, map: softGlowTex, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(motes);

  return {
    skyUniforms: skyU,
    update(dt, elapsed, pPos) {
      const lib = terrain.getLibration() / 48;
      skyU.uTime.value = elapsed; skyU.uLib.value = lib;
      skyU.uSunDir.value.set(-0.74 + lib * 0.18, 0.24 + lib * 0.08, -0.62).normalize();
      skyDome.position.set(pPos.x, 0, pPos.z);
      sunLight.position.set(pPos.x - 240 + lib * 90, 220 + lib * 25, pPos.z - 120);
      sunLight.target.position.set(pPos.x, pPos.y, pPos.z); sunLight.target.updateMatrixWorld();
      motes.position.y = Math.sin(elapsed * 0.45) * 2;
      for (const f of flags) f.mesh.rotation.y = 0.45 + Math.sin(elapsed * 4.5 + f.ph) * 0.25;
    },
  };
}
