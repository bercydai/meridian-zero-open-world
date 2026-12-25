// Open-world quest tracker: 5 landmark relays, thermal vent riding, NPC dialogue, shrines, shards & upgrades.
import { NPC_SPECS, PHYSICS, THERMAL_VENTS } from './config.js';

export function createQuestManager(worldData, navigator) {
  const calIds = worldData.landmarks.filter((l) => l.calibratable).sort((a, b) => a.order - b.order).map((l) => l.id);
  let activeId = calIds[0], routePref = 'fastest', curRoute = null, completed = false, elapsed = 0, compTime = null;
  let toastText = '', toastColor = '#ffbe4d', toastTimer = 0, npcDialog = null;
  const ventsUsed = new Set();

  const showToast = (t, c = '#ffbe4d', d = 3.4) => { toastText = t; toastColor = c; toastTimer = d; };
  const getLandmark = (id) => worldData.landmarks.find((l) => l.id === id) || worldData.landmarks[1];
  const getCalibratedCount = () => worldData.landmarks.filter((l) => l.calibratable && l.calibrated).length;
  const nextUncal = () => calIds.map(getLandmark).find((l) => !l.calibrated) || getLandmark('convergence');

  function setTarget(id, pos, pref = routePref) {
    activeId = id; routePref = pref;
    curRoute = navigator.computeRoute(pos.x, pos.z, getLandmark(activeId), routePref);
    return curRoute;
  }
  const setRoutePreference = (pref, pos) => setTarget(activeId, pos, pref);
  const refreshRoute = (pos) => { curRoute = navigator.computeRoute(pos.x, pos.z, getLandmark(activeId), routePref); return curRoute; };

  function cycleTarget(pos) {
    const list = worldData.landmarks.filter((l) => l.calibratable || l.isFinalGate);
    const next = list[(list.findIndex((l) => l.id === activeId) + 1) % list.length];
    showToast(`ROUTE LOCKED → ${next.name.toUpperCase()}`, next.color, 2.5);
    return setTarget(next.id, pos, routePref);
  }

  function applyUpgrade(id, state) {
    if (id === 'viaduct') state.upgrades.overdriveBonus = 1.25;
    if (id === 'conservatory') state.upgrades.heatShield = true;
    if (id === 'prism_arch') state.upgrades.cryoStabilizer = true;
    if (id === 'helio_tower') { state.upgrades.turboCapacity = 140; state.rover.turbo = 140; }
    if (id === 'zenith_dish') state.thermal.overdriveTimer = 7;
  }

  function interactNearest(state, audio) {
    const pos = state.mode === 'rover' ? state.rover : state.player, cal = getCalibratedCount();
    for (const lm of worldData.landmarks) {
      if (!lm.calibratable || lm.calibrated || Math.hypot(pos.x - lm.x, pos.z - lm.z) > PHYSICS.landmarkCalibrateDist) continue;
      lm.calibrated = lm.discovered = true; applyUpgrade(lm.id, state);
      if (audio) audio.playCalibration();
      const n = getCalibratedCount();
      if (n >= 5) { showToast('ALL 5 RELAYS CALIBRATED! PROCEED TO CONVERGENCE GATE', '#ffe680', 4.5); setTarget('convergence', pos, routePref); }
      else { showToast(`${lm.name.toUpperCase()} CALIBRATED (${n}/5) · ${lm.rewardText}`, lm.color, 4); setTarget(nextUncal().id, pos, routePref); }
      return { action: 'calibrated', landmark: lm, count: n };
    }
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && Math.hypot(pos.x - gate.x, pos.z - gate.z) <= PHYSICS.landmarkCalibrateDist + 14) {
      completed = true; compTime = elapsed; gate.discovered = true;
      if (audio) audio.playVictory();
      showToast('MERIDIAN CONVERGENCE COMPLETE · WORLD SURVEY LOGGED!', '#fff0a6', 5);
      return { action: 'completed', landmark: gate, count: 5 };
    }
    for (const npc of NPC_SPECS) {
      if (Math.hypot(pos.x - npc.x, pos.z - npc.z) <= PHYSICS.npcInteractDist) {
        npcDialog = { name: npc.name, role: npc.role, line: npc.line, timer: 5.5 };
        if (audio) audio.playPing();
        return { action: 'npc', npc };
      }
    }
    return null;
  }

  function update(state, dt, audio) {
    if (!completed) elapsed += dt;
    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);
    if (npcDialog && (npcDialog.timer -= dt) <= 0) npcDialog = null;
    const pos = state.mode === 'rover' ? state.rover : state.player;
    let changed = false;

    for (const lm of worldData.landmarks) if (!lm.discovered && Math.hypot(pos.x - lm.x, pos.z - lm.z) < 95) {
      lm.discovered = true; showToast(`DISCOVERED LANDMARK: ${lm.name.toUpperCase()}`, lm.color, 3); if (audio) audio.playPing();
    }
    for (const sh of worldData.shrines) if (!sh.discovered && Math.hypot(pos.x - sh.x, pos.z - sh.z) <= PHYSICS.shrineDiscoverDist) {
      sh.discovered = true; state.rover.turbo = state.upgrades.turboCapacity; changed = true;
      showToast(`SHRINE DISCOVERED: ${sh.name.toUpperCase()}`, '#6af4ff', 3.2); if (audio) audio.playShard();
    }
    for (const sh of worldData.shards) if (!sh.collected && Math.hypot(pos.x - sh.x, pos.z - sh.z) <= PHYSICS.shardCollectDist) {
      sh.collected = true; state.rover.turbo = Math.min(state.upgrades.turboCapacity, state.rover.turbo + 35); changed = true;
      showToast(`MERIDIAN SHARD COLLECTED (${worldData.shards.filter((s) => s.collected).length}/${worldData.shards.length})`, '#ffd166', 2.2);
      if (audio) audio.playShard();
    }
    if (state.mode === 'glider') for (const v of THERMAL_VENTS) if (!ventsUsed.has(v.id) && Math.hypot(pos.x - v.x, pos.z - v.z) <= v.radius + 4) {
      ventsUsed.add(v.id); showToast(`THERMAL UPDRAFT RIDDEN: ${v.name.toUpperCase()} (${ventsUsed.size}/${THERMAL_VENTS.length})`, '#78f4ff', 2.8); if (audio) audio.playOverdrive();
    }
    return changed;
  }

  function getInteractPrompt(state) {
    const pos = state.mode === 'rover' ? state.rover : state.player, cal = getCalibratedCount();
    for (const lm of worldData.landmarks) if (lm.calibratable && !lm.calibrated && Math.hypot(pos.x - lm.x, pos.z - lm.z) <= PHYSICS.landmarkCalibrateDist) return { key: 'F', label: `CALIBRATE ${lm.shortName}`, kind: 'calibrate' };
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && Math.hypot(pos.x - gate.x, pos.z - gate.z) <= PHYSICS.landmarkCalibrateDist + 14) return { key: 'F', label: 'ACTIVATE CONVERGENCE GATE', kind: 'complete' };
    if (state.mode === 'foot') {
      if (Math.hypot(state.player.x - state.rover.x, state.player.z - state.rover.z) <= PHYSICS.roverInteractDist) return { key: 'E', label: 'BOARD STRIDER SAIL-ROVER', kind: 'board' };
      for (const npc of NPC_SPECS) if (Math.hypot(pos.x - npc.x, pos.z - npc.z) <= PHYSICS.npcInteractDist) return { key: 'F', label: `TALK TO ${npc.name.toUpperCase()}`, kind: 'npc' };
    }
    return null;
  }

  function getSummary(state) {
    const t = getLandmark(activeId), pos = state.mode === 'rover' ? state.rover : state.player;
    return {
      activeTarget: t, distanceToTarget: Math.round(Math.hypot(t.x - pos.x, t.z - pos.z)), route: curRoute, routePreference: routePref,
      calibrated: getCalibratedCount(), totalRelays: 5,
      shrinesFound: worldData.shrines.filter((s) => s.discovered).length, totalShrines: worldData.shrines.length,
      shardsFound: worldData.shards.filter((s) => s.collected).length, totalShards: worldData.shards.length,
      ventsRidden: ventsUsed.size, totalVents: THERMAL_VENTS.length,
      completed, elapsedTime: elapsed, completionTime: compTime, toastText, toastColor, toastTimer, npcDialog,
    };
  }

  return {
    getLandmark, getCalibratedCount, setTarget, setRoutePreference, cycleTarget, refreshRoute,
    calibrateNearestLandmark: interactNearest, update, getInteractPrompt, getSummary, showToast,
    setCompletedForTest(v, s) { completed = v; if (s !== undefined) compTime = s; },
    markVentsForTest(n) { THERMAL_VENTS.slice(0, n).forEach((v) => ventsUsed.add(v.id)); },
  };
}
