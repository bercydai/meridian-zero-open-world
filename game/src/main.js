// Meridian Zero V6 entry point: WebGL2 renderer, tri-modal camera, live libration, 1:5000 Atlas Workshop & hooks.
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
  const cv = document.getElementById('viewport'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(min(window.devicePixelRatio || 1, 2)); ren.setSize(innerWidth, innerHeight); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12;
  const cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.4, 2400), aud = createAudioEngine();
  let sc, ter, wd, nav, envV, ambV, crV, setV, lmV, entV, st, qm, mR, hud, cYaw = 0, cPit = 0.14, cZm = 1, drag = false, lx = 0, ly = 0, el = 0, rAcc = 0;
  const cPos = new THREE.Vector3(), cLk = new THREE.Vector3(), keys = new Set(), inp = { forward: false, backward: false, left: false, right: false, boost: false, jump: false };
  const aPos = () => (st.mode === 'rover' ? st.rover : st.player);
  const syncIn = () => { inp.forward = keys.has('KeyW') || keys.has('ArrowUp'); inp.backward = keys.has('KeyS') || keys.has('ArrowDown'); inp.left = keys.has('KeyA') || keys.has('ArrowLeft'); inp.right = keys.has('KeyD') || keys.has('ArrowRight'); inp.boost = keys.has('ShiftLeft') || keys.has('ShiftRight'); inp.jump = keys.has('Space'); };
  const refR = () => { const s = qm.getSummary(st); lmV.updateRouteVisual(s.route, s.routeOptions); };
  const setPref = (p) => { qm.setRoutePreference(p, aPos()); refR(); aud.playPing(); };
  const shiftS = (d) => { qm.shiftLibration(d, st, ter, aud); refR(); };
  const pickOpt = (i) => { const r = qm.selectDialogOption(i, st, ter, aud); if (r?.openAtlas) hud.setAtlasOpen(true); if (r?.routeChanged) refR(); return r; };
  function act() { aud.unlock(); const r = qm.calibrateNearestLandmark(st, aud); if (r) { lmV.syncWorldStates(wd); refR(); return r; } return st.mode === 'foot' ? toggleVehicleMode(st, ter, aud) : null; }

  function rebuild(seed) {
    sc = new THREE.Scene(); ter = createTerrain(seed); wd = generateWorldData(ter, seed); nav = createNavigator(ter);
    envV = buildWorldEnvironment(sc, ter, wd); ambV = buildAmbientLife(sc, ter, seed); crV = buildCreaturesAndBanners(sc, ter); setV = buildSettlement(sc, ter); lmV = buildLandmarksAndRoutes(sc, ter, wd); entV = buildEntities(sc);
    st = createPhysicsState(ter); qm = createQuestManager(wd, nav); qm.setTarget('viaduct', st.player, 'fastest'); refR(); lmV.syncWorldStates(wd);
    const onLm = (id) => { qm.setTarget(id, aPos()); refR(); aud.playPing(); };
    mR = createMapRenderer(ter, wd, document.getElementById('minimap-canvas'), document.getElementById('atlas-canvas'), onLm);
    hud = createHudController(wd, { onSelectLandmark: onLm, onRoutePref: setPref, onInteract: act, onBuyUpgrade: (id) => qm.buyUpgrade(id, st, ter, aud), onSelectDialogOption: pickOpt, onCloseDialog: () => qm.closeDialog(), onToggleMute: () => aud.toggleMute(), onNewSeed: () => rebuild(((seed * 1664525 + 1013904223) >>> 0) % 8999999 + 1000000) });
    cYaw = 0; cPit = 0.14; cZm = 1; cPos.set(0.2, st.player.y + 6.4, st.player.z + 13.5); cLk.set(0, st.player.y + 4.4, st.player.z - 80); cam.position.copy(cPos); cam.lookAt(cLk);
  }

  const kAct = { Digit1: () => setPref('fastest'), Digit2: () => setPref('sun'), Digit3: () => setPref('night'), KeyM: () => hud.setAtlasOpen(!hud.isAtlasOpen()), Tab: () => hud.setAtlasOpen(!hud.isAtlasOpen()), Escape: () => { if (hud.isAtlasOpen()) hud.setAtlasOpen(false); }, KeyE: () => toggleVehicleMode(st, ter, aud), KeyV: () => toggleVehicleMode(st, ter, aud), KeyG: () => toggleGliderMode(st, ter, aud), KeyF: act, KeyQ: () => { qm.cycleTarget(aPos()); refR(); aud.playPing(); }, KeyR: () => recallRoverNearby(st, ter, aud), KeyZ: () => shiftS(-18), KeyC: () => shiftS(18), KeyX: () => aud.toggleMute() };
  addEventListener('keydown', (e) => { aud.unlock(); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); keys.add(e.code); syncIn(); if (e.repeat) return; if (qm.isDialogOpen()) { const i = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (i !== undefined) pickOpt(i); else if (e.code === 'Escape' || e.code === 'KeyF') qm.closeDialog(); return; } if (e.code === 'Space' && st.mode === 'foot' && !st.player.grounded) toggleGliderMode(st, ter, aud); else kAct[e.code]?.(); });
  addEventListener('keyup', (e) => { keys.delete(e.code); syncIn(); });
  cv.addEventListener('mousedown', (e) => { aud.unlock(); if (e.button === 0 || e.button === 2) { drag = true; lx = e.clientX; ly = e.clientY; } });
  addEventListener('mouseup', () => { drag = false; });
  addEventListener('mousemove', (e) => { if (!drag) return; cYaw -= (e.clientX - lx) * 0.0052; cPit = max(0.06, min(0.68, cPit + (e.clientY - ly) * 0.0042)); lx = e.clientX; ly = e.clientY; });
  cv.addEventListener('wheel', (e) => { cZm = max(0.7, min(1.65, cZm + e.deltaY * 0.0008)); }, { passive: true }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });

  function upCam(dt, snap = false) {
    const isR = st.mode === 'rover', isG = st.mode === 'glider', f = aPos();
    if (((isR && abs(st.rover.speed) > 4) || isG) && !drag) { let d = (PI - f.yaw - cYaw + PI) % (PI * 2); if (d < 0) d += PI * 2; cYaw += (d - PI) * min(1, 2.8 * dt); }
    const dist = (isG ? 16.5 : isR ? 17.5 : 13) * cZm + (isR ? min(5.5, abs(st.rover.speed) * 0.065) : 0), h = (isG ? 6.2 : isR ? 6.8 : 5.2) + sin(cPit) * dist * 0.62;
    const ix = f.x + sin(cYaw) * dist, iz = f.z + cos(cYaw) * dist, iy = max(ter.surfaceHeight(ix, iz) + 2.4, f.y + h), la = isG ? 46 : isR ? 34 : 26;
    const lx2 = f.x - sin(cYaw) * la, lz2 = f.z - cos(cYaw) * la, ly2 = f.y + (isG ? -2 : isR ? 3.8 : 3.2);
    if (snap) { cPos.set(ix, iy, iz); cLk.set(lx2, ly2, lz2); } else { const k = min(1, 7.5 * dt); cPos.lerp(new THREE.Vector3(ix, iy, iz), k); cLk.lerp(new THREE.Vector3(lx2, ly2, lz2), k); }
    const fov = isG ? 66 : isR ? 60 + min(10, abs(st.rover.speed) * 0.12) + (st.rover.boosting ? 5 : 0) : 58;
    if (abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * min(1, 6 * dt); cam.updateProjectionMatrix(); }
    cam.position.copy(cPos); cam.lookAt(cLk);
  }
  function stepSim(dt, snap = false) {
    el += dt; if (!hud.isAtlasOpen() && !qm.isDialogOpen()) stepPhysics(st, inp, cYaw, ter, dt, aud);
    if (qm.update(st, dt, aud)) lmV.syncWorldStates(wd);
    if ((rAcc += dt) >= 0.45) { rAcc = 0; qm.refreshRoute(aPos()); refR(); }
    const f = aPos(); envV.update(dt, el, f); ambV.update(dt, el); crV.update(dt, el); setV.update(dt, el, f); lmV.update(dt, el); entV.update(st, dt, el, ter); aud.update(st, dt); upCam(dt, snap);
    const sum = qm.getSummary(st); hud.update(st, sum, qm.getInteractPrompt(st), cYaw, mR, ter.getLibration(), ter.straitState());
    mR.renderMinimap(st, sum); if (hud.isAtlasOpen()) mR.renderAtlas(st, sum); ren.render(sc, cam);
  }
  rebuild(initialSeed); stepSim(0.016, true);
  let last = performance.now(); (function loop(now) { requestAnimationFrame(loop); stepSim(min(0.05, max(0.001, (now - last) / 1000)), false); last = now; }(last));

  window.__MERIDIAN_ZERO__ = {
    getState: () => ({ mode: st.mode, player: { ...st.player }, rover: { ...st.rover }, thermal: { ...st.thermal }, weather: { ...st.weather }, upgrades: { ...st.upgrades }, boughtCount: st.boughtUpgrades.size, libration: ter.getLibration(), straitState: ter.straitState(), stats: { ...st.stats }, summary: qm.getSummary(st), connectivity: wd.connectivity, atlasOpen: hud.isAtlasOpen(), dialogOpen: qm.isDialogOpen() }),
    getInternals: () => ({ state: st, terrain: ter, worldData: wd, quests: qm, landmarkVisuals: lmV, entityVisuals: entV, hud, mapRenderer: mR, keys, refreshRouteVisuals: refR, shiftSeam: shiftS, setCamera(y, p, z = 1, cp = null, cl = null) { cYaw = y; cPit = p; cZm = z; if (cp && cl) { cPos.set(...cp); cLk.set(...cl); cam.position.copy(cPos); cam.lookAt(cLk); } else upCam(0.016, true); }, performAction: act, chooseNpcOption: pickOpt, buyUpgrade: (id) => qm.buyUpgrade(id, st, ter, aud), toggleMode: () => toggleVehicleMode(st, ter, aud), toggleGlider: () => toggleGliderMode(st, ter, aud), renderNow: () => ren.render(sc, cam) }),
    stepFrames(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) stepSim(dt, false); },
  };
}
const seedArg = Number(new URLSearchParams(location.search).get('seed'));
bootGame(Number.isInteger(seedArg) && seedArg > 0 ? seedArg : DEFAULT_SEED);
