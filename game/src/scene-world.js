// Three.js world environment: dual-biome terminator sky dome, flowing aurora curtains,
// crisp vertex-colored terrain, reflective amber/ice water plane, sculpted biome props, and soft glowing motes.

import * as THREE from 'three';
import { WATER_LEVEL, WORLD_SIZE } from './config.js';

function createSoftGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function buildWorldEnvironment(scene, terrain, worldData) {
  scene.fog = new THREE.FogExp2(0x212c42, 0.00056);

  // Balanced dual-pole lighting rig bringing out warm sunlit terracotta and cool crisp glacial highlights.
  const hemiLight = new THREE.HemisphereLight(0xcbe0ff, 0x5c3c2a, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffc985, 2.05);
  sunLight.position.set(-420, 225, -80);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 60;
  sunLight.shadow.camera.far = 1200;
  const sBounds = 340;
  sunLight.shadow.camera.left = -sBounds;
  sunLight.shadow.camera.right = sBounds;
  sunLight.shadow.camera.top = sBounds;
  sunLight.shadow.camera.bottom = -sBounds;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const frostLight = new THREE.DirectionalLight(0x6be2ff, 1.25);
  frostLight.position.set(420, 240, 140);
  scene.add(frostLight);

  const softGlowTex = createSoftGlowTexture();

  // 1. Custom split-horizon terminator sky dome (warm amber sunset west, starry aurora indigo east).
  const skyGeo = new THREE.SphereGeometry(1220, 48, 32);
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.76, 0.22, -0.61).normalize() },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        float side = smoothstep(-0.36, 0.36, d.x);

        vec3 sunZenith = vec3(0.22, 0.16, 0.32);
        vec3 sunMid = vec3(0.84, 0.39, 0.22);
        vec3 sunHoriz = vec3(1.00, 0.72, 0.34);
        vec3 sunSky = mix(sunHoriz, sunMid, smoothstep(0.0, 0.26, h));
        sunSky = mix(sunSky, sunZenith, smoothstep(0.20, 0.76, h));

        vec3 nightZenith = vec3(0.02, 0.05, 0.15);
        vec3 nightMid = vec3(0.05, 0.17, 0.32);
        vec3 nightHoriz = vec3(0.11, 0.44, 0.62);
        vec3 nightSky = mix(nightHoriz, nightMid, smoothstep(0.0, 0.24, h));
        nightSky = mix(nightSky, nightZenith, smoothstep(0.18, 0.72, h));

        vec3 col = mix(sunSky, nightSky, side);

        // Luminous twilight veil right along the terminator meridian.
        float seamGlow = exp(-pow(d.x * 5.2, 2.0)) * exp(-pow((h - 0.11) * 5.5, 2.0));
        col += vec3(0.45, 0.29, 0.48) * seamGlow * 0.48;

        // Low blazing solar disk and warm atmospheric halo on west horizon.
        float sunDot = max(dot(d, uSunDir), 0.0);
        col += vec3(1.0, 0.78, 0.40) * pow(sunDot, 14.0) * 0.58;
        col += vec3(1.0, 0.96, 0.84) * smoothstep(0.9962, 0.9987, sunDot) * 1.45;

        // Crisp starfield on Nightward sky.
        if (h > 0.06 && side > 0.22) {
          vec2 starUv = floor(vec2(atan(d.z, d.x) * 150.0, asin(clamp(d.y, -1.0, 1.0)) * 150.0));
          float s = hash(starUv);
          if (s > 0.9925) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 90.0);
            col += vec3(0.78, 0.94, 1.0) * twinkle * side * smoothstep(0.06, 0.30, h);
          }
        }

        // Elegant stratified aurora ribbons painted across the Nightward sky dome.
        if (h > 0.09 && side > 0.22) {
          float wave1 = sin(d.z * 8.0 + uTime * 0.4) * 0.04 + cos(d.x * 9.0 - uTime * 0.3) * 0.03;
          float wave2 = sin(d.z * 14.0 - uTime * 0.5) * 0.025;
          float band1 = exp(-pow((h - 0.26 - wave1) * 13.0, 2.0));
          float band2 = exp(-pow((h - 0.39 - wave2) * 11.0, 2.0));
          float rays = 0.55 + 0.45 * sin(d.z * 58.0 + d.x * 34.0 + uTime * 0.9);
          vec3 aCol1 = vec3(0.12, 0.96, 0.80);
          vec3 aCol2 = vec3(0.46, 0.40, 1.00);
          col += (aCol1 * band1 + aCol2 * band2 * 0.85) * rays * side * 0.65;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 2. Flowing vertical-ray 3D Aurora Curtains over Nightward glacier peaks.
  const auroraGroup = new THREE.Group();
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: skyUniforms.uTime },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(uv.x * 11.0 + uTime * 0.55) * 28.0;
        p.z += cos(uv.x * 7.5 - uTime * 0.42) * 22.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float vertical = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.65);
        float edge = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float fineRays = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(vUv.x * 92.0 + uTime * 1.1), 2.0);
        float swell = 0.65 + 0.35 * sin(vUv.x * 18.0 - uTime * 0.6);
        vec3 col = mix(vec3(0.10, 0.98, 0.78), vec3(0.45, 0.38, 1.0), smoothstep(0.15, 0.85, vUv.y));
        float alpha = vertical * edge * fineRays * swell * 0.34;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  for (let i = 0; i < 3; i++) {
    const ribbonGeo = new THREE.PlaneGeometry(820, 120, 64, 6);
    const ribbon = new THREE.Mesh(ribbonGeo, auroraMat);
    ribbon.position.set(270 + i * 85, 178 + i * 26, -240 - i * 95);
    ribbon.rotation.y = -0.45 + i * 0.16;
    auroraGroup.add(ribbon);
  }
  scene.add(auroraGroup);

  // 3. Continuous high-resolution dual-biome terrain mesh with amplified warm/cool saturation.
  const segs = 216;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, terrain.groundHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const normAttr = terrainGeo.attributes.normal;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const ny = normAttr.getY(i);
    const slope = 1 - Math.max(0, Math.min(1, ny));
    let [r, g, b] = terrain.terrainColor(x, z, y, slope);
    // Subtle stratified sandstone / glacial contour shading baked into vertex colors.
    const strata = 0.94 + 0.06 * Math.sin(y * 1.45);
    r = Math.min(1, r * strata);
    g = Math.min(1, g * strata);
    b = Math.min(1, b * strata);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.08,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 4. Dual-nature reflective amber pool & cracked glacial ice lake plane.
  const waterGeo = new THREE.PlaneGeometry(WORLD_SIZE * 0.98, WORLD_SIZE * 0.98, 40, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: skyUniforms.uTime },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        float seam = sin(vWorldPos.z * 0.0054) * 26.0 + cos(vWorldPos.z * 0.011) * 10.0;
        float side = smoothstep(-36.0, 36.0, vWorldPos.x - seam);
        float ripple = sin(vWorldPos.x * 0.14 + uTime * 1.4) * cos(vWorldPos.z * 0.12 - uTime * 1.1);
        float crack = smoothstep(0.86, 0.96, abs(sin(vWorldPos.x * 0.08 + vWorldPos.z * 0.06)));

        vec3 sunWater = vec3(0.92, 0.56, 0.22) + vec3(0.24, 0.18, 0.06) * ripple;
        vec3 iceSurface = vec3(0.18, 0.62, 0.86) + vec3(0.32, 0.38, 0.42) * crack;
        vec3 col = mix(sunWater, iceSurface, side);

        float seamLine = exp(-pow((vWorldPos.x - seam) * 0.05, 2.0));
        col += vec3(0.32, 0.36, 0.46) * seamLine * 0.48;
        gl_FragColor = vec4(col, 0.88);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  scene.add(waterMesh);

  // 5. Sculpted biome props: sunlit terracotta sandstone hoodoos on west; translucent ice crystals on east.
  const sunRockMat = new THREE.MeshStandardMaterial({ color: 0xde8242, emissive: 0x3b1806, emissiveIntensity: 0.18, roughness: 0.78, metalness: 0.06 });
  const sunCapMat = new THREE.MeshStandardMaterial({ color: 0xf4b266, roughness: 0.72, metalness: 0.05 });
  const iceCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x72eeff,
    emissive: 0x1a78ad,
    emissiveIntensity: 0.62,
    roughness: 0.16,
    metalness: 0.28,
    transparent: true,
    opacity: 0.88,
  });
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x364057, roughness: 0.72, metalness: 0.28 });

  const sunProps = worldData.props.filter((p) => p.zone === 'sun');
  const nightProps = worldData.props.filter((p) => p.zone === 'night');
  const seamProps = worldData.props.filter((p) => p.zone === 'seam');
  const dummy = new THREE.Object3D();

  // Sunward terraced sandstone hoodoos (tapered base + overhanging flat cap rock).
  const mesaBaseGeo = new THREE.CylinderGeometry(1.1, 2.4, 7.2, 7);
  const mesaCapGeo = new THREE.CylinderGeometry(2.6, 1.5, 2.2, 7);
  const sunBaseInst = new THREE.InstancedMesh(mesaBaseGeo, sunRockMat, Math.max(1, sunProps.length));
  const sunCapInst = new THREE.InstancedMesh(mesaCapGeo, sunCapMat, Math.max(1, sunProps.length));
  sunBaseInst.castShadow = true;
  sunCapInst.castShadow = true;
  sunProps.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + p.scale * 3.1, p.z);
    dummy.rotation.set(0, p.rotY, (p.variant - 1) * 0.04);
    dummy.scale.set(p.scale * 1.1, p.scale, p.scale * 1.1);
    dummy.updateMatrix();
    sunBaseInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + p.scale * 7.2, p.z);
    dummy.scale.set(p.scale * 1.15, p.scale, p.scale * 1.15);
    dummy.updateMatrix();
    sunCapInst.setMatrixAt(idx, dummy.matrix);
  });
  sunBaseInst.count = sunProps.length;
  sunCapInst.count = sunProps.length;
  scene.add(sunBaseInst);
  scene.add(sunCapInst);

  // Nightward sharp crystalline glacial spires.
  const iceGeo = new THREE.OctahedronGeometry(2.4, 0);
  iceGeo.scale(0.62, 2.7, 0.62);
  const nightInst = new THREE.InstancedMesh(iceGeo, iceCrystalMat, Math.max(1, nightProps.length));
  nightInst.castShadow = true;
  nightProps.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + p.scale * 3.8, p.z);
    dummy.rotation.set((p.variant - 1) * 0.14, p.rotY, (p.variant - 1) * 0.12);
    dummy.scale.set(p.scale, p.scale * 1.22, p.scale);
    dummy.updateMatrix();
    nightInst.setMatrixAt(idx, dummy.matrix);
  });
  nightInst.count = nightProps.length;
  scene.add(nightInst);

  // Seam hexagonal basalt pillars.
  const seamGeo = new THREE.CylinderGeometry(1.15, 1.5, 6.2, 6);
  const seamInst = new THREE.InstancedMesh(seamGeo, basaltMat, Math.max(1, seamProps.length));
  seamProps.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + p.scale * 2.5, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(p.scale, p.scale, p.scale);
    dummy.updateMatrix();
    seamInst.setMatrixAt(idx, dummy.matrix);
  });
  seamInst.count = seamProps.length;
  scene.add(seamInst);

  // Roadside luminous survey guide bollards.
  const bollardGroup = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.16, 0.22, 3.0, 6);
  const lampGeo = new THREE.SphereGeometry(0.38, 10, 10);
  const lampCyanMat = new THREE.MeshBasicMaterial({ color: 0x54f4ff });
  const lampGoldMat = new THREE.MeshBasicMaterial({ color: 0xffc64d });

  for (const seg of terrain.roadSegments) {
    if (seg.kind === 'bridge') continue;
    const dx = seg.b.x - seg.a.x;
    const dz = seg.b.z - seg.a.z;
    const len = Math.hypot(dx, dz);
    const steps = Math.max(2, Math.floor(len / 46));
    const nx = -dz / len;
    const nz = dx / len;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const cx = seg.a.x + dx * t;
      const cz = seg.a.z + dz * t;
      for (const side of [-1, 1]) {
        const px = cx + nx * side * 8.2;
        const pz = cz + nz * side * 8.2;
        const py = terrain.groundHeight(px, pz);
        const post = new THREE.Mesh(postGeo, basaltMat);
        post.position.set(px, py + 1.4, pz);
        bollardGroup.add(post);

        const isSun = px < terrain.seamX(pz);
        const lamp = new THREE.Mesh(lampGeo, isSun ? lampGoldMat : lampCyanMat);
        lamp.position.set(px, py + 3.1, pz);
        bollardGroup.add(lamp);
      }
    }
  }
  scene.add(bollardGroup);

  // 6. Soft circular glowing atmospheric dust (gold west) & aurora frost motes (cyan east).
  const moteCount = 520;
  const motePositions = new Float32Array(moteCount * 3);
  const moteColors = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const mx = (((i * 73.13) % 1) - 0.5) * 920;
    const mz = (((i * 41.79) % 1) - 0.5) * 920;
    const my = terrain.surfaceHeight(mx, mz) + 4 + (i % 42);
    motePositions[i * 3] = mx;
    motePositions[i * 3 + 1] = my;
    motePositions[i * 3 + 2] = mz;
    const isSun = mx < terrain.seamX(mz);
    moteColors[i * 3] = isSun ? 1.0 : 0.45;
    moteColors[i * 3 + 1] = isSun ? 0.82 : 0.94;
    moteColors[i * 3 + 2] = isSun ? 0.40 : 1.0;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 2.6,
    map: softGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  return {
    sunLight,
    frostLight,
    skyUniforms,
    softGlowTex,
    update(dt, elapsed, playerPos) {
      skyUniforms.uTime.value = elapsed;
      skyDome.position.set(playerPos.x, 0, playerPos.z);
      sunLight.position.set(playerPos.x - 240, 210, playerPos.z - 120);
      sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z);
      sunLight.target.updateMatrixWorld();
      motes.position.y = Math.sin(elapsed * 0.45) * 2.2;
    },
  };
}
