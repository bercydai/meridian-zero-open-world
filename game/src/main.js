// Meridian Zero entry point: WebGL2 renderer, horizon-framing tri-modal camera,
// Outpost settlement, living sky ambient life, keyboard/mouse controls, and deterministic playtest hooks.

import * as THREE from 'three';
import { DEFAULT_SEED } from './config.js';
import { createTerrain } from './terrain.js';
import { generateWorldData } from './world-data.js';
import { createNavigator } from './navigation.js';
import { buildWorldEnvironment } from './scene-world.js';
import { buildAmbientLife } from './ambient.js';
import { buildSettlement } from './settlement.js';
import { buildLandmarksAndRoutes } from './scene-landmarks.js';
import { buildEntities } from './entities.js';
import { createPhysicsState, recallRoverNearby, stepPhysics, toggleGliderMode, toggleVehicleMode } from './physics.js';
import { createQuestManager } from './quests.js';
import { createMapRenderer } from './minimap.js';
import { createAudioEngine } from './audio.js';
import { createHudController } from './hud.js';

function readInitialSeed() {
  const s = Number(new URLSearchParams(window.location.search).get('seed'));
  return Number.isInteger(s) && s > 0 ? s : DEFAULT_SEED;
}

function bootGame(initialSeed) {
  const canvas = document.getElementById('viewport');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const atlasCanvas = document.getElementById('atlas-canvas');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 2400);
  const audio = createAudioEngine();

  let scene, terrain, worldData, navigator, envVisuals, ambientVisuals, settlementVisuals, landmarkVisuals, entityVisuals;
  let state, quests, mapRenderer, hud;

  let cameraYaw = 0, cameraPitch = 0.16, cameraZoom = 1.0;
  let draggingMouse = false, lastMouseX = 0, lastMouseY = 0;
  let elapsed = 0, routeRefreshAcc = 0;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const keys = new Set();
  const input = { forward: false, backward: false, left: false, right: false, boost: false, jump: false };

  function syncInputFromKeys() {
    input.forward = keys.has('KeyW') || keys.has('ArrowUp');
    input.backward = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.jump = keys.has('Space');
  }

  function rebuildWorld(seed) {
    scene = new THREE.Scene();
    terrain = createTerrain(seed);
    worldData = generateWorldData(terrain, seed);
    navigator = createNavigator(terrain);
    envVisuals = buildWorldEnvironment(scene, terrain, worldData);
    ambientVisuals = buildAmbientLife(scene, terrain, seed);
    settlementVisuals = buildSettlement(scene, terrain);
    landmarkVisuals = buildLandmarksAndRoutes(scene, terrain, worldData);
    entityVisuals = buildEntities(scene);
    state = createPhysicsState(terrain);
    quests = createQuestManager(worldData, navigator);

    const initialRoute = quests.setTarget('viaduct', state.player, 'fastest');
    landmarkVisuals.updateRouteVisual(initialRoute);
    landmarkVisuals.syncWorldStates(worldData);

    mapRenderer = createMapRenderer(terrain, worldData, minimapCanvas, atlasCanvas, (landmarkId) => {
      const pos = state.mode === 'rover' ? state.rover : state.player;
      landmarkVisuals.updateRouteVisual(quests.setTarget(landmarkId, pos));
      audio.playPing();
    });

    hud = createHudController(worldData, {
      onSelectLandmark(id) {
        const pos = state.mode === 'rover' ? state.rover : state.player;
        landmarkVisuals.updateRouteVisual(quests.setTarget(id, pos));
        audio.playPing();
      },
      onRoutePref(pref) {
        const pos = state.mode === 'rover' ? state.rover : state.player;
        landmarkVisuals.updateRouteVisual(quests.setRoutePreference(pref, pos));
        audio.playPing();
      },
      onInteract() { performContextAction(); },
      onToggleMute() { return audio.toggleMute(); },
      onNewSeed() { rebuildWorld(((seed * 1664525 + 1013904223) >>> 0) % 8999999 + 1000000); },
    });

    cameraYaw = 0.0; cameraPitch = 0.14; cameraZoom = 1.0;
    camPos.set(0.4, state.player.y + 6.8, state.player.z + 13.5);
    camLook.set(0.0, state.player.y + 4.4, state.player.z - 80);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function performContextAction() {
    audio.unlock();
    const res = quests.calibrateNearestLandmark(state, audio);
    if (res) {
      landmarkVisuals.syncWorldStates(worldData);
      landmarkVisuals.updateRouteVisual(quests.getSummary(state).route);
      return res;
    }
    if (state.mode === 'foot') return toggleVehicleMode(state, terrain, audio);
    return null;
  }

  window.addEventListener('keydown', (ev) => {
    audio.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(ev.code)) ev.preventDefault();
    keys.add(ev.code);
    syncInputFromKeys();
    if (ev.repeat) return;

    if (ev.code === 'KeyM' || ev.code === 'Tab') hud.setAtlasOpen(!hud.isAtlasOpen());
    else if (ev.code === 'Escape' && hud.isAtlasOpen()) hud.setAtlasOpen(false);
    else if (ev.code === 'KeyE' || ev.code === 'KeyV') toggleVehicleMode(state, terrain, audio);
    else if (ev.code === 'KeyG') toggleGliderMode(state, terrain, audio);
    else if (ev.code === 'Space' && state.mode === 'foot' && !state.player.grounded) toggleGliderMode(state, terrain, audio);
    else if (ev.code === 'KeyF') performContextAction();
    else if (ev.code === 'KeyQ') {
      const pos = state.mode === 'rover' ? state.rover : state.player;
      landmarkVisuals.updateRouteVisual(quests.cycleTarget(pos));
      audio.playPing();
    } else if (ev.code === 'KeyR') recallRoverNearby(state, terrain, audio);
    else if (ev.code === 'KeyZ') { terrain.setLibration(terrain.getLibration() - 12); audio.playPing(); }
    else if (ev.code === 'KeyC') { terrain.setLibration(terrain.getLibration() + 12); audio.playPing(); }
    else if (ev.code === 'KeyX') audio.toggleMute();
  });

  window.addEventListener('keyup', (ev) => { keys.delete(ev.code); syncInputFromKeys(); });

  canvas.addEventListener('mousedown', (ev) => {
    audio.unlock();
    if (ev.button === 0 || ev.button === 2) { draggingMouse = true; lastMouseX = ev.clientX; lastMouseY = ev.clientY; }
  });
  window.addEventListener('mouseup', () => { draggingMouse = false; });
  window.addEventListener('mousemove', (ev) => {
    if (!draggingMouse) return;
    cameraYaw -= (ev.clientX - lastMouseX) * 0.0052;
    cameraPitch = Math.max(0.06, Math.min(0.68, cameraPitch + (ev.clientY - lastMouseY) * 0.0042));
    lastMouseX = ev.clientX; lastMouseY = ev.clientY;
  });
  canvas.addEventListener('wheel', (ev) => { cameraZoom = Math.max(0.7, Math.min(1.65, cameraZoom + ev.deltaY * 0.0008)); }, { passive: true });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function updateCamera(dt, snap = false) {
    const isRover = state.mode === 'rover', isGlider = state.mode === 'glider';
    const focus = isRover ? state.rover : state.player;

    if ((isRover && Math.abs(state.rover.speed) > 4 || isGlider) && !draggingMouse) {
      const desiredYaw = Math.PI - focus.yaw;
      let diff = (desiredYaw - cameraYaw + Math.PI) % (Math.PI * 2);
      if (diff < 0) diff += Math.PI * 2;
      cameraYaw += (diff - Math.PI) * Math.min(1, 2.8 * dt);
    }

    const baseDist = (isGlider ? 16.5 : isRover ? 17.5 : 13.0) * cameraZoom;
    const speedPull = isRover ? Math.min(5.5, Math.abs(state.rover.speed) * 0.065) : 0;
    const dist = baseDist + speedPull;
    const height = (isGlider ? 6.2 : isRover ? 6.8 : 5.2) + Math.sin(cameraPitch) * dist * 0.62;

    const idealX = focus.x + Math.sin(cameraYaw) * dist;
    const idealZ = focus.z + Math.cos(cameraYaw) * dist;
    const idealY = Math.max(terrain.surfaceHeight(idealX, idealZ) + 2.4, focus.y + height);

    const lookAhead = isGlider ? 46 : isRover ? 34 : 26;
    const lookX = focus.x - Math.sin(cameraYaw) * lookAhead;
    const lookZ = focus.z - Math.cos(cameraYaw) * lookAhead;
    const lookY = focus.y + (isGlider ? -2.0 : isRover ? 3.8 : 3.2);

    if (snap) { camPos.set(idealX, idealY, idealZ); camLook.set(lookX, lookY, lookZ); }
    else {
      const k = Math.min(1, 7.5 * dt);
      camPos.lerp(new THREE.Vector3(idealX, idealY, idealZ), k);
      camLook.lerp(new THREE.Vector3(lookX, lookY, lookZ), k);
    }

    const targetFov = isGlider ? 66 : isRover ? 60 + Math.min(10, Math.abs(state.rover.speed) * 0.12) + (state.rover.boosting ? 5 : 0) : 58;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * dt);
      camera.updateProjectionMatrix();
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function stepSimulation(dt, snapCamera = false) {
    elapsed += dt;
    if (!hud.isAtlasOpen()) stepPhysics(state, input, cameraYaw, terrain, dt, audio);
    if (quests.update(state, dt, audio)) landmarkVisuals.syncWorldStates(worldData);

    routeRefreshAcc += dt;
    if (routeRefreshAcc >= 0.45) {
      routeRefreshAcc = 0;
      const pos = state.mode === 'rover' ? state.rover : state.player;
      landmarkVisuals.updateRouteVisual(quests.refreshRoute(pos));
    }

    const focus = state.mode === 'rover' ? state.rover : state.player;
    envVisuals.update(dt, elapsed, focus);
    ambientVisuals.update(dt, elapsed);
    settlementVisuals.update(dt, elapsed);
    landmarkVisuals.update(dt, elapsed);
    entityVisuals.update(state, dt, elapsed, terrain);
    audio.update(state, dt);
    updateCamera(dt, snapCamera);

    const summary = quests.getSummary(state);
    hud.update(state, summary, quests.getInteractPrompt(state), cameraYaw, mapRenderer, terrain.getLibration());
    mapRenderer.renderMinimap(state, summary);
    if (hud.isAtlasOpen()) mapRenderer.renderAtlas(state, summary);
    renderer.render(scene, camera);
  }

  rebuildWorld(initialSeed);
  stepSimulation(0.016, true);

  let lastTs = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    stepSimulation(dt, false);
  }
  requestAnimationFrame(animate);

  window.__MERIDIAN_ZERO__ = {
    getState() {
      return {
        mode: state.mode, player: { ...state.player }, rover: { ...state.rover },
        thermal: { ...state.thermal }, stats: { ...state.stats },
        summary: quests.getSummary(state), connectivity: worldData.connectivity, atlasOpen: hud.isAtlasOpen(),
      };
    },
    getInternals() {
      return {
        state, terrain, worldData, quests, landmarkVisuals, entityVisuals, hud, mapRenderer, keys,
        setCamera(yaw, pitch, zoom = 1.0, customPos = null, customLook = null) {
          cameraYaw = yaw; cameraPitch = pitch; cameraZoom = zoom;
          if (customPos && customLook) {
            camPos.set(customPos[0], customPos[1], customPos[2]);
            camLook.set(customLook[0], customLook[1], customLook[2]);
            camera.position.copy(camPos); camera.lookAt(camLook);
          } else updateCamera(0.016, true);
        },
        performAction: performContextAction,
        toggleMode: () => toggleVehicleMode(state, terrain, audio),
        toggleGlider: () => toggleGliderMode(state, terrain, audio),
        renderNow: () => renderer.render(scene, camera),
      };
    },
    stepFrames(count = 1, dt = 1 / 60) { for (let i = 0; i < count; i++) stepSimulation(dt, false); },
  };
}

bootGame(readInitialSeed());
