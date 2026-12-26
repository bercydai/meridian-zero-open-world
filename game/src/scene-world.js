// Dual-pole sky, GPU libration terrain shader, shoreline-foam & glacial-vein ice-bridge Strait water, and biome flora.
import * as THREE from 'three';
import { LANDMARK_SPECS, OASIS_LAKES, SKY_ISLANDS, VILLAGES, WATER_LEVEL, WORLD_SIZE } from './config.js';
import { createRng } from './rng.js';
import { addM, basM, cone, createTerrainDetailTexture, cyl, glowM, meshAt as at, sph, stdM, tor } from './textures.js';

const { Group, Mesh, PlaneGeometry: Pl, OctahedronGeometry: Oct, DodecahedronGeometry: Dod, ShaderMaterial: ShM, BufferAttribute: BA, Vector3: V3, DirectionalLight: DirL, Object3D, InstancedMesh, DoubleSide, AdditiveBlending } = THREE;
const { sin, cos, hypot, min, max, abs, floor, PI } = Math;

export function buildWorldEnvironment(scene, ter, wd) {
  scene.fog = new THREE.FogExp2(0x7c8ea8, 0.00042); scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x5c4738, 0.88));
  const sunL = new DirL(0xffdfb0, 2.58); sunL.position.set(-420, 134, -135); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
  Object.assign(sunL.shadow.camera, { near: 50, far: 960, left: -240, right: 240, top: 240, bottom: -240 }); sunL.shadow.bias = -0.0004; sunL.shadow.normalBias = 0.28; scene.add(sunL);
  const frL = new DirL(0x7ae2ff, 0.74); frL.position.set(420, 210, 140); scene.add(frL);

  const skyU = { uTime: { value: 0 }, uLib: { value: 0 }, uSun: { value: new V3(-0.33, 0.23, -0.91).normalize() }, uMoon: { value: new V3(0.34, 0.25, -0.9).normalize() } };
  const skyDome = new Mesh(sph(1260, 48, 32), new ShM({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uLib;uniform vec3 uSun,uMoon;varying vec3 vD;float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.),sd=smoothstep(-.34,.34,d.x-uLib*.28);vec3 c=mix(mix(mix(vec3(1.,.86,.62),vec3(.96,.62,.42),smoothstep(0.,.24,h)),vec3(.38,.44,.66),smoothstep(.22,.78,h)),mix(mix(vec3(.44,.78,.9),vec3(.16,.4,.62),smoothstep(0.,.24,h)),vec3(.07,.15,.32),smoothstep(.2,.76,h)),sd);float bd=smoothstep(.03,.14,h)*(1.-smoothstep(.18,.4,h)),ws=smoothstep(.45,.92,sin(d.x*11.+d.z*7.+sin(h*26.)*1.4+uTime*.08)*.5+.5);c=mix(c,mix(vec3(1.,.93,.8),vec3(.78,.95,1.),sd),bd*ws*.22);float sD=max(dot(d,uSun),0.),mD=max(dot(d,uMoon),0.);c+=vec3(1.,.84,.48)*(pow(sD,22.)*.54+pow(sD,5.)*.18)+vec3(1.,.98,.9)*smoothstep(.9981,.9988,sD)*1.35+vec3(.48,.9,1.)*(pow(mD,28.)*.38+pow(mD,7.)*.14)+vec3(.92,.98,1.)*smoothstep(.9985,.9991,mD)*1.1;if(h>.1&&sd>.3){vec2 sg=vec2(atan(d.z,d.x)*260.,asin(clamp(d.y,-1.,1.))*260.);float st=hsh(floor(sg));if(st>.992)c+=vec3(.88,.96,1.)*smoothstep(.18,0.,length(fract(sg)-.5))*(.6+.4*sin(uTime*2.4+st*80.))*sd*smoothstep(.1,.3,h);c+=vec3(.24,.96,.88)*exp(-pow((h-.29-sin(d.z*7.+uTime*.35)*.035)*14.,2.))*(.55+.45*sin(d.z*42.+uTime*.7))*sd*.42;}gl_FragColor=vec4(c,1.);}`,
  }));
  scene.add(skyDome);

  const auM = new ShM({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false, uniforms: { uTime: skyU.uTime },
    vertexShader: `uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.x*9.+uTime*.45)*24.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;void main(){float v=smoothstep(0.,.18,vUv.y)*pow(1.-vUv.y,1.8),e=smoothstep(0.,.18,vUv.x)*(1.-smoothstep(.82,1.,vUv.x)),r=.45+.55*sin(vUv.x*64.+uTime*.9);gl_FragColor=vec4(mix(vec3(.22,.96,.85),vec3(.52,.52,1.),vUv.y),v*e*r*.22);}`,
  });
  for (let i = 0; i < 2; i++) scene.add(at(new Pl(780, 110, 48, 4), auM, 290 + i * 95, 195 + i * 28, -280 - i * 100, 0, -0.42 + i * 0.18));

  const tG = new Pl(WORLD_SIZE, WORLD_SIZE, 216, 216); tG.rotateX(-PI / 2);
  const pos = tG.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, ter.groundHeight(pos.getX(i), pos.getZ(i)));
  tG.computeVertexNormals(); const nrm = tG.attributes.normal, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), [r, g, b] = ter.terrainColor(x, z, y, 1 - max(0, min(1, nrm.getY(i)))), s = 0.97 + 0.03 * sin(y * 1.25);
    cols[i * 3] = min(1, r * s); cols[i * 3 + 1] = min(1, g * s); cols[i * 3 + 2] = min(1, b * s);
  }
  tG.setAttribute('color', new BA(cols, 3));
  const tM = stdM(0xffffff, 0.85, { vertexColors: true, map: createTerrainDetailTexture(), metalness: 0.04 });
  tM.onBeforeCompile = (sh) => {
    sh.uniforms.uLib = skyU.uLib; sh.uniforms.uTime = skyU.uTime;
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = 'uniform float uLib,uTime;varying vec3 vWp;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float bS=sin((vWp.z-208.)*.0064)*14.+sin((vWp.z-36.)*.013)*3.5+1.8,sS=bS+uLib*48.;
      float sG=smoothstep(bS-6.,bS+12.,vWp.x)*(1.-smoothstep(sS-10.,sS+8.,vWp.x))*step(.05,uLib),iG=(1.-smoothstep(bS-12.,bS+6.,vWp.x))*smoothstep(sS-8.,sS+10.,vWp.x)*step(.05,-uLib);
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.96,.72,.38),sG*.58),vec3(.68,.92,1.),iG*.62)+mix(vec3(.24,.92,1.),vec3(1.,.78,.28),step(0.,uLib))*exp(-pow((vWp.x-sS)*.16,2.))*smoothstep(.04,.22,abs(uLib))*.34;`);
  };
  const tMesh = new Mesh(tG, tM); tMesh.receiveShadow = true; scene.add(tMesh);

  const wG = new Pl(WORLD_SIZE * 0.96, WORLD_SIZE * 0.96, 128, 128); wG.rotateX(-PI / 2);
  const wP = wG.attributes.position, wD = new Float32Array(wP.count);
  for (let i = 0; i < wP.count; i++) wD[i] = WATER_LEVEL - ter.groundHeight(wP.getX(i), wP.getZ(i));
  wG.setAttribute('aDepth', new BA(wD, 1));
  const water = new Mesh(wG, new ShM({
    transparent: true, uniforms: { uTime: skyU.uTime, uLib: skyU.uLib },
    vertexShader: `attribute float aDepth;varying vec3 vW;varying float vD;void main(){vD=aDepth;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform float uTime,uLib;varying vec3 vW;varying float vD;void main(){
      if(vD<-.3)discard;
      float sm=sin((vW.z-208.)*.0064)*14.+sin((vW.z-36.)*.013)*3.5+1.8+uLib*48.,sd=smoothstep(-38.,38.,vW.x-sm);
      vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-clamp(V.y,0.,1.),2.8);
      float sh=1.-smoothstep(0.,4.2,vD),wv=sin(vW.x*.22+uTime*1.4)*cos(vW.z*.19-uTime*1.1),fm=smoothstep(.62,.02,vD+wv*.12)*.86;
      vec3 c=mix(mix(vec3(.08,.38,.52),vec3(.22,.74,.72),sh),mix(vec3(.07,.28,.54),vec3(.24,.68,.88),sh),sd)+vec3(.06,.09,.07)*wv;
      c=mix(c,mix(vec3(.96,.78,.54),vec3(.48,.84,.98),sd),fr*.42);
      float gl=pow(max(0.,sin(vW.x*.18+vW.z*.11+uTime*.8)*cos(vW.x*.12-vW.z*.16-uTime*.6)),4.);
      c+=mix(vec3(1.,.88,.54),vec3(.72,.96,1.),sd)*gl*.46+vec3(.94,.98,1.)*fm;
      float stZ=34.+sin(vW.x*.0075)*26.+cos(vW.x*.015)*8.,inS=1.-smoothstep(34.,56.,abs(vW.z-stZ));
      float frz=smoothstep(-.22,-.42,uLib)*inS*(1.-smoothstep(240.,300.,abs(vW.x)));
      float c1=abs(sin(vW.x*.17+vW.z*.28+sin(vW.z*.09)*2.5)),c2=abs(sin(vW.x*.29-vW.z*.13+cos(vW.x*.08)*2.4)),c3=abs(sin(vW.x*.11-vW.z*.21+sin((vW.x+vW.z)*.06)*2.));
      float crk=smoothstep(.11,.015,min(c1,c2))*.56+smoothstep(.08,.01,c3)*.32;
      vec3 ic=mix(vec3(.24,.56,.8),vec3(.74,.92,.99),smoothstep(5.5,0.,vD)*.62+fr*.42)+vec3(.28,.34,.38)*crk+vec3(.22,.26,.28)*gl;
      c=mix(c,ic,frz*.94)+vec3(1.,.74,.26)*smoothstep(.22,.42,uLib)*inS*(.22+.12*sin(vW.x*.09-uTime*2.4));
      gl_FragColor=vec4(c,clamp(.88+fm*.12+frz*.1,0.,1.)*smoothstep(-.22,.18,vD));
    }`,
  }));
  water.position.y = WATER_LEVEL; scene.add(water);

  const rng = createRng(wd.seed ^ 0x99123), d = new Object3D();
  const sRk = stdM(0xd97d42, 0.8), sDk = stdM(0xb86234, 0.82), sCp = stdM(0xf2bf7e, 0.72), grM = stdM(0xdca546, 0.86, { side: DoubleSide });
  const plM = stdM(0x339958, 0.7, { side: DoubleSide }), amL = stdM(0xdc8834, 0.76), emL = stdM(0x348a5b, 0.76), tkM = stdM(0x624432, 0.88);
  const pnL = stdM(0x256874, 0.76), pnS = stdM(0xeaf7fc, 0.58), bas = stdM(0x45536b, 0.74, { metalness: 0.2 }), fCg = stdM(0x6f94b6, 0.62);
  const icM = stdM(0x82efff, 0.18, { emissive: 0x1a72a6, emissiveIntensity: 0.42, metalness: 0.22, transparent: true, opacity: 0.86 });

  const addCl = (list, isI) => {
    const iR = isI ? basM(0x8ef5ff, { transparent: true, opacity: 0.55 }) : null;
    for (const [cx, cz, cnt] of list) for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * 6.28 + (isI ? cz * 0.04 : cx * 0.03), rd = k ? rng.range(10, 20) : 0, px = cx + cos(a) * rd, pz = cz + sin(a) * rd, py = ter.groundHeight(px, pz);
      if (py < WATER_LEVEL + (isI ? -0.5 : 0.8) || ter.roadProximity(px, pz).dist < 14) continue;
      const h = k ? rng.range(20, 38) : rng.range(36, 58), r = k ? rng.range(2.5, 4) : rng.range(4, 5.6), g = new Group(); g.position.set(px, py - 2, pz);
      if (isI) { g.add(at(cone(r, h, 6), icM, 0, h * 0.5, 0, k % 2 ? 0.05 : -0.04, k * 1.1, 0.04)); if (!k) g.add(at(tor(r * 1.32, 0.34, 8, 24), iR, 0, h * 0.62, 0, PI / 2)); }
      else addM(g, [[cyl(r * 0.68, r * 1.15, h, 7), sRk, 0, h * 0.5, 0, 0, 0, 0, 1.025, true], [cyl(r * 1.12, r * 1.02, h * 0.12, 7), sDk, 0, h * 0.36], [cyl(r * 1.12, r * 1.02, h * 0.12, 7), sDk, 0, h * 0.68], [cyl(r * 1.35, r * 0.82, 4, 7), sCp, 0, h + 1.4, 0, 0, 0, 0, 1.025]]);
      scene.add(g);
    }
  };
  addCl([[-136, 86, 3], [-164, 48, 4], [-126, -48, 3], [-154, -134, 4], [-238, -58, 4], [-248, 92, 3]], false);
  for (const [ax, az, rot, sc] of [[-132, 128, 0.55, 1.05], [-164, 84, -0.35, 1.2], [-138, -68, 0.7, 1.25], [-240, -26, 0.15, 1.2]]) {
    const ag = new Group(); ag.position.set(ax, ter.groundHeight(ax, az) - 1, az); ag.rotation.y = rot;
    addM(ag, [[-10, 6.2, 4.2, 13], [10, 6.2, 4.2, 13]].map(([x, y, r, h]) => [cyl(r * 0.72, r * 1.15, h, 6), sRk, x * sc, y * sc, 0, 0, 0, x < 0 ? -0.14 : 0.14, 1.02]).concat([
      [cyl(2.6 * sc, 3 * sc, 11 * sc, 6), sDk, -5.2 * sc, 13.8 * sc, 0, 0, 0, -0.95], [cyl(2.6 * sc, 3 * sc, 11 * sc, 6), sDk, 5.2 * sc, 13.8 * sc, 0, 0, 0, 0.95],
      [cyl(3.2 * sc, 3.6 * sc, 11 * sc, 6), sCp, 0, 16.4 * sc, 0, 0, 0, PI / 2, 1.02],
    ])); scene.add(ag);
  }
  addCl([[132, 68, 3], [156, 38, 4], [128, -36, 3], [168, -78, 4], [120, -142, 4], [234, -52, 4], [244, 84, 3]], true);

  const isles = [], wfM = glowM(0x9cf7ff, 0.3, true), wfS = glowM(0xffe8a6, 0.26, true);
  SKY_ISLANDS.forEach((sp, i) => {
    const g = new Group(), isS = sp.zone === 'sun', cr = at(new Oct(2, 0), basM(isS ? 0xffd266 : 0x6af2ff), 0, -sp.r * 0.92); g.position.set(sp.x, sp.y, sp.z);
    addM(g, [[cyl(sp.r * 1.02, sp.r * 0.94, 2.4, 8), isS ? emL : pnS, 0, 1.2], [cyl(sp.r * 0.92, sp.r * 0.62, sp.r * 0.42, 8), isS ? sRk : fCg, 0, -sp.r * 0.21], [cyl(sp.r * 0.6, sp.r * 0.22, sp.r * 0.38, 7), isS ? sDk : bas, 0, -sp.r * 0.6], [tor(3.8, 0.58, 6, 14, PI), isS ? sCp : icM, 0, 2.3, 0, 0, i * 0.7]]);
    g.add(cr);
    for (let t = 0; t < 3; t++) { const a = t * 2.1 + i, tr = sp.r * 0.5; g.add(at(cyl(0.3, 0.44, 2.5, 5), tkM, cos(a) * tr, 3.4, sin(a) * tr), at(cone(2.1, 5.2, 6), isS ? amL : pnL, cos(a) * tr, 6.5, sin(a) * tr)); }
    if (sp.hasWaterfall) { const fh = max(24, sp.y - ter.groundHeight(sp.x, sp.z) - 4); g.add(at(new Pl(1.8, fh), isS ? wfS : wfM, sp.r * 0.68, -fh * 0.5 + 1.2, sp.r * 0.3, 0, 0.6)); }
    const sats = [0, 1].map((k) => { const m = new Mesh(new Dod(1.5 + k * 0.4, 0), isS ? sCp : icM); g.add(m); return { m, r: sp.r + 5 + k * 4, ph: k * 2.5 + i }; });
    scene.add(g); isles.push({ g, by: sp.y, ph: i * 1.3, cr, sats });
  });

  for (const l of OASIS_LAKES) {
    if (l.kind === 'oasis') for (let p = 0; p < 18; p++) {
      const a = (p / 18) * 6.28 + 0.15, rd = rng.range(0.92, 1.34), px = l.x + cos(a) * l.rx * rd, pz = l.z + sin(a) * l.rz * rd, py = ter.groundHeight(px, pz);
      if (py < WATER_LEVEL + 0.4 || ter.roadProximity(px, pz).dist < 11) continue;
      const pg = new Group(), th = rng.range(7.5, 11.2); pg.position.set(px, py, pz); pg.add(at(cyl(0.3, 0.54, th, 6), tkM, 0, th * 0.5, 0, rng.range(-0.16, 0.16), 0, rng.range(-0.16, 0.16)));
      for (let f = 0; f < 6; f++) pg.add(at(cone(0.9, 4.6, 4), plM, cos(f * 1.05) * 1.6, th - 0.2, sin(f * 1.05) * 1.6, sin(f * 1.05) * 1.02, f * 1.05, -cos(f * 1.05) * 1.02));
      scene.add(pg);
    } else for (let i = 0; i < 6; i++) scene.add(at(cyl(rng.range(3, 5.8), rng.range(3.4, 6.2), 0.65, 6), pnS, l.x + rng.range(-l.rx * 0.5, l.rx * 0.5), WATER_LEVEL + 0.12, l.z + rng.range(-l.rz * 0.5, l.rz * 0.5)));
  }

  const sD = (x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.set(sx, sy, sz); };
  const addI = (geo, mat, list, fn, sh = true) => { const im = new InstancedMesh(geo, mat, max(1, list.length)); list.forEach((it, i) => { fn(it, i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.count = list.length; if (sh) { im.castShadow = true; im.receiveShadow = true; } scene.add(im); };
  const sP = wd.props.filter((p) => p.zone === 'sun'), nP = wd.props.filter((p) => p.zone === 'night');
  addI(cyl(1, 2.2, 6, 7), sRk, sP, (p) => sD(p.x, p.y + p.scale * 2.5, p.z, 0, p.rotY, 0, p.scale));
  addI(cyl(2.3, 1.4, 1.8, 7), sCp, sP, (p) => sD(p.x, p.y + p.scale * 6, p.z, 0, p.rotY, 0, p.scale * 1.1, p.scale, p.scale * 1.1));
  const iG = new Oct(2.1, 0); iG.scale(0.56, 2.6, 0.56);
  addI(iG, icM, nP, (p) => sD(p.x, p.y + p.scale * 3.4, p.z, (p.variant - 1) * 0.14, p.rotY, (p.variant - 1) * 0.12, p.scale, p.scale * 1.15, p.scale));

  const gP = [], sT = [], pP = [], flS = [], flI = [];
  for (let t = 0; t < 4000 && (sT.length < 155 || pP.length < 210 || gP.length < 180); t++) {
    const inB = t < 2300, fz = rng.range(-360, 215), sx = ter.baseSeamX(fz), fx = inB ? sx + (t % 2 ? rng.range(26, 155) : rng.range(-145, -26)) : rng.range(-460, 460), fy = ter.groundHeight(fx, fz);
    if (fy < WATER_LEVEL + 1.4 || ter.roadProximity(fx, fz).dist < 11.5 || (fz > 148 && abs(fx) < 36)) continue;
    if (LANDMARK_SPECS.some((lm) => hypot(fx - lm.x, fz - lm.z) < lm.flatRadius + 6) || VILLAGES.some((v) => hypot(fx - v.x, fz - v.z) < 22)) continue;
    if (fx < sx - 16 && sT.length < 155 && (inB || rng.next() < 0.35)) sT.push({ x: fx, y: fy, z: fz, s: rng.range(0.9, 1.85), r: rng.range(0, 6.28), em: rng.next() < 0.52 });
    else if (fx > sx + 16 && pP.length < 210) pP.push({ x: fx, y: fy, z: fz, s: rng.range(0.9, 1.95), r: rng.range(0, 6.28) });
    else if (gP.length < 180) gP.push({ x: fx, y: fy, z: fz, s: rng.range(0.7, 1.5), r: rng.range(0, 3.14) });
  }
  for (let i = 0; i < 120; i++) {
    const nr = i < 54, fx = nr ? rng.range(-34, 34) : rng.range(-220, 220), fz = nr ? rng.range(172, 236) : rng.range(-180, 210), fy = ter.groundHeight(fx, fz);
    if (fy >= WATER_LEVEL + 1.2 && ter.roadProximity(fx, fz).dist >= 7.2) (fx < ter.baseSeamX(fz) ? flS : flI).push({ x: fx, y: fy, z: fz, s: rng.range(0.55, 1) });
  }
  addI(cyl(0.32, 0.54, 3.8, 6), tkM, sT, (p) => sD(p.x, p.y + p.s * 1.8, p.z, 0, p.r, 0, p.s));
  addI(new Dod(3, 0), amL, sT.filter((t) => !t.em), (p) => sD(p.x, p.y + p.s * 5.2, p.z, 0, p.r, 0, p.s * 1.12, p.s * 0.88, p.s * 1.12));
  addI(new Dod(2.9, 0), emL, sT.filter((t) => t.em), (p) => sD(p.x, p.y + p.s * 5, p.z, 0, p.r, 0, p.s * 1.08, p.s * 0.92, p.s * 1.08));
  addI(cyl(0.3, 0.5, 3.2, 6), tkM, pP, (p) => sD(p.x, p.y + p.s * 1.5, p.z, 0, p.r, 0, p.s));
  addI(cone(2.8, 8, 6), pnL, pP, (p) => sD(p.x, p.y + p.s * 5.7, p.z, 0, p.r, 0, p.s));
  addI(cone(1.9, 4.4, 6), pnS, pP, (p) => sD(p.x, p.y + p.s * 8.3, p.z, 0, p.r, 0, p.s));
  addI(cone(0.95, 1.9, 5), grM, gP, (g) => sD(g.x, g.y + g.s * 0.75, g.z, 0.1, g.r, 0.08, g.s * 1.2, g.s, g.s * 1.2), false);
  const flG = new Dod(0.32, 0), rkS = [], rkI = []; addI(flG, basM(0xf47a44), flS, (f, i) => sD(f.x, f.y + 0.32, f.z, 0, i, 0, f.s), false); addI(flG, basM(0x76eaff), flI, (f, i) => sD(f.x, f.y + 0.32, f.z, 0, i, 0, f.s), false);
  for (let i = 0; i < 160; i++) {
    const fg = i < 42, rx = fg ? rng.range(-38, 38) : rng.range(-240, 240), rz = fg ? rng.range(168, 224) : rng.range(-180, 210), ry = ter.groundHeight(rx, rz);
    if (ry < WATER_LEVEL + 0.6 || ter.roadProximity(rx, rz).dist < 8.8 || (fg && abs(rx) < 13 && rz > 192 && rz < 214)) continue;
    (rx < ter.baseSeamX(rz) ? rkS : rkI).push({ x: rx, y: ry, z: rz, s: rng.range(0.7, 2.2), r: rng.range(0, 6.28) });
  }
  addI(new Dod(1.05, 0), sDk, rkS, (r) => sD(r.x, r.y + r.s * 0.35, r.z, r.r * 0.3, r.r, 0.2, r.s * 1.35, r.s * 0.68, r.s));
  addI(new Dod(1.05, 0), fCg, rkI, (r) => sD(r.x, r.y + r.s * 0.35, r.z, r.r * 0.3, r.r, 0.2, r.s * 1.35, r.s * 0.68, r.s));

  const ptG = cyl(0.14, 0.19, 3, 6), lpG = sph(0.28, 8, 8), fgG = new Pl(1.3, 0.62); fgG.translate(0.65, 0, 0);
  const fG = basM(0xeb8434, { side: DoubleSide }), fC = basM(0x45d8f5, { side: DoubleSide }), lG = basM(0xffd56e), lC = basM(0x7af4ff), rF = [];
  for (const s of ter.roadSegments) {
    if (s.kind === 'bridge') continue;
    const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, len = hypot(dx, dz), st = max(2, floor(len / 56)), nx = -dz / len, nz = dx / len;
    for (let i = 1; i < st; i++) for (const sd of [-1, 1]) {
      const px = s.a.x + (dx * i) / st + nx * sd * 8.4, pz = s.a.z + (dz * i) / st + nz * sd * 8.4, py = ter.groundHeight(px, pz), isS = px < ter.baseSeamX(pz);
      if (py < WATER_LEVEL + 0.8) continue;
      scene.add(at(ptG, bas, px, py + 1.45, pz), at(lpG, isS ? lG : lC, px, py + 3.05, pz));
      if ((i + (sd > 0 ? 1 : 0)) % 2 === 0) { const fl = at(fgG, isS ? fG : fC, px, py + 2.4, pz); scene.add(fl); rF.push({ m: fl, ph: px * 0.1 + pz * 0.1 }); }
    }
  }

  return {
    skyUniforms: skyU,
    update(dt, el, pP) {
      const lib = ter.getLibration() / 48; skyU.uTime.value = el; skyU.uLib.value = lib;
      skyU.uSun.value.set(-0.33 + lib * 0.24, 0.23 + lib * 0.06, -0.91).normalize(); skyU.uMoon.value.set(0.34 + lib * 0.18, 0.25 - lib * 0.04, -0.9).normalize();
      skyDome.position.set(pP.x, 0, pP.z); sunL.position.set(pP.x - 260 + lib * 115, 134 + lib * 22, pP.z - 135); sunL.target.position.set(pP.x, pP.y, pP.z); sunL.target.updateMatrixWorld();
      for (const f of rF) f.m.rotation.y = 0.42 + sin(el * 4.2 + f.ph) * 0.26;
      for (const si of isles) { si.g.position.y = si.by + sin(el * 0.7 + si.ph) * 1.6; si.cr.rotation.y += dt; for (const st of si.sats) { const a = el * 0.28 + st.ph; st.m.position.set(cos(a) * st.r, -2 + sin(a * 2) * 1.8, sin(a) * st.r); st.m.rotation.y += dt * 0.6; } }
    },
  };
}
