// Meridian Zero entry point: WebGL2 renderer, horizon-framing third-person camera,
// keyboard/mouse input, main simulation loop, and deterministic test hooks.

import * as THREE from 'three';
import { DEFAULT_SEED } from './config.js';
import { createTerrain } from './terrain.js';
import { generateWorldData } from './world-data.js';
import { createNavigator } from './navigation.js';
import { buildWorldEnvironment } from './scene-world.js';
import { buildLandmarksAndRoutes } from './scene-landmarks.js';
import { buildEntities } from './entities.js';
import { createPhysicsState, recallRoverNearby, stepPhysics, toggleVehicleMode } from './physics.js';
import { createQuestManager } from './quests.js';
import { createMapRenderer } from './minimap.js';
import { createAudioEngine } from './audio.js';
import { createHudController } from './hud.js';

function readInitialSeed() {
  const params = new URLSearchParams(window.location.search);
  const s = Number(params.get('seed'));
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
  renderer.toneMappingExposure = 1.12;

  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 2400);
  const audio = createAudioEngine();

  let scene = null;
  let terrain = null;
  let worldData = null;
  let navigator = null;
  let envVisuals = null;
  let landmarkVisuals = null;
  let entityVisuals = null;
  let state = null;
  let quests = null;
  let mapRenderer = null;
  let hud = null;

  // Camera state: smoothly follows explorer or hover-rover while framing distant horizon landmarks.
  let cameraYaw = 0; // 0 looks north (-Z) straight across Basalt Viaduct toward Convergence Gate
  let cameraPitch = 0.21;
  let cameraZoom = 1.0;
  let draggingMouse = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let elapsed = 0;
  let routeRefreshAcc = 0;
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  const keys = new Set();
  const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
    jump: false,
  };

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
    landmarkVisuals = buildLandmarksAndRoutes(scene, terrain, worldData);
    entityVisuals = buildEntities(scene);
    state = createPhysicsState(terrain);
    quests = createQuestManager(worldData, navigator);

    const activePos = state.player;
    const initialRoute = quests.setTarget('viaduct', activePos, 'fastest');
    landmarkVisuals.updateRouteVisual(initialRoute);
    landmarkVisuals.syncWorldStates(worldData);

    mapRenderer = createMapRenderer(terrain, worldData, minimapCanvas, atlasCanvas, (landmarkId) => {
      const pos = state.mode === 'rover' ? state.rover : state.player;
      const route = quests.setTarget(landmarkId, pos);
      landmarkVisuals.updateRouteVisual(route);
      audio.playPing();
    });

    hud = createHudController(worldData, {
      onSelectLandmark(id) {
        const pos = state.mode === 'rover' ? state.rover : state.player;
        const route = quests.setTarget(id, pos);
        landmarkVisuals.updateRouteVisual(route);
        audio.playPing();
      },
      onRoutePref(pref) {
        const pos = state.mode === 'rover' ? state.rover : state.player;
        const route = quests.setRoutePreference(pref, pos);
        landmarkVisuals.updateRouteVisual(route);
        audio.playPing();
      },
      onInteract() {
        performContextAction();
      },
      onToggleMute() {
        return audio.toggleMute();
      },
      onNewSeed() {
        const nextSeed = ((seed * 1664525 + 1013904223) >>> 0) % 8999999 + 1000000;
        rebuildWorld(nextSeed);
      },
    });

    // Iconic opening panorama camera behind the explorer & parked Hover-Rover, framing the entire split-sky horizon.
    cameraYaw = 0.03;
    cameraPitch = 0.16;
    cameraZoom = 1.0;
    camPos.set(state.player.x + 1.2, state.player.y + 6.4, state.player.z + 13.8);
    camLook.set(state.player.x + 1.5, state.player.y + 5.8, state.player.z - 64);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function performContextAction() {
    audio.unlock();
    const res = quests.calibrateNearestLandmark(state, audio);
    if (res) {
      landmarkVisuals.syncWorldStates(worldData);
      const summary = quests.getSummary(state);
      landmarkVisuals.updateRouteVisual(summary.route);
      return res;
    }
    if (state.mode === 'foot') {
      const sw = toggleVehicleMode(state, terrain, audio);
      if (sw.ok) {
        hud.setHeroCompact(true);
        return sw;
      }
    }
    return null;
  }

  // Keyboard & mouse listeners
  window.addEventListener('keydown', (ev) => {
    audio.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(ev.code)) {
      ev.preventDefault();
    }
    keys.add(ev.code);
    syncInputFromKeys();

    if (ev.repeat) return;
    if (ev.code === 'KeyW' || ev.code === 'KeyA' || ev.code === 'KeyS' || ev.code === 'KeyD') {
      hud.setHeroCompact(true);
    }
    if (ev.code === 'KeyM' || ev.code === 'Tab') {
      hud.setAtlasOpen(!hud.isAtlasOpen());
    } else if (ev.code === 'Escape' && hud.isAtlasOpen()) {
      hud.setAtlasOpen(false);
    } else if (ev.code === 'KeyE' || ev.code === 'KeyV') {
      const sw = toggleVehicleMode(state, terrain, audio);
      if (sw.ok) hud.setHeroCompact(true);
    } else if (ev.code === 'KeyF') {
      performContextAction();
    } else if (ev.code === 'KeyQ') {
      const pos = state.mode === 'rover' ? state.rover : state.player;
      const r = quests.cycleTarget(pos);
      landmarkVisuals.updateRouteVisual(r);
      audio.playPing();
    } else if (ev.code === 'KeyR') {
      recallRoverNearby(state, terrain, audio);
    } else if (ev.code === 'KeyX') {
      audio.toggleMute();
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
    syncInputFromKeys();
  });

  canvas.addEventListener('mousedown', (ev) => {
    audio.unlock();
    if (ev.button === 0 || ev.button === 2) {
      draggingMouse = true;
      lastMouseX = ev.clientX;
      lastMouseY = ev.clientY;
    }
  });
  window.addEventListener('mouseup', () => {
    draggingMouse = false;
  });
  window.addEventListener('mousemove', (ev) => {
    if (!draggingMouse) return;
    const dx = ev.clientX - lastMouseX;
    const dy = ev.clientY - lastMouseY;
    lastMouseX = ev.clientX;
    lastMouseY = ev.clientY;
    cameraYaw -= dx * 0.0052;
    cameraPitch = Math.max(0.06, Math.min(0.68, cameraPitch + dy * 0.0042));
  });
  canvas.addEventListener('wheel', (ev) => {
    cameraZoom = Math.max(0.7, Math.min(1.65, cameraZoom + ev.deltaY * 0.0008));
  }, { passive: true });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function updateCamera(dt, snap = false) {
    const isRover = state.mode === 'rover';
    const focus = isRover ? state.rover : state.player;

    // Gentle auto-follow behind rover heading while driving unless user drags camera.
    if (isRover && !draggingMouse && Math.abs(state.rover.speed) > 4) {
      const desiredYaw = Math.PI - state.rover.yaw;
      let diff = (desiredYaw - cameraYaw + Math.PI) % (Math.PI * 2);
      if (diff < 0) diff += Math.PI * 2;
      diff -= Math.PI;
      cameraYaw += diff * Math.min(1, 2.8 * dt);
    }

    const baseDist = (isRover ? 17.5 : 13.0) * cameraZoom;
    const speedPull = isRover ? Math.min(5.5, Math.abs(state.rover.speed) * 0.065) : 0;
    const dist = baseDist + speedPull;
    const height = (isRover ? 6.8 : 5.4) + Math.sin(cameraPitch) * dist * 0.65;

    const idealX = focus.x + Math.sin(cameraYaw) * dist;
    const idealZ = focus.z + Math.cos(cameraYaw) * dist;
    const groundBelowCam = terrain.surfaceHeight(idealX, idealZ) + 2.4;
    const idealY = Math.max(groundBelowCam, focus.y + height);

    const lookAhead = isRover ? 34 : 26;
    const lookX = focus.x - Math.sin(cameraYaw) * lookAhead;
    const lookZ = focus.z - Math.cos(cameraYaw) * lookAhead;
    const lookY = focus.y + (isRover ? 3.8 : 3.2);

    if (snap) {
      camPos.set(idealX, idealY, idealZ);
      camLook.set(lookX, lookY, lookZ);
    } else {
      const k = Math.min(1, 7.5 * dt);
      camPos.lerp(new THREE.Vector3(idealX, idealY, idealZ), k);
      camLook.lerp(new THREE.Vector3(lookX, lookY, lookZ), k);
    }

    const targetFov = isRover ? 60 + Math.min(10, Math.abs(state.rover.speed) * 0.12) + (state.rover.boosting ? 5 : 0) : 58;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * dt);
      camera.updateProjectionMatrix();
    }

    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  function stepSimulation(dt, snapCamera = false) {
    elapsed += dt;
    if (!hud.isAtlasOpen()) {
      stepPhysics(state, input, cameraYaw, terrain, dt, audio);
    }
    const changed = quests.update(state, dt, audio);
    if (changed) landmarkVisuals.syncWorldStates(worldData);

    // Periodically refresh dynamic route ribbon from player's live position.
    routeRefreshAcc += dt;
    if (routeRefreshAcc >= 0.45) {
      routeRefreshAcc = 0;
      const pos = state.mode === 'rover' ? state.rover : state.player;
      const updated = quests.refreshRoute(pos);
      landmarkVisuals.updateRouteVisual(updated);
    }

    const focus = state.mode === 'rover' ? state.rover : state.player;
    envVisuals.update(dt, elapsed, focus);
    landmarkVisuals.update(dt, elapsed);
    entityVisuals.update(state, dt, elapsed, terrain);
    audio.update(state, dt);
    updateCamera(dt, snapCamera);

    const summary = quests.getSummary(state);
    const prompt = quests.getInteractPrompt(state);
    hud.update(state, summary, prompt, cameraYaw);
    mapRenderer.renderMinimap(state, summary);
    if (hud.isAtlasOpen()) {
      mapRenderer.renderAtlas(state, summary);
    }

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

  // Clean debug/playtest API for automated headless Chrome verification.
  window.__MERIDIAN_ZERO__ = {
    getState() {
      return {
        mode: state.mode,
        player: { ...state.player },
        rover: { ...state.rover },
        thermal: { ...state.thermal },
        stats: { ...state.stats },
        summary: quests.getSummary(state),
        connectivity: worldData.connectivity,
        atlasOpen: hud.isAtlasOpen(),
      };
    },
    getInternals() {
      return {
        state,
        terrain,
        worldData,
        quests,
        landmarkVisuals,
        entityVisuals,
        hud,
        keys,
        setCamera(yaw, pitch, zoom = 1.0, customPos = null, customLook = null) {
          cameraYaw = yaw;
          cameraPitch = pitch;
          cameraZoom = zoom;
          if (customPos && customLook) {
            camPos.set(customPos[0], customPos[1], customPos[2]);
            camLook.set(customLook[0], customLook[1], customLook[2]);
            camera.position.copy(camPos);
            camera.lookAt(camLook);
          } else {
            updateCamera(0.016, true);
          }
        },
        syncInput: syncInputFromKeys,
        performAction: performContextAction,
        toggleMode: () => toggleVehicleMode(state, terrain, audio),
        renderNow: () => renderer.render(scene, camera),
      };
    },
    stepFrames(count = 1, dt = 1 / 60) {
      for (let i = 0; i < count; i++) stepSimulation(dt, false);
    },
  };
}

bootGame(readInitialSeed());
