// Monumental 3D landmarks, Basalt Viaduct bridge, luminous 3D ground route ribbon,
// convergence sky-beams, hidden shrines, and collectible Meridian Shards.

import * as THREE from 'three';

function makeBeam(height, radius, colorHex, opacity = 0.16) {
  const geo = new THREE.CylinderGeometry(radius * 0.45, radius, height, 14, 1, true);
  geo.translate(0, height * 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

export function buildLandmarksAndRoutes(scene, terrain, worldData) {
  const root = new THREE.Group();
  scene.add(root);

  const slateSteel = new THREE.MeshStandardMaterial({ color: 0x3a465e, roughness: 0.46, metalness: 0.62 });
  const deckRoadMat = new THREE.MeshStandardMaterial({ color: 0x2a3345, roughness: 0.62, metalness: 0.35 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xd9874a, roughness: 0.72, metalness: 0.14 });
  const goldMetal = new THREE.MeshStandardMaterial({ color: 0xffc64d, emissive: 0x9c590c, emissiveIntensity: 0.52, roughness: 0.25, metalness: 0.85 });
  const cyanMetal = new THREE.MeshStandardMaterial({ color: 0x61f0ff, emissive: 0x107da3, emissiveIntensity: 0.62, roughness: 0.20, metalness: 0.78 });
  const whiteHull = new THREE.MeshStandardMaterial({ color: 0xedf2f8, roughness: 0.38, metalness: 0.35 });

  const landmarkVisuals = new Map();
  const animatedParts = [];
  const convergenceBeams = new Map();

  for (const lm of worldData.landmarks) {
    const group = new THREE.Group();
    group.position.set(lm.x, lm.y, lm.z);
    root.add(group);

    const accentHex = lm.zone === 'sun' ? 0xffb340 : lm.zone === 'night' ? 0x4df2ff : 0xffe69c;
    const beaconMat = new THREE.MeshBasicMaterial({ color: accentHex });
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });

    if (lm.id === 'outpost') {
      // Staging platform behind the explorer so the opening north panorama is 100% wide open.
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(16, 18.5, 2.0, 8), slateSteel);
      pad.position.y = -0.8;
      pad.receiveShadow = true;
      group.add(pad);

      // South-side dual-pole telemetry archway framing the outpost without blocking northern landmarks.
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 20, 2.4), warmStone);
      leftPillar.position.set(-14, 10, 12);
      group.add(leftPillar);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 20, 2.4), slateSteel);
      rightPillar.position.set(14, 10, 12);
      group.add(rightPillar);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(31, 2.2, 2.8), slateSteel);
      lintel.position.set(0, 20.5, 12);
      group.add(lintel);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.8, 5.2, 8), whiteHull);
      pod.position.set(-14.5, 2.6, 5.5);
      group.add(pod);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.0, 16, 1, true), goldMetal);
      dish.position.set(-14.5, 10.2, 5.5);
      dish.rotation.x = 0.72;
      group.add(dish);
      animatedParts.push({ mesh: dish, axis: 'y', speed: 0.75 });
    } else if (lm.id === 'viaduct') {
      // Iconic dual-pole Basalt Viaduct suspension bridge spanning z = -32..96 over the Meridian Rift.
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(0, -lm.y, 0);
      group.add(bridgeGroup);

      const deckSegs = 28;
      const zStart = -32;
      const zEnd = 96;
      for (let i = 0; i < deckSegs; i++) {
        const z0 = zStart + ((zEnd - zStart) * i) / deckSegs;
        const z1 = zStart + ((zEnd - zStart) * (i + 1)) / deckSegs;
        const zm = (z0 + z1) * 0.5;
        const y0 = terrain.bridgeDeckHeight(2, z0);
        const y1 = terrain.bridgeDeckHeight(2, z1);
        const ym = (y0 + y1) * 0.5;
        const dz = z1 - z0;
        const pitch = Math.atan2(y1 - y0, dz);

        const slab = new THREE.Mesh(new THREE.BoxGeometry(19.0, 1.8, dz + 0.35), deckRoadMat);
        slab.position.set(0, ym - 0.9, zm - lm.z);
        slab.rotation.x = -pitch;
        slab.receiveShadow = true;
        bridgeGroup.add(slab);

        // Luminous dual-pole bridge rails (sun gold west rail, aurora cyan east rail).
        const railW = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, dz + 0.25), goldMetal);
        railW.position.set(-9.1, ym + 0.68, zm - lm.z);
        railW.rotation.x = -pitch;
        bridgeGroup.add(railW);

        const railE = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.35, dz + 0.25), cyanMetal);
        railE.position.set(9.1, ym + 0.68, zm - lm.z);
        railE.rotation.x = -pitch;
        bridgeGroup.add(railE);
      }

      const towerZs = [-10, 36, 78];
      for (const tz of towerZs) {
        const deckY = terrain.bridgeDeckHeight(2, tz);
        const localZ = tz - lm.z;
        const isCenter = tz === 36;
        const towerH = isCenter ? 46 : 35;

        for (const sx of [-9.6, 9.6]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.5, towerH + 22, 3.0), sx < 0 ? warmStone : slateSteel);
          pylon.position.set(sx, deckY + towerH * 0.5 - 11, localZ);
          pylon.castShadow = true;
          bridgeGroup.add(pylon);

          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.6, towerH, 3.2), sx < 0 ? goldMetal : cyanMetal);
          strip.position.set(sx + (sx < 0 ? 1.2 : -1.2), deckY + towerH * 0.5, localZ);
          bridgeGroup.add(strip);
        }

        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(23.2, 2.8, 3.2), isCenter ? goldMetal : slateSteel);
        crossBeam.position.set(0, deckY + towerH - 2, localZ);
        bridgeGroup.add(crossBeam);

        const cableMat = new THREE.LineBasicMaterial({ color: isCenter ? 0xffe8a6 : 0x8ad6f2, transparent: true, opacity: 0.78 });
        for (const sx of [-9.0, 9.0]) {
          for (const spanOff of [-24, -14, 14, 24]) {
            const targetZ = Math.max(zStart, Math.min(zEnd, tz + spanOff));
            const targetY = terrain.bridgeDeckHeight(2, targetZ);
            const pts = [
              new THREE.Vector3(sx, deckY + towerH - 2.5, localZ),
              new THREE.Vector3(sx, targetY + 0.85, targetZ - lm.z),
            ];
            bridgeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableMat));
          }
        }
      }
    } else if (lm.id === 'conservatory') {
      // Monumental Amber Glass Geodesic Biodome on Sunward terrace.
      const base = new THREE.Mesh(new THREE.CylinderGeometry(30, 34, 7, 12), warmStone);
      base.position.y = 3;
      base.receiveShadow = true;
      group.add(base);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xd9640b,
        emissiveIntensity: 0.65,
        roughness: 0.14,
        metalness: 0.25,
        transparent: true,
        opacity: 0.76,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(26, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), glassMat);
      dome.position.y = 6;
      group.add(dome);

      const wireCage = new THREE.Mesh(
        new THREE.SphereGeometry(26.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshBasicMaterial({ color: 0xffe08a, wireframe: true, transparent: true, opacity: 0.72 })
      );
      wireCage.position.y = 6;
      group.add(wireCage);

      const innerSpire = new THREE.Mesh(new THREE.ConeGeometry(4.8, 48, 6), goldMetal);
      innerSpire.position.y = 28;
      group.add(innerSpire);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(15, 0.9, 10, 32), goldMetal);
      halo.position.y = 44;
      halo.rotation.x = Math.PI * 0.35;
      group.add(halo);
      animatedParts.push({ mesh: halo, axis: 'z', speed: 0.7 });
    } else if (lm.id === 'prism_arch') {
      // Soaring 62m crystalline monolith arch spanning the frozen glacial basin.
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x7ef5ff,
        emissive: 0x198ac4,
        emissiveIntensity: 0.78,
        roughness: 0.12,
        metalness: 0.32,
        transparent: true,
        opacity: 0.84,
      });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(30, 4.8, 6, 20, Math.PI), crystalMat);
      arch.position.y = 9;
      arch.rotation.y = 0.28;
      group.add(arch);

      const archCore = new THREE.Mesh(new THREE.TorusGeometry(30, 1.5, 6, 20, Math.PI), cyanMetal);
      archCore.position.y = 9;
      archCore.rotation.y = 0.28;
      group.add(archCore);

      for (const sx of [-28, 28]) {
        const ob = new THREE.Mesh(new THREE.ConeGeometry(5.8, 30, 5), crystalMat);
        ob.position.set(sx, 15, 0);
        ob.rotation.z = sx < 0 ? -0.14 : 0.14;
        group.add(ob);
      }
      const floatingPrism = new THREE.Mesh(new THREE.OctahedronGeometry(6.2, 0), cyanMetal);
      floatingPrism.position.y = 30;
      group.add(floatingPrism);
      animatedParts.push({ mesh: floatingPrism, axis: 'y', speed: 0.9, bob: 2.2, baseY: 30 });
    } else if (lm.id === 'helio_tower') {
      // 96m Solar Concentrator Tower with three rotating golden mirror rings.
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(16, 23, 12, 8), warmStone);
      plinth.position.y = 5;
      group.add(plinth);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 9.8, 78, 8), slateSteel);
      shaft.position.y = 45;
      group.add(shaft);

      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(7.8, 1), new THREE.MeshBasicMaterial({ color: 0xffea96 }));
      crown.position.y = 90;
      group.add(crown);

      for (let r = 0; r < 3; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(14 + r * 5.6, 1.25, 8, 28), goldMetal);
        ring.position.y = 76 + r * 4;
        ring.rotation.x = 0.65 + r * 0.45;
        ring.rotation.y = r * 0.9;
        group.add(ring);
        animatedParts.push({ mesh: ring, axis: r % 2 === 0 ? 'y' : 'x', speed: 0.55 + r * 0.22 });
      }
    } else if (lm.id === 'zenith_dish') {
      // 84m Polar Parabolic Radio Observatory aimed through the polar Aurora.
      const base = new THREE.Mesh(new THREE.CylinderGeometry(16, 20, 14, 8), slateSteel);
      base.position.y = 6;
      group.add(base);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.5, 34, 8), whiteHull);
      neck.position.y = 28;
      group.add(neck);

      const dishPivot = new THREE.Group();
      dishPivot.position.y = 48;
      group.add(dishPivot);

      const bowl = new THREE.Mesh(new THREE.SphereGeometry(25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.36), whiteHull);
      bowl.scale.set(1, -0.78, 1);
      bowl.rotation.z = -0.52;
      dishPivot.add(bowl);

      const dishRim = new THREE.Mesh(new THREE.TorusGeometry(22.2, 1.2, 8, 32), cyanMetal);
      dishRim.position.set(10.8, 8.8, 0);
      dishRim.rotation.x = Math.PI / 2;
      dishRim.rotation.y = -0.52;
      dishPivot.add(dishRim);

      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 30, 8), cyanMetal);
      needle.position.set(14.5, 16.5, 0);
      needle.rotation.z = -0.52;
      dishPivot.add(needle);

      animatedParts.push({ mesh: dishPivot, axis: 'y', speed: 0.28 });
    } else if (lm.id === 'convergence') {
      // 112m North Horizon Monument: twin golden & glacial monolith wings + giant dual-ring orrery.
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(28, 35, 8, 12), slateSteel);
      terrace.position.y = 3;
      group.add(terrace);

      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(9.5, 102, 12), warmStone);
      leftWing.position.set(-23, 52, 0);
      leftWing.rotation.z = -0.10;
      group.add(leftWing);
      const leftGold = new THREE.Mesh(new THREE.BoxGeometry(2.6, 98, 13.2), goldMetal);
      leftGold.position.set(-17.2, 52, 0);
      leftGold.rotation.z = -0.10;
      group.add(leftGold);

      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(9.5, 102, 12), slateSteel);
      rightWing.position.set(23, 52, 0);
      rightWing.rotation.z = 0.10;
      group.add(rightWing);
      const rightCyan = new THREE.Mesh(new THREE.BoxGeometry(2.6, 98, 13.2), cyanMetal);
      rightCyan.position.set(17.2, 52, 0);
      rightCyan.rotation.z = 0.10;
      group.add(rightCyan);

      const orreryOuter = new THREE.Mesh(new THREE.TorusGeometry(21, 1.45, 10, 36), goldMetal);
      orreryOuter.position.y = 68;
      group.add(orreryOuter);
      const orreryInner = new THREE.Mesh(new THREE.TorusGeometry(14.2, 1.25, 10, 32), cyanMetal);
      orreryInner.position.y = 68;
      orreryInner.rotation.x = Math.PI * 0.42;
      group.add(orreryInner);
      const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(6.8, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      coreOrb.position.y = 68;
      group.add(coreOrb);

      animatedParts.push({ mesh: orreryOuter, axis: 'y', speed: 0.48 });
      animatedParts.push({ mesh: orreryInner, axis: 'x', speed: 0.72 });
      animatedParts.push({ mesh: coreOrb, axis: 'y', speed: 1.2 });
    }

    // Subtle elegant vertical landmark beacon spire (translucent so distant silhouettes remain crystal clear).
    const beam = makeBeam(lm.isFinalGate ? 290 : 185, lm.isFinalGate ? 2.8 : 1.35, accentHex, lm.calibratable ? 0.14 : 0.12);
    beam.position.y = lm.towerHeight * 0.65;
    group.add(beam);

    let padRing = null;
    if (lm.calibratable || lm.isFinalGate) {
      const innerR = lm.id === 'viaduct' ? 4.4 : 7.8;
      const outerR = lm.id === 'viaduct' ? 5.2 : 9.2;
      padRing = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 36), ringMat.clone());
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.y = 0.35;
      group.add(padRing);
    }

    const orb = new THREE.Mesh(new THREE.SphereGeometry(2.0, 12, 12), beaconMat);
    orb.position.y = lm.towerHeight + 4;
    group.add(orb);

    landmarkVisuals.set(lm.id, { group, beam, padRing, orb, lm });
  }

  // Sky-spanning energy tether beams linking every calibrated landmark to the North Convergence Gate.
  const gateLm = worldData.landmarks.find((l) => l.isFinalGate);
  const gateTop = new THREE.Vector3(gateLm.x, gateLm.y + 68, gateLm.z);
  for (const lm of worldData.landmarks) {
    if (!lm.calibratable) continue;
    const start = new THREE.Vector3(lm.x, lm.y + lm.towerHeight * 0.78, lm.z);
    const dir = new THREE.Vector3().subVectors(gateTop, start);
    const len = dir.length();
    const beamGeo = new THREE.CylinderGeometry(1.45, 1.45, len, 10, 1, true);
    beamGeo.translate(0, len * 0.5, 0);
    beamGeo.rotateX(Math.PI / 2);
    const colHex = lm.zone === 'sun' ? 0xffc048 : lm.zone === 'night' ? 0x4ef2ff : 0xfff0aa;
    const beamMesh = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: colHex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beamMesh.position.copy(start);
    beamMesh.lookAt(gateTop);
    beamMesh.visible = false;
    root.add(beamMesh);
    convergenceBeams.set(lm.id, beamMesh);
  }

  // Build 8 hidden survey shrines.
  const shrineMeshes = new Map();
  for (const sh of worldData.shrines) {
    const sg = new THREE.Group();
    sg.position.set(sh.x, sh.y, sh.z);
    const colHex = sh.zone === 'sun' ? 0xffa63d : sh.zone === 'night' ? 0x4df0ff : 0xf6eab2;
    const obelisk = new THREE.Mesh(new THREE.ConeGeometry(1.8, 9.5, 4), slateSteel);
    obelisk.position.y = 4.75;
    sg.add(obelisk);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 8, 24), new THREE.MeshBasicMaterial({ color: colHex }));
    halo.position.y = 6.8;
    halo.rotation.x = Math.PI / 2;
    sg.add(halo);
    const miniBeam = makeBeam(55, 0.6, colHex, 0.16);
    miniBeam.position.y = 4;
    sg.add(miniBeam);
    root.add(sg);
    shrineMeshes.set(sh.id, { group: sg, halo, miniBeam });
  }

  // Build 18 spinning floating Meridian Shards.
  const shardMeshes = new Map();
  const shardGeo = new THREE.OctahedronGeometry(1.25, 0);
  for (const sh of worldData.shards) {
    const colHex = sh.zone === 'sun' ? 0xffc852 : sh.zone === 'night' ? 0x56f4ff : 0xffffff;
    const mat = new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.4,
    });
    const mesh = new THREE.Mesh(shardGeo, mat);
    mesh.position.set(sh.x, sh.y, sh.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.05, 20),
      new THREE.MeshBasicMaterial({ color: colHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    mesh.add(ring);
    root.add(mesh);
    shardMeshes.set(sh.id, mesh);
  }

  // Luminous 3D Ground Route Ribbon + animated chevron flow Shader + floating guide arches.
  const routeGroup = new THREE.Group();
  root.add(routeGroup);
  const routeUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0xffc64d) },
    uColorB: { value: new THREE.Color(0x4cf2ff) },
  };
  const routeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: routeUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float across = abs(vUv.y - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.18, 0.95, across);
        float edge = smoothstep(0.55, 0.80, across) * (1.0 - smoothstep(0.82, 1.0, across));
        float chevronCoord = fract(vUv.x * 1.15 - uTime * 2.2 - across * 0.48);
        float chevron = smoothstep(0.0, 0.16, chevronCoord) * (1.0 - smoothstep(0.16, 0.46, chevronCoord));
        vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.014, 0.0, 1.0));
        col += vec3(0.35, 0.35, 0.35) * chevron;
        float alpha = (core * 0.44 + edge * 0.68 + chevron * core * 0.52);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  let routeRibbonMesh = null;
  const routeWayGates = [];
  const gateGeo = new THREE.TorusGeometry(2.2, 0.14, 6, 18, Math.PI);
  const gateMat = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.72 });

  // Clean slender translucent target column marking current quest destination without washing out horizon landmarks.
  const targetBeam = makeBeam(240, 1.65, 0xffe07d, 0.22);
  root.add(targetBeam);

  function updateRouteVisual(route) {
    if (routeRibbonMesh) {
      routeGroup.remove(routeRibbonMesh);
      routeRibbonMesh.geometry.dispose();
      routeRibbonMesh = null;
    }
    while (routeWayGates.length) {
      routeGroup.remove(routeWayGates.pop());
    }
    if (!route || route.samples.length < 2) return;

    const pts = route.samples;
    const width = 2.4;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;
      const rx = -tz * width;
      const rz = tx * width;
      const p = pts[i];
      const y = p.y + 0.52;

      positions.push(p.x - rx, y, p.z - rz);
      positions.push(p.x + rx, y, p.z + rz);
      const u = p.dist * 0.085;
      uvs.push(u, 0, u, 1);

      if (i < pts.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }

      if (i > 1 && i < pts.length - 2 && i % 5 === 0) {
        const g = new THREE.Mesh(gateGeo, gateMat);
        g.position.set(p.x, p.y + 0.25, p.z);
        g.rotation.y = Math.atan2(tx, tz) + Math.PI / 2;
        routeGroup.add(g);
        routeWayGates.push(g);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    routeRibbonMesh = new THREE.Mesh(geo, routeMat);
    routeGroup.add(routeRibbonMesh);

    const end = pts[pts.length - 1];
    targetBeam.position.set(end.x, end.y, end.z);
  }

  function syncWorldStates(worldState) {
    let calibratedCount = 0;
    for (const lm of worldState.landmarks) {
      const vis = landmarkVisuals.get(lm.id);
      if (!vis) continue;
      if (lm.calibrated) {
        calibratedCount++;
        vis.beam.material.opacity = 0.26;
        vis.beam.scale.set(1.25, 1.25, 1.25);
        if (vis.padRing) vis.padRing.material.color.setHex(0x69ff9c);
      }
      const cBeam = convergenceBeams.get(lm.id);
      if (cBeam) cBeam.visible = Boolean(lm.calibrated);
    }

    const gateVis = landmarkVisuals.get('convergence');
    if (gateVis) {
      const done = calibratedCount >= 5;
      gateVis.beam.material.opacity = done ? 0.56 : 0.14 + calibratedCount * 0.05;
      gateVis.beam.scale.set(done ? 2.2 : 1.0, done ? 1.45 : 1.0, done ? 2.2 : 1.0);
    }

    for (const sh of worldState.shrines) {
      const vis = shrineMeshes.get(sh.id);
      if (vis && sh.discovered) vis.miniBeam.material.opacity = 0.36;
    }
    for (const shard of worldState.shards) {
      const mesh = shardMeshes.get(shard.id);
      if (mesh) mesh.visible = !shard.collected;
    }
  }

  return {
    updateRouteVisual,
    syncWorldStates,
    update(dt, elapsed) {
      routeUniforms.uTime.value = elapsed;
      for (const item of animatedParts) {
        item.mesh.rotation[item.axis] += item.speed * dt;
        if (item.bob) item.mesh.position.y = item.baseY + Math.sin(elapsed * 1.8) * item.bob;
      }
      for (const sh of worldData.shards) {
        if (sh.collected) continue;
        const mesh = shardMeshes.get(sh.id);
        if (mesh) {
          mesh.rotation.y = elapsed * 2.1 + sh.phase;
          mesh.position.y = sh.y + Math.sin(elapsed * 2.6 + sh.phase) * 0.45;
        }
      }
      for (const [, vis] of landmarkVisuals) {
        if (vis.padRing) {
          const pulse = 1 + Math.sin(elapsed * 3.0) * 0.05;
          vis.padRing.scale.set(pulse, pulse, 1);
        }
      }
    },
  };
}
