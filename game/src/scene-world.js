// World environment: painterly dual-pole sky (sun, frost moon & pinpoint stars), sparkling strait water,
// emerald oasis palms, transition forests, rock-pillar arrays, ice towers & terraced floating sky islands.
import * as THREE from 'three';
import { LANDMARK_SPECS, OASIS_LAKES, SKY_ISLANDS, VILLAGES, WATER_LEVEL, WORLD_SIZE } from './config.js';
import { createRng } from './rng.js';
import { basM, cone, createTerrainDetailTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, PlaneGeometry: Pl, OctahedronGeometry: Oct, DodecahedronGeometry: Dod, ShaderMaterial: ShM, BufferAttribute: BA, Vector3: V3, DirectionalLight: DirL, Object3D, InstancedMesh, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, hypot, min, max, abs, floor, PI } = Math;

export function buildWorldEnvironment(scene, terrain, worldData) {
  scene.fog = new THREE.FogExp2(0x70839d, 0.00048);
  scene.add(new THREE.HemisphereLight(0xf6f8ff, 0x8e6b4c, 1.35));

  const sunLight = new DirL(0xffe2b0, 2.25);
  sunLight.position.set(-420, 210, -110); sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048); sunLight.shadow.camera.near = 60; sunLight.shadow.camera.far = 1200; sunLight.shadow.bias = -0.0005;
  Object.assign(sunLight.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340 });
  scene.add(sunLight);
  const frostLight = new DirL(0x8be8ff, 1.2); frostLight.position.set(420, 240, 140); scene.add(frostLight);

  const skyU = { uTime: { value: 0 }, uLib: { value: 0 }, uSun: { value: new V3(-0.33, 0.23, -0.91).normalize() }, uMoon: { value: new V3(0.34, 0.25, -0.9).normalize() } };
  const skyDome = new Mesh(sph(1260, 48, 32), new ShM({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uLib;uniform vec3 uSun,uMoon;varying vec3 vD;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.),side=smoothstep(-.34,.34,d.x-uLib*.24);vec3 col=mix(mix(mix(vec3(1.,.86,.62),vec3(.96,.62,.42),smoothstep(0.,.24,h)),vec3(.38,.44,.66),smoothstep(.22,.78,h)),mix(mix(vec3(.44,.78,.90),vec3(.16,.40,.62),smoothstep(0.,.24,h)),vec3(.07,.15,.32),smoothstep(.20,.76,h)),side);float band=smoothstep(.03,.14,h)*(1.-smoothstep(.18,.40,h)),wisp=smoothstep(.45,.92,sin(d.x*11.+d.z*7.+sin(h*26.)*1.4+uTime*.08)*.5+.5);col=mix(col,mix(vec3(1.,.93,.80),vec3(.78,.95,1.),side),band*wisp*.22);float sD=max(dot(d,uSun),0.),mD=max(dot(d,uMoon),0.);col+=vec3(1.,.86,.52)*pow(sD,16.)*.52+vec3(1.,.98,.88)*smoothstep(.9942,.9964,sD)*1.25+vec3(.52,.92,1.)*pow(mD,24.)*.34+vec3(.92,.98,1.)*smoothstep(.9962,.9978,mD)*.95;if(h>.10&&side>.30){vec2 sg=vec2(atan(d.z,d.x)*260.,asin(clamp(d.y,-1.,1.))*260.);float st=hash(floor(sg));if(st>.992)col+=vec3(.88,.96,1.)*smoothstep(.18,0.,length(fract(sg)-.5))*(.6+.4*sin(uTime*2.4+st*80.))*side*smoothstep(.10,.30,h);col+=vec3(.24,.96,.88)*exp(-pow((h-.29-sin(d.z*7.+uTime*.35)*.035)*14.,2.))*(.55+.45*sin(d.z*42.+uTime*.7))*side*.40;}gl_FragColor=vec4(col,1.);}`,
  }));
  scene.add(skyDome);

  const auroraMat = new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false, uniforms: { uTime: skyU.uTime },
    vertexShader: `uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.x*9.+uTime*.45)*24.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float v=smoothstep(0.,.18,vUv.y)*pow(1.-vUv.y,1.8),e=smoothstep(0.,.18,vUv.x)*(1.-smoothstep(.82,1.,vUv.x)),r=.45+.55*sin(vUv.x*64.+uTime*.9);gl_FragColor=vec4(mix(vec3(.22,.96,.85),vec3(.52,.52,1.),vUv.y),v*e*r*.20);}`,
  });
  for (let i = 0; i < 2; i++) scene.add(at(new Pl(780, 110, 48, 4), auroraMat, 290 + i * 95, 195 + i * 28, -280 - i * 100, 0, -0.42 + i * 0.18));

  const tGeo = new Pl(WORLD_SIZE, WORLD_SIZE, 216, 216); tGeo.rotateX(-PI / 2);
  const pos = tGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrain.groundHeight(pos.getX(i), pos.getZ(i)));
  tGeo.computeVertexNormals();
  const nrm = tGeo.attributes.normal, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), [r, g, b] = terrain.terrainColor(x, z, y, 1 - max(0, min(1, nrm.getY(i)))), s = 0.97 + 0.03 * sin(y * 1.25);
    cols[i * 3] = min(1, r * s); cols[i * 3 + 1] = min(1, g * s); cols[i * 3 + 2] = min(1, b * s);
  }
  tGeo.setAttribute('color', new BA(cols, 3));
  const terrainMesh = new Mesh(tGeo, stdM(0xffffff, 0.86, { vertexColors: true, map: createTerrainDetailTexture(), metalness: 0.04 }));
  terrainMesh.receiveShadow = true; scene.add(terrainMesh);

  const wGeo = new Pl(WORLD_SIZE * 0.98, WORLD_SIZE * 0.98, 40, 40); wGeo.rotateX(-PI / 2);
  const water = new Mesh(wGeo, new ShM({
    transparent: true, uniforms: { uTime: skyU.uTime, uLib: skyU.uLib },
    vertexShader: `varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float uTime,uLib;varying vec3 vW;void main(){float sm=sin((vW.z-208.)*.0064)*14.+sin((vW.z-36.)*.013)*3.5+1.8+uLib*48.,side=smoothstep(-34.,34.,vW.x-sm),rp=sin(vW.x*.22+uTime*1.6)*cos(vW.z*.20-uTime*1.3),glint=smoothstep(.72,.96,abs(sin(vW.x*.14+vW.z*.11+uTime*.55)));gl_FragColor=vec4(mix(vec3(.24,.76,.72)+vec3(.18,.14,.06)*rp,vec3(.18,.68,.88)+vec3(.12,.18,.22)*rp,side)+vec3(.28,.30,.26)*glint,.91);}`,
  }));
  water.position.y = WATER_LEVEL; scene.add(water);

  const rng = createRng(worldData.seed ^ 0x99123), d = new Object3D();
  const sunRock = stdM(0xd97d42, 0.8), sunDark = stdM(0xb86234, 0.82), sunCap = stdM(0xf2bf7e, 0.72);
  const grassMat = stdM(0xdca546, 0.86, { side: DoubleSide }), palmMat = stdM(0x339958, 0.7, { side: DoubleSide });
  const amberLeaf = stdM(0xdc8834, 0.76), emeraldLeaf = stdM(0x348a5b, 0.76), trunkMat = stdM(0x624432, 0.88);
  const pineLeaf = stdM(0x256874, 0.76), pineSnow = stdM(0xeaf7fc, 0.58), basalt = stdM(0x45536b, 0.74, { metalness: 0.2 }), frostCrag = stdM(0x6f94b6, 0.62);
  const iceMat = stdM(0x82efff, 0.18, { emissive: 0x1a72a6, emissiveIntensity: 0.42, metalness: 0.22, transparent: true, opacity: 0.86 });

  const addClusters = (list, isIce) => {
    const iceRing = isIce ? basM(0x8ef5ff, { transparent: true, opacity: 0.62 }) : null;
    for (const [cx, cz, cnt] of list) for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * 6.28 + (isIce ? cz * 0.04 : cx * 0.03), rad = k ? rng.range(10, 20) : 0;
      const px = cx + cos(a) * rad, pz = cz + sin(a) * rad, py = terrain.groundHeight(px, pz);
      if (py < WATER_LEVEL + (isIce ? -1 : 0.5) || terrain.roadProximity(px, pz).dist < 14) continue;
      const h = k ? rng.range(20, 38) : rng.range(36, 58), r = k ? rng.range(2.5, 4) : rng.range(4, 5.6), g = new Group(); g.position.set(px, py - 2, pz);
      if (isIce) { g.add(at(cone(r, h, 6), iceMat, 0, h * 0.5, 0, k % 2 ? 0.05 : -0.04, k * 1.1, 0.04)); if (!k) g.add(at(tor(r * 1.32, 0.36, 8, 24), iceRing, 0, h * 0.62, 0, PI / 2)); }
      else g.add(at(cyl(r * 0.68, r * 1.15, h, 7), sunRock, 0, h * 0.5, 0, 0, 0, 0, 1.025, true), at(cyl(r * 1.12, r * 1.02, h * 0.12, 7), sunDark, 0, h * 0.36), at(cyl(r * 1.12, r * 1.02, h * 0.12, 7), sunDark, 0, h * 0.68), at(cyl(r * 1.35, r * 0.82, 4, 7), sunCap, 0, h + 1.4, 0, 0, 0, 0, 1.025));
      scene.add(g);
    }
  };
  addClusters([[-136, 86, 3], [-164, 48, 4], [-126, -48, 3], [-154, -134, 4], [-238, -58, 4], [-248, 92, 3]], false);
  for (const [ax, az, rot, sc] of [[-108, 120, 0.4, 1.15], [-164, 84, -0.35, 1.3], [-138, -68, 0.7, 1.35], [-240, -26, 0.15, 1.25]]) scene.add(at(tor(11 * sc, 2.3 * sc, 7, 16, PI), sunRock, ax, terrain.groundHeight(ax, az) - 1, az, 0, rot));
  addClusters([[132, 68, 3], [156, 38, 4], [128, -36, 3], [168, -78, 4], [120, -142, 4], [234, -52, 4], [244, 84, 3]], true);

  const skyIsles = [], wfMat = glowM(0x9cf7ff, 0.42, true), wfSun = glowM(0xffe8a6, 0.38, true);
  SKY_ISLANDS.forEach((sp, i) => {
    const g = new Group(), isSun = sp.zone === 'sun'; g.position.set(sp.x, sp.y, sp.z);
    const core = at(new Oct(2, 0), basM(isSun ? 0xffd266 : 0x6af2ff), 0, -sp.r * 0.92);
    g.add(at(cyl(sp.r * 1.02, sp.r * 0.94, 2.4, 8), isSun ? emeraldLeaf : pineSnow, 0, 1.2), at(cyl(sp.r * 0.92, sp.r * 0.62, sp.r * 0.42, 8), isSun ? sunRock : frostCrag, 0, -sp.r * 0.21), at(cyl(sp.r * 0.6, sp.r * 0.22, sp.r * 0.38, 7), isSun ? sunDark : basalt, 0, -sp.r * 0.6), at(tor(3.8, 0.58, 6, 14, PI), isSun ? sunCap : iceMat, 0, 2.3, 0, 0, i * 0.7), core);
    for (let t = 0; t < 3; t++) { const a = t * 2.1 + i, tr = sp.r * 0.5; g.add(at(cyl(0.3, 0.44, 2.5, 5), trunkMat, cos(a) * tr, 3.4, sin(a) * tr), at(cone(2.1, 5.2, 6), isSun ? amberLeaf : pineLeaf, cos(a) * tr, 6.5, sin(a) * tr)); }
    if (sp.hasWaterfall) { const fh = max(24, sp.y - terrain.groundHeight(sp.x, sp.z) - 4); g.add(at(new Pl(2.2, fh), isSun ? wfSun : wfMat, sp.r * 0.68, -fh * 0.5 + 1.2, sp.r * 0.3, 0, 0.6)); }
    const sats = [0, 1].map((k) => { const m = new Mesh(new Dod(1.5 + k * 0.4, 0), isSun ? sunCap : iceMat); g.add(m); return { mesh: m, r: sp.r + 5 + k * 4, ph: k * 2.5 + i }; });
    scene.add(g); skyIsles.push({ group: g, baseY: sp.y, ph: i * 1.3, core, sats });
  });

  for (const lk of OASIS_LAKES) {
    if (lk.kind === 'oasis') for (let p = 0; p < 18; p++) {
      const a = (p / 18) * 6.28 + 0.15, rad = rng.range(0.9, 1.34), px = lk.x + cos(a) * lk.rx * rad, pz = lk.z + sin(a) * lk.rz * rad, py = terrain.groundHeight(px, pz);
      if (py < WATER_LEVEL + 0.25 || terrain.roadProximity(px, pz).dist < 11) continue;
      const pg = new Group(), th = rng.range(7.5, 11.2); pg.position.set(px, py, pz);
      pg.add(at(cyl(0.3, 0.54, th, 6), trunkMat, 0, th * 0.5, 0, rng.range(-0.16, 0.16), 0, rng.range(-0.16, 0.16)));
      for (let f = 0; f < 6; f++) pg.add(at(cone(0.9, 4.6, 4), palmMat, cos(f * 1.05) * 1.6, th - 0.2, sin(f * 1.05) * 1.6, sin(f * 1.05) * 1.02, f * 1.05, -cos(f * 1.05) * 1.02));
      scene.add(pg);
    } else for (let i = 0; i < 6; i++) scene.add(at(cyl(rng.range(3, 5.8), rng.range(3.4, 6.2), 0.65, 6), pineSnow, lk.x + rng.range(-lk.rx * 0.5, lk.rx * 0.5), WATER_LEVEL + 0.12, lk.z + rng.range(-lk.rz * 0.5, lk.rz * 0.5)));
  }

  const setD = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.set(sx, sy, sz); };
  const addInst = (geo, mat, list, fn) => { const im = new InstancedMesh(geo, mat, max(1, list.length)); list.forEach((it, i) => { fn(it, i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.count = list.length; scene.add(im); };
  const sunP = worldData.props.filter((p) => p.zone === 'sun'), nightP = worldData.props.filter((p) => p.zone === 'night');
  addInst(cyl(1, 2.2, 6, 7), sunRock, sunP, (p) => setD(p.x, p.y + p.scale * 2.5, p.z, 0, p.rotY, 0, p.scale));
  addInst(cyl(2.3, 1.4, 1.8, 7), sunCap, sunP, (p) => setD(p.x, p.y + p.scale * 6, p.z, 0, p.rotY, 0, p.scale * 1.1, p.scale, p.scale * 1.1));
  const iceGeo = new Oct(2.1, 0); iceGeo.scale(0.56, 2.6, 0.56);
  addInst(iceGeo, iceMat, nightP, (p) => setD(p.x, p.y + p.scale * 3.4, p.z, (p.variant - 1) * 0.14, p.rotY, (p.variant - 1) * 0.12, p.scale, p.scale * 1.15, p.scale));

  const grassPts = [], sunTrees = [], pinePts = [], flwSun = [], flwIce = [];
  for (let t = 0; t < 4000 && (sunTrees.length < 155 || pinePts.length < 210 || grassPts.length < 180); t++) {
    const inBelt = t < 2300, fz = rng.range(-360, 215), sx = terrain.baseSeamX(fz);
    const fx = inBelt ? sx + (t % 2 ? rng.range(26, 155) : rng.range(-145, -26)) : rng.range(-460, 460), fy = terrain.groundHeight(fx, fz);
    if (fy < WATER_LEVEL + 1.2 || terrain.roadProximity(fx, fz).dist < 11.5 || (fz > 148 && abs(fx) < 36)) continue;
    if (LANDMARK_SPECS.some((lm) => hypot(fx - lm.x, fz - lm.z) < lm.flatRadius + 6) || VILLAGES.some((v) => hypot(fx - v.x, fz - v.z) < 22)) continue;
    if (fx < sx - 16 && sunTrees.length < 155 && (inBelt || rng.next() < 0.35)) sunTrees.push({ x: fx, y: fy, z: fz, s: rng.range(0.9, 1.85), r: rng.range(0, 6.28), em: rng.next() < 0.52 });
    else if (fx > sx + 16 && pinePts.length < 210) pinePts.push({ x: fx, y: fy, z: fz, s: rng.range(0.9, 1.95), r: rng.range(0, 6.28) });
    else if (grassPts.length < 180) grassPts.push({ x: fx, y: fy, z: fz, s: rng.range(0.7, 1.5), r: rng.range(0, 3.14) });
  }
  for (let i = 0; i < 120; i++) {
    const near = i < 54, fx = near ? rng.range(-34, 34) : rng.range(-220, 220), fz = near ? rng.range(172, 236) : rng.range(-180, 210), fy = terrain.groundHeight(fx, fz);
    if (fy < WATER_LEVEL + 1 || terrain.roadProximity(fx, fz).dist < 7.2) continue;
    (fx < terrain.baseSeamX(fz) ? flwSun : flwIce).push({ x: fx, y: fy, z: fz, s: rng.range(0.55, 1) });
  }

  addInst(cyl(0.32, 0.54, 3.8, 6), trunkMat, sunTrees, (p) => setD(p.x, p.y + p.s * 1.8, p.z, 0, p.r, 0, p.s));
  addInst(new Dod(3, 0), amberLeaf, sunTrees.filter((t) => !t.em), (p) => setD(p.x, p.y + p.s * 5.2, p.z, 0, p.r, 0, p.s * 1.12, p.s * 0.88, p.s * 1.12));
  addInst(new Dod(2.9, 0), emeraldLeaf, sunTrees.filter((t) => t.em), (p) => setD(p.x, p.y + p.s * 5, p.z, 0, p.r, 0, p.s * 1.08, p.s * 0.92, p.s * 1.08));
  addInst(cyl(0.3, 0.5, 3.2, 6), trunkMat, pinePts, (p) => setD(p.x, p.y + p.s * 1.5, p.z, 0, p.r, 0, p.s));
  addInst(cone(2.8, 8, 6), pineLeaf, pinePts, (p) => setD(p.x, p.y + p.s * 5.7, p.z, 0, p.r, 0, p.s));
  addInst(cone(1.9, 4.4, 6), pineSnow, pinePts, (p) => setD(p.x, p.y + p.s * 8.3, p.z, 0, p.r, 0, p.s));
  addInst(cone(0.95, 1.9, 5), grassMat, grassPts, (g) => setD(g.x, g.y + g.s * 0.75, g.z, 0.1, g.r, 0.08, g.s * 1.2, g.s, g.s * 1.2));
  const flwGeo = new Dod(0.32, 0);
  addInst(flwGeo, basM(0xf47a44), flwSun, (f, i) => setD(f.x, f.y + 0.32, f.z, 0, i, 0, f.s));
  addInst(flwGeo, basM(0x76eaff), flwIce, (f, i) => setD(f.x, f.y + 0.32, f.z, 0, i, 0, f.s));

  const postGeo = cyl(0.14, 0.19, 3, 6), lampGeo = sph(0.28, 8, 8), flagGeo = new Pl(1.3, 0.62); flagGeo.translate(0.65, 0, 0);
  const fGold = basM(0xeb8434, { side: DoubleSide }), fCyan = basM(0x45d8f5, { side: DoubleSide }), lGold = basM(0xffd56e), lCyan = basM(0x7af4ff), roadFlags = [];
  for (const seg of terrain.roadSegments) {
    if (seg.kind === 'bridge') continue;
    const dx = seg.b.x - seg.a.x, dz = seg.b.z - seg.a.z, len = hypot(dx, dz), steps = max(2, floor(len / 56)), nx = -dz / len, nz = dx / len;
    for (let i = 1; i < steps; i++) for (const side of [-1, 1]) {
      const px = seg.a.x + (dx * i) / steps + nx * side * 8.4, pz = seg.a.z + (dz * i) / steps + nz * side * 8.4, py = terrain.groundHeight(px, pz), isSun = px < terrain.baseSeamX(pz);
      scene.add(at(postGeo, basalt, px, py + 1.45, pz), at(lampGeo, isSun ? lGold : lCyan, px, py + 3.05, pz));
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) { const fl = at(flagGeo, isSun ? fGold : fCyan, px, py + 2.4, pz); scene.add(fl); roadFlags.push({ mesh: fl, ph: px * 0.1 + pz * 0.1 }); }
    }
  }

  return {
    skyUniforms: skyU,
    update(dt, elapsed, pPos) {
      const lib = terrain.getLibration() / 48;
      skyU.uTime.value = elapsed; skyU.uLib.value = lib;
      skyU.uSun.value.set(-0.33 + lib * 0.2, 0.23 + lib * 0.05, -0.91).normalize();
      skyU.uMoon.value.set(0.34 + lib * 0.16, 0.25 - lib * 0.04, -0.9).normalize();
      skyDome.position.set(pPos.x, 0, pPos.z);
      sunLight.position.set(pPos.x - 240 + lib * 95, 210 + lib * 22, pPos.z - 120);
      sunLight.target.position.set(pPos.x, pPos.y, pPos.z); sunLight.target.updateMatrixWorld();
      for (const f of roadFlags) f.mesh.rotation.y = 0.42 + sin(elapsed * 4.2 + f.ph) * 0.26;
      for (const si of skyIsles) {
        si.group.position.y = si.baseY + sin(elapsed * 0.7 + si.ph) * 1.6; si.core.rotation.y += dt;
        for (const sat of si.sats) { const a = elapsed * 0.28 + sat.ph; sat.mesh.position.set(cos(a) * sat.r, -2 + sin(a * 2) * 1.8, sin(a) * sat.r); sat.mesh.rotation.y += dt * 0.6; }
      }
    },
  };
}
