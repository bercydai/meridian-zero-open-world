// Open-world quest tracker, landmark calibration progression, shrine/shard discoveries, and completion summary.

import { PHYSICS } from './config.js';

export function createQuestManager(worldData, navigator) {
  const calibratableIds = worldData.landmarks
    .filter((l) => l.calibratable)
    .sort((a, b) => a.order - b.order)
    .map((l) => l.id);

  let activeTargetId = calibratableIds[0]; // Basalt Viaduct Bridge first along the iconic opening sightline
  let routePreference = 'fastest';
  let currentRoute = null;
  let completed = false;
  let elapsedTime = 0;
  let completionTime = null;
  let toastText = '';
  let toastColor = '#ffbe4d';
  let toastTimer = 0;

  function showToast(text, color = '#ffbe4d', duration = 3.4) {
    toastText = text;
    toastColor = color;
    toastTimer = duration;
  }

  function getLandmark(id) {
    return worldData.landmarks.find((l) => l.id === id) || worldData.landmarks[1];
  }

  function getCalibratedCount() {
    return worldData.landmarks.filter((l) => l.calibratable && l.calibrated).length;
  }

  function getNextUncalibratedLandmark() {
    for (const id of calibratableIds) {
      const lm = getLandmark(id);
      if (!lm.calibrated) return lm;
    }
    return getLandmark('convergence');
  }

  function setTarget(landmarkId, playerPos, pref = routePreference) {
    activeTargetId = landmarkId;
    routePreference = pref;
    const target = getLandmark(activeTargetId);
    currentRoute = navigator.computeRoute(playerPos.x, playerPos.z, target, routePreference);
    return currentRoute;
  }

  function setRoutePreference(pref, playerPos) {
    routePreference = pref;
    return setTarget(activeTargetId, playerPos, routePreference);
  }

  function cycleTarget(playerPos) {
    const candidates = worldData.landmarks.filter((l) => l.calibratable || l.isFinalGate);
    const idx = candidates.findIndex((l) => l.id === activeTargetId);
    const next = candidates[(idx + 1) % candidates.length];
    const r = setTarget(next.id, playerPos, routePreference);
    showToast(`ROUTE LOCKED → ${next.name.toUpperCase()}`, next.color, 2.5);
    return r;
  }

  function refreshRoute(playerPos) {
    const target = getLandmark(activeTargetId);
    currentRoute = navigator.computeRoute(playerPos.x, playerPos.z, target, routePreference);
    return currentRoute;
  }

  function calibrateNearestLandmark(state, audio) {
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const calCount = getCalibratedCount();

    // Check calibratable relays first.
    for (const lm of worldData.landmarks) {
      if (!lm.calibratable || lm.calibrated) continue;
      const d = Math.hypot(pos.x - lm.x, pos.z - lm.z);
      if (d <= PHYSICS.landmarkCalibrateDist) {
        lm.calibrated = true;
        lm.discovered = true;
        applyLandmarkUpgrade(lm.id, state);
        if (audio) audio.playCalibration();

        const nextCount = getCalibratedCount();
        if (nextCount >= 5) {
          showToast(`ALL 5 RELAYS CALIBRATED! PROCEED TO CONVERGENCE GATE`, '#ffe680', 4.5);
          setTarget('convergence', pos, routePreference);
        } else {
          const nextLm = getNextUncalibratedLandmark();
          showToast(`${lm.name.toUpperCase()} CALIBRATED (${nextCount}/5) · ${lm.rewardText}`, lm.color, 4.0);
          setTarget(nextLm.id, pos, routePreference);
        }
        return { action: 'calibrated', landmark: lm, count: nextCount };
      }
    }

    // Check final Convergence Gate completion once all 5 relays are active!
    const gate = getLandmark('convergence');
    if (calCount >= 5 && !completed) {
      const dGate = Math.hypot(pos.x - gate.x, pos.z - gate.z);
      if (dGate <= PHYSICS.landmarkCalibrateDist + 14) {
        completed = true;
        completionTime = elapsedTime;
        gate.discovered = true;
        if (audio) audio.playVictory();
        showToast('MERIDIAN CONVERGENCE COMPLETE · WORLD SURVEY LOGGED!', '#fff0a6', 5.0);
        return { action: 'completed', landmark: gate, count: 5 };
      }
    }

    return null;
  }

  function applyLandmarkUpgrade(id, state) {
    if (id === 'viaduct') state.upgrades.overdriveBonus = 1.25;
    if (id === 'conservatory') state.upgrades.heatShield = true;
    if (id === 'prism_arch') state.upgrades.cryoStabilizer = true;
    if (id === 'helio_tower') {
      state.upgrades.turboCapacity = 140;
      state.rover.turbo = 140;
    }
    if (id === 'zenith_dish') {
      state.thermal.overdriveTimer = 7.0;
    }
  }

  function update(state, dt, audio) {
    if (!completed) elapsedTime += dt;
    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

    const pos = state.mode === 'rover' ? state.rover : state.player;
    let worldChanged = false;

    // Discover landmarks as player approaches within 95m.
    for (const lm of worldData.landmarks) {
      if (!lm.discovered && Math.hypot(pos.x - lm.x, pos.z - lm.z) < 95) {
        lm.discovered = true;
        showToast(`DISCOVERED LANDMARK: ${lm.name.toUpperCase()}`, lm.color, 3.0);
        if (audio) audio.playPing();
      }
    }

    // Discover hidden survey shrines.
    for (const sh of worldData.shrines) {
      if (!sh.discovered && Math.hypot(pos.x - sh.x, pos.z - sh.z) <= PHYSICS.shrineDiscoverDist) {
        sh.discovered = true;
        state.rover.turbo = state.upgrades.turboCapacity;
        worldChanged = true;
        showToast(`SHRINE DISCOVERED: ${sh.name.toUpperCase()} · TURBO REFILLED`, '#6af4ff', 3.2);
        if (audio) audio.playShard();
      }
    }

    // Collect floating Meridian Shards.
    for (const shard of worldData.shards) {
      if (!shard.collected && Math.hypot(pos.x - shard.x, pos.z - shard.z) <= PHYSICS.shardCollectDist) {
        shard.collected = true;
        state.rover.turbo = Math.min(state.upgrades.turboCapacity, state.rover.turbo + 35);
        worldChanged = true;
        const total = worldData.shards.filter((s) => s.collected).length;
        showToast(`MERIDIAN SHARD COLLECTED (${total}/${worldData.shards.length})`, '#ffd166', 2.2);
        if (audio) audio.playShard();
      }
    }

    return worldChanged;
  }

  function getInteractPrompt(state) {
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const calCount = getCalibratedCount();

    for (const lm of worldData.landmarks) {
      if (lm.calibratable && !lm.calibrated && Math.hypot(pos.x - lm.x, pos.z - lm.z) <= PHYSICS.landmarkCalibrateDist) {
        return { key: 'F', label: `CALIBRATE ${lm.shortName}`, kind: 'calibrate', landmark: lm };
      }
    }
    const gate = getLandmark('convergence');
    if (calCount >= 5 && !completed && Math.hypot(pos.x - gate.x, pos.z - gate.z) <= PHYSICS.landmarkCalibrateDist + 14) {
      return { key: 'F', label: 'ACTIVATE CONVERGENCE GATE', kind: 'complete', landmark: gate };
    }
    if (state.mode === 'foot') {
      const dRover = Math.hypot(state.player.x - state.rover.x, state.player.z - state.rover.z);
      if (dRover <= PHYSICS.roverInteractDist) {
        return { key: 'E', label: 'BOARD STRIDER HOVER-ROVER', kind: 'board' };
      }
    }
    return null;
  }

  function getSummary(state) {
    const target = getLandmark(activeTargetId);
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const dist = Math.round(Math.hypot(target.x - pos.x, target.z - pos.z));
    const calibrated = getCalibratedCount();
    const shrinesFound = worldData.shrines.filter((s) => s.discovered).length;
    const shardsFound = worldData.shards.filter((s) => s.collected).length;

    return {
      activeTarget: target,
      distanceToTarget: dist,
      route: currentRoute,
      routePreference,
      calibrated,
      totalRelays: 5,
      shrinesFound,
      totalShrines: worldData.shrines.length,
      shardsFound,
      totalShards: worldData.shards.length,
      completed,
      elapsedTime,
      completionTime,
      toastText,
      toastColor,
      toastTimer,
    };
  }

  return {
    getLandmark,
    getCalibratedCount,
    setTarget,
    setRoutePreference,
    cycleTarget,
    refreshRoute,
    calibrateNearestLandmark,
    update,
    getInteractPrompt,
    getSummary,
    setCompletedForTest(val, timeSec) {
      completed = val;
      if (timeSec !== undefined) completionTime = timeSec;
    },
  };
}
