// Meridian Zero V5 entry point: WebGL2 renderer, tri-modal camera, 3-route visualization, creatures, NPC quests & hooks.
import * as THREE from 'three';
import { DEFAULT_SEED } from './config.js';
import { createTerrain } from './terrain.js';
import { generateWorldData } from './world-data.js';
import { createNavigator } from './navigation.js';
import { buildWorldEnvironment } from './scene-world.js';
import { buildAmbientLife } from './ambient.js';
import { buildCreaturesAndBanners } from './creatures.js';
import { buildSettlement } from './settlement.js';
import { buildLandmarksAndRoutes } from './scene-landmarks.js';
import { buildEntities } from './entities.js';
import { createPhysicsState, recallRoverNearby, stepPhysics, toggleGliderMode, toggleVehicleMode } from './physics.js';
import { createQuestManager } from './quests.js';
import { createMapRenderer } from './minimap.js';
import { createAudioEngine } from './audio.js';
import { createHudController } from './hud.js';

const { sin, cos, abs, min, max, PI } = Math;

function bootGame(initialSeed) {
  const cv = document.getElementById('viewport');
  const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(min(window.devicePixelRatio || 1, 2)); ren.setSize(innerWidth, innerHeight);
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;

  const cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.4, 2400), audio = createAudioEngine();
  let scene, terrain, worldData, nav, envV, ambV, critV, setV, lmV, entV, state, quests, mapR, hud;
  let camYaw = 0, camPitch = 0.14, camZoom = 1, drag = false, lx = 0, ly = 0, elapsed = 0, routeAcc = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), keys = new Set();
  const input = { forward: false, backward: false, left: false, right: false, boost: false, jump: false };
  const activePos = () => (state.mode === 'rover' ? state.rover : state.player);

  const syncInput = () => {
    input.forward = keys.has('KeyW') || keys.has('ArrowUp'); input.backward = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft'); input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight'); input.jump = keys.has('Space');
  };
  const refreshRouteVisuals = () => { const s = quests.getSummary(state); lmV.updateRouteVisual(s.route, s.routeOptions); };
  const setRoutePref = (p) => { quests.setRoutePreference(p, activePos()); refreshRouteVisuals(); audio.playPing(); };
  const chooseNpcOption = (i) => { const r = quests.selectDialogOption(i, state, terrain, audio); if (r?.routeChanged) refreshRouteVisuals(); return r; };

  function performContextAction() {
    audio.unlock();
    const res = quests.calibrateNearestLandmark(state, audio);
    if (res) { lmV.syncWorldStates(worldData); refreshRouteVisuals(); return res; }
    return state.mode === 'foot' ? toggleVehicleMode(state, terrain, audio) : null;
  }

  function rebuildWorld(seed) {
    scene = new THREE.Scene(); terrain = createTerrain(seed); worldData = generateWorldData(terrain, seed); nav = createNavigator(terrain);
    envV = buildWorldEnvironment(scene, terrain, worldData); ambV = buildAmbientLife(scene, terrain, seed);
    critV = buildCreaturesAndBanners(scene, terrain); setV = buildSettlement(scene, terrain);
    lmV = buildLandmarksAndRoutes(scene, terrain, worldData); entV = buildEntities(scene);
    state = createPhysicsState(terrain); quests = createQuestManager(worldData, nav);
    quests.setTarget('viaduct', state.player, 'fastest'); refreshRouteVisuals(); lmV.syncWorldStates(worldData);

    const onSelectLm = (id) => { quests.setTarget(id, activePos()); refreshRouteVisuals(); audio.playPing(); };
    mapR = createMapRenderer(terrain, worldData, document.getElementById('minimap-canvas'), document.getElementById('atlas-canvas'), onSelectLm);
    hud = createHudController(worldData, {
      onSelectLandmark: onSelectLm, onRoutePref: setRoutePref, onInteract: performContextAction,
      onSelectDialogOption: chooseNpcOption, onCloseDialog: () => quests.closeDialog(), onToggleMute: () => audio.toggleMute(),
      onNewSeed: () => rebuildWorld(((seed * 1664525 + 1013904223) >>> 0) % 8999999 + 1000000),
    });
    camYaw = 0; camPitch = 0.14; camZoom = 1;
    camPos.set(0.2, state.player.y + 6.4, state.player.z + 13.5); camLook.set(0, state.player.y + 4.4, state.player.z - 80);
    cam.position.copy(camPos); cam.lookAt(camLook);
  }

  const keyAct = {
    Digit1: () => setRoutePref('fastest'), Digit2: () => setRoutePref('sun'), Digit3: () => setRoutePref('night'),
    KeyM: () => hud.setAtlasOpen(!hud.isAtlasOpen()), Tab: () => hud.setAtlasOpen(!hud.isAtlasOpen()),
    Escape: () => { if (hud.isAtlasOpen()) hud.setAtlasOpen(false); },
    KeyE: () => toggleVehicleMode(state, terrain, audio), KeyV: () => toggleVehicleMode(state, terrain, audio),
    KeyG: () => toggleGliderMode(state, terrain, audio), KeyF: performContextAction,
    KeyQ: () => { quests.cycleTarget(activePos()); refreshRouteVisuals(); audio.playPing(); },
    KeyR: () => recallRoverNearby(state, terrain, audio),
    KeyZ: () => { terrain.setLibration(terrain.getLibration() - 12); audio.playPing(); },
    KeyC: () => { terrain.setLibration(terrain.getLibration() + 12); audio.playPing(); },
    KeyX: () => audio.toggleMute(),
  };

  addEventListener('keydown', (ev) => {
    audio.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(ev.code)) ev.preventDefault();
    keys.add(ev.code); syncInput(); if (ev.repeat) return;
    if (quests.isDialogOpen()) {
      const idx = { Digit1: 0, Digit2: 1, Digit3: 2 }[ev.code];
      if (idx !== undefined) chooseNpcOption(idx); else if (ev.code === 'Escape' || ev.code === 'KeyF') quests.closeDialog();
      return;
    }
    if (ev.code === 'Space' && state.mode === 'foot' && !state.player.grounded) toggleGliderMode(state, terrain, audio);
    else keyAct[ev.code]?.();
  });
  addEventListener('keyup', (ev) => { keys.delete(ev.code); syncInput(); });
  cv.addEventListener('mousedown', (ev) => { audio.unlock(); if (ev.button === 0 || ev.button === 2) { drag = true; lx = ev.clientX; ly = ev.clientY; } });
  addEventListener('mouseup', () => { drag = false; });
  addEventListener('mousemove', (ev) => { if (!drag) return; camYaw -= (ev.clientX - lx) * 0.0052; camPitch = max(0.06, min(0.68, camPitch + (ev.clientY - ly) * 0.0042)); lx = ev.clientX; ly = ev.clientY; });
  cv.addEventListener('wheel', (ev) => { camZoom = max(0.7, min(1.65, camZoom + ev.deltaY * 0.0008)); }, { passive: true });
  cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });

  function updateCamera(dt, snap = false) {
    const isR = state.mode === 'rover', isG = state.mode === 'glider', f = activePos();
    if (((isR && abs(state.rover.speed) > 4) || isG) && !drag) {
      let d = (PI - f.yaw - camYaw + PI) % (PI * 2); if (d < 0) d += PI * 2; camYaw += (d - PI) * min(1, 2.8 * dt);
    }
    const dist = (isG ? 16.5 : isR ? 17.5 : 13) * camZoom + (isR ? min(5.5, abs(state.rover.speed) * 0.065) : 0);
    const h = (isG ? 6.2 : isR ? 6.8 : 5.2) + sin(camPitch) * dist * 0.62, ix = f.x + sin(camYaw) * dist, iz = f.z + cos(camYaw) * dist;
    const iy = max(terrain.surfaceHeight(ix, iz) + 2.4, f.y + h), la = isG ? 46 : isR ? 34 : 26;
    const lx2 = f.x - sin(camYaw) * la, lz2 = f.z - cos(camYaw) * la, ly2 = f.y + (isG ? -2 : isR ? 3.8 : 3.2);
    if (snap) { camPos.set(ix, iy, iz); camLook.set(lx2, ly2, lz2); }
    else { const k = min(1, 7.5 * dt); camPos.lerp(new THREE.Vector3(ix, iy, iz), k); camLook.lerp(new THREE.Vector3(lx2, ly2, lz2), k); }
    const fov = isG ? 66 : isR ? 60 + min(10, abs(state.rover.speed) * 0.12) + (state.rover.boosting ? 5 : 0) : 58;
    if (abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * min(1, 6 * dt); cam.updateProjectionMatrix(); }
    cam.position.copy(camPos); cam.lookAt(camLook);
  }

  function stepSim(dt, snap = false) {
    elapsed += dt;
    if (!hud.isAtlasOpen() && !quests.isDialogOpen()) stepPhysics(state, input, camYaw, terrain, dt, audio);
    if (quests.update(state, dt, audio)) lmV.syncWorldStates(worldData);
    if ((routeAcc += dt) >= 0.45) { routeAcc = 0; quests.refreshRoute(activePos()); refreshRouteVisuals(); }
    const f = activePos();
    envV.update(dt, elapsed, f); ambV.update(dt, elapsed); critV.update(dt, elapsed); setV.update(dt, elapsed);
    lmV.update(dt, elapsed); entV.update(state, dt, elapsed, terrain); audio.update(state, dt); updateCamera(dt, snap);
    const sum = quests.getSummary(state);
    hud.update(state, sum, quests.getInteractPrompt(state), camYaw, mapR, terrain.getLibration());
    mapR.renderMinimap(state, sum); if (hud.isAtlasOpen()) mapR.renderAtlas(state, sum);
    ren.render(scene, cam);
  }

  rebuildWorld(initialSeed); stepSim(0.016, true);
  let lastTs = performance.now();
  (function loop(now) { requestAnimationFrame(loop); stepSim(min(0.05, max(0.001, (now - lastTs) / 1000)), false); lastTs = now; }(lastTs));

  window.__MERIDIAN_ZERO__ = {
    getState: () => ({ mode: state.mode, player: { ...state.player }, rover: { ...state.rover }, thermal: { ...state.thermal }, stats: { ...state.stats }, summary: quests.getSummary(state), connectivity: worldData.connectivity, atlasOpen: hud.isAtlasOpen(), dialogOpen: quests.isDialogOpen() }),
    getInternals: () => ({
      state, terrain, worldData, quests, landmarkVisuals: lmV, entityVisuals: entV, hud, mapRenderer: mapR, keys, refreshRouteVisuals,
      setCamera(y, p, z = 1, cp = null, cl = null) {
        camYaw = y; camPitch = p; camZoom = z;
        if (cp && cl) { camPos.set(cp[0], cp[1], cp[2]); camLook.set(cl[0], cl[1], cl[2]); cam.position.copy(camPos); cam.lookAt(camLook); }
        else updateCamera(0.016, true);
      },
      performAction: performContextAction, chooseNpcOption,
      toggleMode: () => toggleVehicleMode(state, terrain, audio), toggleGlider: () => toggleGliderMode(state, terrain, audio),
      renderNow: () => ren.render(scene, cam),
    }),
    stepFrames(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) stepSim(dt, false); },
  };
}

const seedArg = Number(new URLSearchParams(location.search).get('seed'));
bootGame(Number.isInteger(seedArg) && seedArg > 0 ? seedArg : DEFAULT_SEED);
