// Articulated 3D Explorer character and sleek pearl-titanium Strider Hover-Rover with twin soft-glow thruster trails.

import * as THREE from 'three';

function makeTrailGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function buildEntities(scene) {
  const trailTex = makeTrailGlowTexture();

  // ---------------- 1. Explorer Character (On Foot) ----------------
  const playerGroup = new THREE.Group();
  scene.add(playerGroup);

  const suitWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.36, metalness: 0.22 });
  const suitOrange = new THREE.MeshStandardMaterial({ color: 0xff752b, emissive: 0x7a2c05, emissiveIntensity: 0.42, roughness: 0.34 });
  const suitSlate = new THREE.MeshStandardMaterial({ color: 0x35435e, roughness: 0.52, metalness: 0.38 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x56f5ff, emissive: 0x1aa4d4, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.85 });

  const bodyPivot = new THREE.Group();
  playerGroup.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.06, 0.56), suitWhite);
  torso.position.y = 1.44;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 0.62), suitOrange);
  chestBand.position.y = 1.58;
  bodyPivot.add(chestBand);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12), suitWhite);
  head.position.y = 2.28;
  head.castShadow = true;
  bodyPivot.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.36), visorMat);
  visor.position.set(0, 2.30, 0.26);
  bodyPivot.add(visor);

  // Survey telemetry backpack + glowing antenna + dynamic explorer scarf/cape.
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.86, 0.38), suitSlate);
  backpack.position.set(0, 1.54, -0.44);
  bodyPivot.add(backpack);

  const packStrip = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.40), visorMat);
  packStrip.position.set(0, 1.78, -0.45);
  bodyPivot.add(packStrip);

  const packBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc84d }));
  packBeacon.position.set(0.24, 2.40, -0.48);
  bodyPivot.add(packBeacon);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), suitWhite);
  antenna.position.set(0.24, 2.04, -0.48);
  bodyPivot.add(antenna);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.18), new THREE.MeshStandardMaterial({ color: 0xff7c2e, emissive: 0x4f1c04, emissiveIntensity: 0.25, side: THREE.DoubleSide, roughness: 0.5 }));
  cape.position.set(0, 1.38, -0.66);
  cape.rotation.x = 0.22;
  bodyPivot.add(cape);

  const legGeo = new THREE.BoxGeometry(0.33, 0.90, 0.36);
  const leftLeg = new THREE.Mesh(legGeo, suitSlate);
  leftLeg.position.set(-0.24, 0.46, 0);
  leftLeg.castShadow = true;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, suitSlate);
  rightLeg.position.set(0.24, 0.46, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(rightLeg);

  const armGeo = new THREE.BoxGeometry(0.24, 0.78, 0.26);
  const leftArm = new THREE.Mesh(armGeo, suitWhite);
  leftArm.position.set(-0.62, 1.40, 0);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, suitWhite);
  rightArm.position.set(0.62, 1.40, 0);
  bodyPivot.add(rightArm);

  const playerShadow = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe496, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
  );
  playerShadow.rotation.x = -Math.PI / 2;
  playerShadow.position.y = 0.08;
  playerGroup.add(playerShadow);

  // ---------------- 2. Strider Hover-Rover Vehicle ----------------
  const roverGroup = new THREE.Group();
  scene.add(roverGroup);

  const roverHull = new THREE.Group();
  roverGroup.add(roverHull);

  // High-contrast pearl white, titanium slate, solar orange, and luminous cyan cockpit for instant silhouette readability!
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x455674, roughness: 0.32, metalness: 0.65 });
  const pearlWhite = new THREE.MeshStandardMaterial({ color: 0xf0f4fa, roughness: 0.28, metalness: 0.38 });
  const roverOrange = new THREE.MeshStandardMaterial({ color: 0xff812e, emissive: 0x802c06, emissiveIntensity: 0.45, roughness: 0.28 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x5df5ff,
    emissive: 0x168db8,
    emissiveIntensity: 0.82,
    roughness: 0.1,
    metalness: 0.85,
    transparent: true,
    opacity: 0.90,
  });

  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.94, 5.15), titaniumMat);
  mainBody.position.y = 0.56;
  mainBody.castShadow = true;
  roverHull.add(mainBody);

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.42, 4.55), pearlWhite);
  topDeck.position.set(0, 1.12, -0.05);
  roverHull.add(topDeck);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.64, 1.55), roverOrange);
  nose.position.set(0, 0.64, 2.85);
  nose.rotation.x = 0.14;
  roverHull.add(nose);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.88, 2.25), canopyMat);
  canopy.position.set(0, 1.50, 0.42);
  roverHull.add(canopy);

  for (const sx of [-1.62, 1.62]) {
    const pontoon = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.76, 4.85), pearlWhite);
    pontoon.position.set(sx, 0.40, 0.1);
    pontoon.castShadow = true;
    roverHull.add(pontoon);

    const sideAccent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 4.35), roverOrange);
    sideAccent.position.set(sx, 0.66, 0.15);
    roverHull.add(sideAccent);
  }

  const fin = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.78), roverOrange);
  fin.position.set(0, 1.82, -2.08);
  roverHull.add(fin);
  for (const sx of [-1.18, 1.18]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.78, 0.58), titaniumMat);
    strut.position.set(sx, 1.44, -2.08);
    roverHull.add(strut);
  }

  const hoverRingMat = new THREE.MeshBasicMaterial({ color: 0x52f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const hoverRings = [];
  for (const [rx, rz] of [[-1.6, 1.7], [1.6, 1.7], [-1.6, -1.5], [1.6, -1.5]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.40, 0.68, 18), hoverRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(rx, -0.04, rz);
    roverHull.add(ring);
    hoverRings.push(ring);
  }

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff4cc });
  for (const sx of [-0.74, 0.74]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.20, 0.12), headlightMat);
    lamp.position.set(sx, 0.80, 3.55);
    roverHull.add(lamp);
  }

  // Twin rear thruster exhaust cones.
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x52f3ff,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffd262,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const thrusterPlumes = [];
  for (const sx of [-0.76, 0.76]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.48, 10), titaniumMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(sx, 0.65, -2.62);
    roverHull.add(nozzle);

    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.8, 10), plumeMat);
    outerCone.rotation.x = -Math.PI / 2;
    outerCone.position.set(sx, 0.65, -4.05);
    roverHull.add(outerCone);

    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.8, 8), plumeCoreMat);
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.set(sx, 0.65, -3.55);
    roverHull.add(innerCone);
    thrusterPlumes.push({ outer: outerCone, inner: innerCone });
  }

  const roverGroundHalo = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.75, 32),
    new THREE.MeshBasicMaterial({ color: 0x52f2ff, transparent: true, opacity: 0.56, side: THREE.DoubleSide })
  );
  roverGroundHalo.rotation.x = -Math.PI / 2;
  roverGroundHalo.position.y = 0.14;
  roverGroup.add(roverGroundHalo);

  // Twin sleek soft-glowing slipstream wakes emitted directly from left & right thrusters!
  const trailCount = 56;
  const trailPos = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.PointsMaterial({
    color: 0x62f4ff,
    size: 1.9,
    map: trailTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  scene.add(trailPoints);
  let trailHead = 0;

  return {
    playerGroup,
    roverGroup,
    clearTrail() {
      trailPos.fill(0);
      trailGeo.attributes.position.needsUpdate = true;
      trailMat.opacity = 0;
    },
    update(state, dt, elapsed, terrain) {
      const { player, rover, mode, thermal } = state;

      playerGroup.visible = mode === 'foot';
      if (mode === 'foot') {
        playerGroup.position.set(player.x, player.y, player.z);
        playerGroup.rotation.y = player.yaw;

        const speedRatio = Math.min(1, Math.hypot(player.vx, player.vz) / 14);
        const stride = Math.sin(elapsed * (9 + speedRatio * 5)) * speedRatio;
        leftLeg.rotation.x = stride * 0.68;
        rightLeg.rotation.x = -stride * 0.68;
        leftArm.rotation.x = -stride * 0.55;
        rightArm.rotation.x = stride * 0.55;
        bodyPivot.position.y = Math.abs(stride) * 0.12;
        cape.rotation.x = 0.24 + speedRatio * 0.65 + Math.sin(elapsed * 6) * 0.08;
      }

      const groundY = terrain.surfaceHeight(rover.x, rover.z);
      const bob = Math.sin(elapsed * 3.6) * 0.15;
      roverGroup.position.set(rover.x, groundY, rover.z);
      roverGroup.rotation.y = rover.yaw;

      roverHull.position.y = Math.max(0.55, rover.y - groundY) + bob;
      roverHull.rotation.z = -rover.steerBank * 0.22;
      roverHull.rotation.x = rover.pitchTilt;

      const speedAbs = Math.abs(rover.speed);
      const boostFactor = rover.boosting || thermal.overdriveTimer > 0 ? 1.85 : 1.0;
      const flameScale = (0.35 + Math.min(1.65, speedAbs / 34)) * boostFactor;

      plumeMat.color.setHex(thermal.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff);
      hoverRingMat.color.setHex(thermal.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff);
      roverGroundHalo.material.color.setHex(thermal.overdriveTimer > 0 ? 0xffcb57 : 0x52f3ff);

      for (const p of thrusterPlumes) {
        p.outer.scale.set(1, flameScale, 1);
        p.outer.position.z = -2.65 - flameScale * 1.15;
        p.inner.scale.set(1, flameScale * 0.85, 1);
        p.inner.position.z = -2.65 - flameScale * 0.72;
      }

      for (const ring of hoverRings) {
        const s = 0.92 + Math.sin(elapsed * 8) * 0.1;
        ring.scale.set(s, s, 1);
      }

      if (mode === 'rover' && speedAbs > 12) {
        const rightX = Math.cos(rover.yaw);
        const rightZ = -Math.sin(rover.yaw);
        const backX = rover.x - Math.sin(rover.yaw) * 3.4;
        const backZ = rover.z - Math.cos(rover.yaw) * 3.4;
        const by = rover.y + 0.65;
        for (const side of [-0.76, 0.76]) {
          trailPos[trailHead * 3] = backX + rightX * side;
          trailPos[trailHead * 3 + 1] = by;
          trailPos[trailHead * 3 + 2] = backZ + rightZ * side;
          trailHead = (trailHead + 1) % trailCount;
        }
        trailGeo.attributes.position.needsUpdate = true;
        trailMat.opacity = Math.min(0.68, speedAbs / 52);
        trailMat.color.setHex(thermal.overdriveTimer > 0 ? 0xffcf60 : 0x5cf2ff);
      } else {
        trailMat.opacity = Math.max(0, trailMat.opacity - dt * 1.8);
      }
    },
  };
}
