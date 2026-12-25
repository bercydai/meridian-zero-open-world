// Open-world quest tracker: 5 landmark relays, 3-way diverging routes, branching NPC dialogues, shrines & shards.
import { NPC_SPECS, PHYSICS as P, THERMAL_VENTS } from './config.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createQuestManager(worldData, navigator) {
  const calIds = worldData.landmarks.filter((l) => l.calibratable).sort((a, b) => a.order - b.order).map((l) => l.id);
  let activeId = calIds[0], routePref = 'fastest', curRoute = null, routeOptions = null;
  let completed = false, elapsed = 0, compTime = null, toastText = '', toastColor = '#ffbe4d', toastTimer = 0, activeDialog = null;
  const ventsUsed = new Set(), sideQuests = new Set(), chosenOpts = new Set();

  const showToast = (t, c = '#ffbe4d', d = 3.2) => { toastText = t; toastColor = c; toastTimer = d; };
  const getLandmark = (id) => worldData.landmarks.find((l) => l.id === id) || worldData.landmarks[1];
  const getCalibratedCount = () => worldData.landmarks.filter((l) => l.calibratable && l.calibrated).length;
  const nextUncal = () => calIds.map(getLandmark).find((l) => !l.calibrated) || getLandmark('convergence');
  const posOf = (s) => (s.mode === 'rover' ? s.rover : s.player);

  function recompute(pos) { routeOptions = navigator.computeAllRoutes(pos.x, pos.z, getLandmark(activeId)); curRoute = routeOptions[routePref] || routeOptions.fastest; return curRoute; }
  const setTarget = (id, pos, pref = routePref) => { activeId = id; routePref = pref; return recompute(pos); };
  const setRoutePreference = (pref, pos) => { routePref = pref; return recompute(pos); };
  function cycleTarget(pos) {
    const list = worldData.landmarks.filter((l) => l.calibratable || l.isFinalGate);
    const next = list[(list.findIndex((l) => l.id === activeId) + 1) % list.length];
    showToast(`ROUTE LOCKED → ${next.name.toUpperCase()}`, next.color, 2.5); return setTarget(next.id, pos, routePref);
  }

  function openNpcDialog(npc, audio) { activeDialog = { npc, text: npc.greeting, pickedId: null }; audio?.playPing(); return { action: 'npc', npc }; }
  const closeDialog = () => { activeDialog = null; }, isDialogOpen = () => Boolean(activeDialog);

  function selectDialogOption(index, state, terrain, audio) {
    const opt = activeDialog?.npc.options[index]; if (!opt) return null;
    chosenOpts.add(`${activeDialog.npc.id}:${opt.id}`);
    if (opt.sideQuest) sideQuests.add(opt.sideQuest);
    if (opt.action === 'close') { activeDialog = null; audio?.playPing(); return { closed: true, opt }; }

    const handlers = {
      overdrive: () => { state.thermal.overdriveTimer = 8; state.rover.turbo = state.upgrades.turboCapacity; audio?.playOverdrive(); showToast(`QUEST ACCEPTED: ${opt.sideQuest || 'SEAM OVERDRIVE'}`, '#ffe27a', 3.4); },
      turbo: () => { state.upgrades.turboCapacity = state.rover.turbo = 140; audio?.playCalibration(); showToast('ROVER TURBO UPGRADED TO 140%', '#56f2ff', 3.2); },
      heatshield: () => { state.upgrades.heatShield = true; audio?.playCalibration(); showToast(`SIDE QUEST: ${opt.sideQuest}`, '#ffae42', 3.4); },
      cryoshield: () => { state.upgrades.cryoStabilizer = true; audio?.playCalibration(); showToast(`SIDE QUEST: ${opt.sideQuest}`, '#5cf4ff', 3.4); },
      libration: () => { terrain?.setLibration(terrain.getLibration() + (opt.delta || 14)); audio?.playOverdrive(); showToast('PLANETARY LIBRATION SHIFTED!', '#ffe48a', 3); },
    };
    (handlers[opt.action] || (() => { audio?.playPing(); showToast('EXPEDITION LORE & ROUTE UPDATED', '#72f4ff', 2.6); }))();

    let routeChanged = false;
    if (opt.pref) { routePref = opt.pref; routeChanged = true; }
    if (opt.target) { setTarget(opt.target, posOf(state), routePref); routeChanged = true; } else if (routeChanged) recompute(posOf(state));
    activeDialog = { npc: activeDialog.npc, text: opt.reply, pickedId: opt.id };
    return { closed: false, opt, routeChanged };
  }

  function nearestNpc(pos) {
    let best = null, bd = P.npcInteractDist;
    for (const npc of NPC_SPECS) { const d = dist(pos, npc); if (d <= bd) { bd = d; best = npc; } }
    return { npc: best, d: bd };
  }

  function interactNearest(state, audio) {
    const pos = posOf(state), cal = getCalibratedCount();
    const rew = { viaduct: () => { state.upgrades.overdriveBonus = 1.25; }, conservatory: () => { state.upgrades.heatShield = true; }, prism_arch: () => { state.upgrades.cryoStabilizer = true; }, helio_tower: () => { state.upgrades.turboCapacity = state.rover.turbo = 140; }, zenith_dish: () => { state.thermal.overdriveTimer = 7; } };
    for (const lm of worldData.landmarks) {
      if (!lm.calibratable || lm.calibrated || dist(pos, lm) > P.landmarkCalibrateDist) continue;
      lm.calibrated = lm.discovered = true; rew[lm.id]?.(); audio?.playCalibration();
      const count = getCalibratedCount();
      if (count >= 5) { showToast('ALL 5 RELAYS CALIBRATED! PROCEED TO CONVERGENCE GATE', '#ffe680', 4.5); setTarget('convergence', pos, routePref); }
      else { showToast(`${lm.name.toUpperCase()} CALIBRATED (${count}/5) · ${lm.rewardText}`, lm.color, 3.8); setTarget(nextUncal().id, pos, routePref); }
      return { action: 'calibrated', landmark: lm, count };
    }
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && dist(pos, gate) <= P.landmarkCalibrateDist + 14) {
      completed = true; compTime = elapsed; gate.discovered = true; activeDialog = null; audio?.playVictory();
      showToast('MERIDIAN CONVERGENCE COMPLETE · WORLD SURVEY LOGGED!', '#fff0a6', 5);
      return { action: 'completed', landmark: gate, count: 5 };
    }
    const { npc } = nearestNpc(pos);
    return npc ? openNpcDialog(npc, audio) : null;
  }

  function update(state, dt, audio) {
    if (!completed) elapsed += dt;
    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);
    const pos = posOf(state); let changed = false;
    for (const lm of worldData.landmarks) if (!lm.discovered && dist(pos, lm) < 95) { lm.discovered = true; showToast(`DISCOVERED: ${lm.name.toUpperCase()}`, lm.color, 2.8); audio?.playPing(); }
    for (const sh of worldData.shrines) if (!sh.discovered && dist(pos, sh) <= P.shrineDiscoverDist) { sh.discovered = true; state.rover.turbo = state.upgrades.turboCapacity; changed = true; showToast(`SHRINE: ${sh.name.toUpperCase()}`, '#6af4ff', 3); audio?.playShard(); }
    for (const sh of worldData.shards) if (!sh.collected && dist(pos, sh) <= P.shardCollectDist) { sh.collected = true; state.rover.turbo = Math.min(state.upgrades.turboCapacity, state.rover.turbo + 35); changed = true; showToast(`MERIDIAN SHARD (${worldData.shards.filter((s) => s.collected).length}/${worldData.shards.length})`, '#ffd166', 2.2); audio?.playShard(); }
    if (state.mode === 'glider') for (const v of THERMAL_VENTS) if (!ventsUsed.has(v.id) && dist(pos, v) <= v.radius + 4) { ventsUsed.add(v.id); showToast(`THERMAL UPDRAFT: ${v.name.toUpperCase()} (${ventsUsed.size}/${THERMAL_VENTS.length})`, '#78f4ff', 2.8); audio?.playOverdrive(); }
    return changed;
  }

  function getInteractPrompt(state) {
    if (activeDialog) return null;
    const pos = posOf(state), cal = getCalibratedCount();
    for (const lm of worldData.landmarks) if (lm.calibratable && !lm.calibrated && dist(pos, lm) <= P.landmarkCalibrateDist) return { key: 'F', label: `CALIBRATE ${lm.shortName}`, kind: 'calibrate' };
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && dist(pos, gate) <= P.landmarkCalibrateDist + 14) return { key: 'F', label: 'ACTIVATE CONVERGENCE GATE', kind: 'complete' };
    if (state.mode === 'foot') {
      const dRover = dist(state.player, state.rover), { npc, d } = nearestNpc(pos);
      if (npc && d < dRover - 1.5) return { key: 'F', label: `TALK TO ${npc.name.toUpperCase()}`, kind: 'npc' };
      if (dRover <= P.roverInteractDist) return { key: 'E', label: 'BOARD STRIDER SAIL-ROVER', kind: 'board' };
      if (npc) return { key: 'F', label: `TALK TO ${npc.name.toUpperCase()}`, kind: 'npc' };
    }
    return null;
  }

  function getSummary(state) {
    const t = getLandmark(activeId), pos = posOf(state);
    return {
      activeTarget: t, distanceToTarget: Math.round(dist(t, pos)), route: curRoute, routeOptions, routePreference: routePref,
      calibrated: getCalibratedCount(), totalRelays: 5, shrinesFound: worldData.shrines.filter((s) => s.discovered).length, totalShrines: worldData.shrines.length,
      shardsFound: worldData.shards.filter((s) => s.collected).length, totalShards: worldData.shards.length, ventsRidden: ventsUsed.size, totalVents: THERMAL_VENTS.length,
      sideQuestsCount: sideQuests.size, completed, elapsedTime: elapsed, completionTime: compTime, toastText, toastColor, toastTimer,
      npcDialog: activeDialog ? { ...activeDialog, chosen: chosenOpts } : null,
    };
  }

  return {
    getLandmark, getCalibratedCount, setTarget, setRoutePreference, cycleTarget, refreshRoute: recompute,
    calibrateNearestLandmark: interactNearest, openNpcDialog, selectDialogOption, closeDialog, isDialogOpen,
    update, getInteractPrompt, getSummary, showToast,
    setCompletedForTest(v, s) { completed = v; if (s !== undefined) compTime = s; },
    markVentsForTest(n) { THERMAL_VENTS.slice(0, n).forEach((v) => ventsUsed.add(v.id)); },
  };
}
