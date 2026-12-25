// Meridian Outpost Village: porched research cabins, timber-lattice windmills, glowing campfire,
// wooden paddock fences, readable trail signposts, and 3 stylized hatted survey NPCs.
import * as THREE from 'three';
import { NPC_SPECS } from './config.js';
import { addToonOutline, createNameplateSprite, createSailLatticeTexture, createSignpostTexture, createStoneMasonryTexture } from './textures.js';

export function buildSettlement(scene, terrain) {
  const root = new THREE.Group();
  scene.add(root);

  const stoneTex = createStoneMasonryTexture();
  const wallCream = new THREE.MeshStandardMaterial({ color: 0xf4e8d2, map: stoneTex, roughness: 0.72 });
  const roofSun = new THREE.MeshStandardMaterial({ color: 0xd95f34, roughness: 0.58 });
  const roofIce = new THREE.MeshStandardMaterial({ color: 0x2682ab, roughness: 0.54 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6f492b, roughness: 0.8 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x3b4963, roughness: 0.5, metalness: 0.45 });
  const winG = new THREE.MeshBasicMaterial({ color: 0xffe48a }), winC = new THREE.MeshBasicMaterial({ color: 0x72f5ff });
  const sailSun = new THREE.MeshStandardMaterial({ map: createSailLatticeTexture(true), side: THREE.DoubleSide, roughness: 0.55 });
  const sailIce = new THREE.MeshStandardMaterial({ map: createSailLatticeTexture(false), side: THREE.DoubleSide, roughness: 0.55 });

  const windmills = [], npcMeshes = [], flames = [];

  function addCabin(x, z, rotY, isSun) {
    const y = terrain.groundHeight(x, z), g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.9, 6.2), slate); base.position.y = 0.45; g.add(base);
    const body = addToonOutline(new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.3, 5.4), wallCream), 1.025);
    body.position.y = 2.65; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const roof = addToonOutline(new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.1, 4), isSun ? roofSun : roofIce), 1.03);
    roof.position.y = 6.25; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    // Wooden entry porch awning + hanging lantern + framed glowing windows
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.8), isSun ? roofSun : roofIce);
    awning.position.set(0, 3.25, 3.4); awning.rotation.x = 0.25; g.add(awning);
    for (const sx of [-1.2, 1.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 6), wood); p.position.set(sx, 1.8, 4.1); g.add(p); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.25), wood); door.position.set(0, 1.7, 2.75); g.add(door);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), isSun ? winG : winC); lantern.position.set(0.95, 2.75, 3.6); g.add(lantern);
    for (const sx of [-2.15, 2.15]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.36, 0.22), wood); fr.position.set(sx, 2.95, 2.72); g.add(fr);
      const wn = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 0.26), isSun ? winG : winC); wn.position.set(sx, 2.95, 2.75); g.add(wn);
    }
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 0.9), slate); ch.position.set(2.0, 6.4, -1.0); g.add(ch);
    // Supply crates beside porch
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), wood); crate.position.set(-2.5, 0.85, 3.5); g.add(crate);
    root.add(g);
  }

  function addWindmill(x, z, rotY, isSun) {
    const y = terrain.groundHeight(x, z), g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    const tw = addToonOutline(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.6, 16.8, 8), wallCream), 1.025);
    tw.position.y = 8.4; tw.castShadow = true; g.add(tw);
    const cap = addToonOutline(new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.9, 8), isSun ? roofSun : roofIce), 1.04);
    cap.position.y = 18.0; g.add(cap);
    const hub = new THREE.Group(); hub.position.set(0, 15.0, 2.25); g.add(hub);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.1, 8), wood); boss.rotation.x = Math.PI / 2; hub.add(boss);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.6, 0.22), wood); spar.position.y = 4.8; arm.add(spar);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 7.6), isSun ? sailSun : sailIce); cloth.position.set(1.22, 5.4, 0.06); arm.add(cloth);
      hub.add(arm);
    }
    root.add(g); windmills.push({ hub, speed: isSun ? 0.72 : -0.78 });
  }

  function addFence(x1, z1, x2, z2, segs = 4) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = terrain.groundHeight(x, z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.45, 6), wood); post.position.set(x, y + 0.72, z); root.add(post);
      if (i < segs) {
        const nx = x1 + (x2 - x1) * ((i + 1) / segs), nz = z1 + (z2 - z1) * ((i + 1) / segs), ny = terrain.groundHeight(nx, nz);
        const dx = nx - x, dz = nz - z, len = Math.hypot(dx, dz);
        for (const hOff of [0.58, 1.08]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, len), wood);
          rail.position.set((x + nx) * 0.5, (y + ny) * 0.5 + hOff, (z + nz) * 0.5);
          rail.rotation.y = Math.atan2(dx, dz); root.add(rail);
        }
      }
    }
  }

  function addCampfire(x, z) {
    const y = terrain.surfaceHeight(x, z), g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), slate);
      st.position.set(Math.cos(a) * 0.85, 0.18, Math.sin(a) * 0.85); g.add(st);
    }
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 6), wood); log1.rotation.z = Math.PI / 2; log1.position.y = 0.22; g.add(log1);
    const log2 = log1.clone(); log2.rotation.y = Math.PI / 2; g.add(log2);
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.25, 6), new THREE.MeshBasicMaterial({ color: 0xff7b1c })); f1.position.y = 0.72; g.add(f1);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 6), new THREE.MeshBasicMaterial({ color: 0xffe066 })); f2.position.y = 0.62; g.add(f2);
    const glow = new THREE.PointLight(0xff9b36, 1.8, 18); glow.position.y = 1.6; g.add(glow);
    root.add(g); flames.push({ f1, f2, glow });
  }

  function addSignpost(x, z, rotY, title, sub, accent) {
    const y = terrain.surfaceHeight(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.3, 6), wood); pole.position.y = 1.65; g.add(pole);
    const bMat = new THREE.MeshBasicMaterial({ map: createSignpostTexture(title, sub, accent) });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.28, 0.18), [wood, wood, wood, wood, bMat, bMat]);
    board.position.y = 2.75; g.add(board); root.add(g);
  }

  addCabin(-19.5, 214, 0.55, true); addCabin(-25.5, 226, 0.85, true); addCabin(21.5, 212, -0.62, false);
  addWindmill(-31, 194, 0.35, true); addWindmill(33, 192, -0.35, false);
  addWindmill(-28, 102, 0.25, true); addCabin(-21, 108, 0.45, true);
  addFence(-15, 224, -15, 208, 3); addFence(15.5, 224, 16.5, 206, 3);
  addCampfire(-8.6, 222.5);

  addSignpost(11.6, 214, -0.28, 'VIADUCT BRIDGE', '180m ↑', '#ffd262');
  addSignpost(-10.4, 212, 0.25, 'AMBER DOME', '← 240m', '#ff9d3b');
  addSignpost(11.4, 104, -0.32, 'PRISM ARCH', '240m →', '#56f2ff');

  const skin = new THREE.MeshStandardMaterial({ color: 0xf2c8a2, roughness: 0.7 });
  for (const spec of NPC_SPECS) {
    const ny = terrain.surfaceHeight(spec.x, spec.z), g = new THREE.Group();
    g.position.set(spec.x, ny, spec.z); g.rotation.y = spec.yaw;
    const coatM = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.55 });
    const hatM = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.5 });
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.84, 8), slate); lg.position.y = 0.42; g.add(lg);
    const bd = addToonOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 1.18, 8), coatM), 1.06); bd.position.y = 1.34; bd.castShadow = true; g.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), skin); hd.position.y = 2.18; g.add(hd);
    const br = addToonOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.1, 12), hatM), 1.04); br.position.y = 2.4; g.add(br);
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.56, 10), hatM); cr.position.y = 2.68; g.add(cr);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), wood); staff.position.set(0.54, 1.1, 0.1); staff.rotation.z = -0.1; g.add(staff);
    const plate = createNameplateSprite(spec.name, spec.role, spec.coatColor === 0xc95a2b ? '#ffae52' : '#6cf2ff');
    plate.position.set(0, 3.7, 0); g.add(plate);
    root.add(g); npcMeshes.push({ group: g, baseY: ny });
  }

  return {
    update(dt, elapsed) {
      for (const wm of windmills) wm.hub.rotation.z += wm.speed * dt;
      for (let i = 0; i < npcMeshes.length; i++) npcMeshes[i].group.position.y = npcMeshes[i].baseY + Math.abs(Math.sin(elapsed * 2.2 + i)) * 0.07;
      for (const f of flames) {
        const s = 0.88 + Math.sin(elapsed * 14) * 0.16;
        f.f1.scale.set(1, s, 1); f.f2.scale.set(1, 0.9 + Math.cos(elapsed * 17) * 0.18, 1);
        f.glow.intensity = 1.5 + Math.sin(elapsed * 11) * 0.35;
      }
    },
  };
}
