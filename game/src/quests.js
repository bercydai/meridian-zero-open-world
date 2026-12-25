// Open-world quest tracker: 5 landmark relays, interactive branching NPC quest dialogues, shrines, shards & thermal vents.
import { NPC_SPECS, PHYSICS, THERMAL_VENTS } from './config.js';

export function createQuestManager(worldData, navigator) {
  const calIds = worldData.landmarks.filter((l) => l.calibratable).sort((a, b) => a.order - b.order).map((l) => l.id);
  let activeId = calIds[0], routePref = 'fastest', curRoute = null, completed = false, elapsed = 0, compTime = null;
  let toastText = '', toastColor = '#ffbe4d', toastTimer = 0, activeDialog = null;
  const ventsUsed = new Set(), sideQuests = new Set(), chosenOpts = new Set();

  const showToast = (t, c = '#ffbe4d', d = 3.4) => { toastText = t; toastColor = c; toastTimer = d; };
  const getLandmark = (id) => worldData.landmarks.find((l) => l.id === id) || worldData.landmarks[1];
  const getCalibratedCount = () => worldData.landmarks.filter((l) => l.calibratable && l.calibrated).length;
  const nextUncal = () => calIds.map(getLandmark).find((l) => !l.calibrated) || getLandmark('convergence');
  const setTarget = (id, pos, pref = routePref) => { activeId = id; routePref = pref; return (curRoute = navigator.computeRoute(pos.x, pos.z, getLandmark(activeId), routePref)); };
  const setRoutePreference = (pref, pos) => setTarget(activeId, pos, pref);
  const refreshRoute = (pos) => (curRoute = navigator.computeRoute(pos.x, pos.z, getLandmark(activeId), routePref));

  function cycleTarget(pos) {
    const list = worldData.landmarks.filter((l) => l.calibratable || l.isFinalGate), next = list[(list.findIndex((l) => l.id === activeId) + 1) % list.length];
    showToast(`ROUTE LOCKED → ${next.name.toUpperCase()}`, next.color, 2.5); return setTarget(next.id, pos, routePref);
  }
  function openNpcDialog(npc, audio) { activeDialog = { npc, text: npc.greeting, pickedId: null }; audio?.playPing(); return { action: 'npc', npc }; }
  const closeDialog = () => { activeDialog = null; }, isDialogOpen = () => Boolean(activeDialog);

  function selectDialogOption(index, state, terrain, audio) {
    const opt = activeDialog?.npc.options[index]; if (!opt) return null;
    const pos = state.mode === 'rover' ? state.rover : state.player; chosenOpts.add(`${activeDialog.npc.id}:${opt.id}`);
    if (opt.sideQuest) sideQuests.add(opt.sideQuest);
    if (opt.action === 'close') { activeDialog = null; audio?.playPing(); return { closed: true, opt }; }
    if (opt.action === 'overdrive') { state.thermal.overdriveTimer = 8; state.rover.turbo = state.upgrades.turboCapacity; audio?.playOverdrive(); showToast(`QUEST ACCEPTED: ${opt.sideQuest || 'SEAM OVERDRIVE'}`, '#ffe27a', 3.6); }
    else if (opt.action === 'turbo') { state.upgrades.turboCapacity = state.rover.turbo = 140; audio?.playCalibration(); showToast('ROVER TURBO UPGRADED TO 140%', '#56f2ff', 3.4); }
    else if (opt.action === 'heatshield') { state.upgrades.heatShield = true; audio?.playCalibration(); showToast(`SIDE QUEST: ${opt.sideQuest}`, '#ffae42', 3.6); }
    else if (opt.action === 'cryoshield') { state.upgrades.cryoStabilizer = true; audio?.playCalibration(); showToast(`SIDE QUEST: ${opt.sideQuest}`, '#5cf4ff', 3.6); }
    else if (opt.action === 'libration' && terrain) { terrain.setLibration(terrain.getLibration() + (opt.delta || 14)); audio?.playOverdrive(); showToast('PLANETARY LIBRATION SHIFTED!', '#ffe48a', 3); }
    else { audio?.playPing(); showToast('EXPEDITION LORE & ROUTE UPDATED', '#72f4ff', 2.8); }
    let routeChanged = false; if (opt.target) { setTarget(opt.target, pos, routePref); routeChanged = true; }
    activeDialog = { npc: activeDialog.npc, text: opt.reply, pickedId: opt.id };
    return { closed: false, opt, routeChanged };
  }

  function interactNearest(state, audio) {
    const pos = state.mode === 'rover' ? state.rover : state.player, cal = getCalibratedCount();
    for (const lm of worldData.landmarks) {
      if (!lm.calibratable || lm.calibrated || Math.hypot(pos.x - lm.x, pos.z - lm.z) > PHYSICS.landmarkCalibrateDist) continue;
      lm.calibrated = lm.discovered = true;
      if (lm.id === 'viaduct') state.upgrades.overdriveBonus = 1.25;
      else if (lm.id === 'conservatory') state.upgrades.heatShield = true;
      else if (lm.id === 'prism_arch') state.upgrades.cryoStabilizer = true;
      else if (lm.id === 'helio_tower') state.upgrades.turboCapacity = state.rover.turbo = 140;
      else if (lm.id === 'zenith_dish') state.thermal.overdriveTimer = 7;
      audio?.playCalibration(); const n = getCalibratedCount();
      if (n >= 5) { showToast('ALL 5 RELAYS CALIBRATED! PROCEED TO CONVERGENCE GATE', '#ffe680', 4.5); setTarget('convergence', pos, routePref); }
      else { showToast(`${lm.name.toUpperCase()} CALIBRATED (${n}/5) · ${lm.rewardText}`, lm.color, 4); setTarget(nextUncal().id, pos, routePref); }
      return { action: 'calibrated', landmark: lm, count: n };
    }
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && Math.hypot(pos.x - gate.x, pos.z - gate.z) <= PHYSICS.landmarkCalibrateDist + 14) {
      completed = true; compTime = elapsed; gate.discovered = true; activeDialog = null; audio?.playVictory();
      showToast('MERIDIAN CONVERGENCE COMPLETE · WORLD SURVEY LOGGED!', '#fff0a6', 5); return { action: 'completed', landmark: gate, count: 5 };
    }
    let bestNpc = null, bestD = PHYSICS.npcInteractDist;
    for (const npc of NPC_SPECS) { const d = Math.hypot(pos.x - npc.x, pos.z - npc.z); if (d <= bestD) { bestD = d; bestNpc = npc; } }
    return bestNpc ? openNpcDialog(bestNpc, audio) : null;
  }

  function update(state, dt, audio) {
    if (!completed) elapsed += dt; if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);
    const pos = state.mode === 'rover' ? state.rover : state.player; let changed = false;
    for (const lm of worldData.landmarks) if (!lm.discovered && Math.hypot(pos.x - lm.x, pos.z - lm.z) < 95) { lm.discovered = true; showToast(`DISCOVERED: ${lm.name.toUpperCase()}`, lm.color, 3); audio?.playPing(); }
    for (const sh of worldData.shrines) if (!sh.discovered && Math.hypot(pos.x - sh.x, pos.z - sh.z) <= PHYSICS.shrineDiscoverDist) { sh.discovered = true; state.rover.turbo = state.upgrades.turboCapacity; changed = true; showToast(`SHRINE: ${sh.name.toUpperCase()}`, '#6af4ff', 3.2); audio?.playShard(); }
    for (const sh of worldData.shards) if (!sh.collected && Math.hypot(pos.x - sh.x, pos.z - sh.z) <= PHYSICS.shardCollectDist) { sh.collected = true; state.rover.turbo = Math.min(state.upgrades.turboCapacity, state.rover.turbo + 35); changed = true; showToast(`SHARD COLLECTED (${worldData.shards.filter((s) => s.collected).length}/${worldData.shards.length})`, '#ffd166', 2.2); audio?.playShard(); }
    if (state.mode === 'glider') for (const v of THERMAL_VENTS) if (!ventsUsed.has(v.id) && Math.hypot(pos.x - v.x, pos.z - v.z) <= v.radius + 4) { ventsUsed.add(v.id); showToast(`UPDRAFT: ${v.name.toUpperCase()} (${ventsUsed.size}/${THERMAL_VENTS.length})`, '#78f4ff', 2.8); audio?.playOverdrive(); }
    return changed;
  }

  function getInteractPrompt(state) {
    if (activeDialog) return null;
    const pos = state.mode === 'rover' ? state.rover : state.player, cal = getCalibratedCount();
    for (const lm of worldData.landmarks) if (lm.calibratable && !lm.calibrated && Math.hypot(pos.x - lm.x, pos.z - lm.z) <= PHYSICS.landmarkCalibrateDist) return { key: 'F', label: `CALIBRATE ${lm.shortName}`, kind: 'calibrate' };
    const gate = getLandmark('convergence');
    if (cal >= 5 && !completed && Math.hypot(pos.x - gate.x, pos.z - gate.z) <= PHYSICS.landmarkCalibrateDist + 14) return { key: 'F', label: 'ACTIVATE CONVERGENCE GATE', kind: 'complete' };
    if (state.mode === 'foot') {
      const dR = Math.hypot(state.player.x - state.rover.x, state.player.z - state.rover.z);
      let near = null, dN = PHYSICS.npcInteractDist;
      for (const npc of NPC_SPECS) { const d = Math.hypot(pos.x - npc.x, pos.z - npc.z); if (d <= dN) { dN = d; near = npc; } }
      if (near && dN < dR - 1.5) return { key: 'F', label: `TALK TO ${near.name.toUpperCase()}`, kind: 'npc' };
      if (dR <= PHYSICS.roverInteractDist) return { key: 'E', label: 'BOARD STRIDER SAIL-ROVER', kind: 'board' };
      if (near) return { key: 'F', label: `TALK TO ${near.name.toUpperCase()}`, kind: 'npc' };
    }
    return null;
  }

  function getSummary(state) {
    const t = getLandmark(activeId), pos = state.mode === 'rover' ? state.rover : state.player;
    return {
      activeTarget: t, distanceToTarget: Math.round(Math.hypot(t.x - pos.x, t.z - pos.z)), route: curRoute, routePreference: routePref,
      calibrated: getCalibratedCount(), totalRelays: 5, shrinesFound: worldData.shrines.filter((s) => s.discovered).length, totalShrines: worldData.shrines.length,
      shardsFound: worldData.shards.filter((s) => s.collected).length, totalShards: worldData.shards.length, ventsRidden: ventsUsed.size, totalVents: THERMAL_VENTS.length,
      sideQuestsCount: sideQuests.size, completed, elapsedTime: elapsed, completionTime: compTime, toastText, toastColor, toastTimer,
      npcDialog: activeDialog ? { ...activeDialog, chosen: chosenOpts } : null,
    };
  }

  return {
    getLandmark, getCalibratedCount, setTarget, setRoutePreference, cycleTarget, refreshRoute, calibrateNearestLandmark: interactNearest,
    openNpcDialog, selectDialogOption, closeDialog, isDialogOpen, update, getInteractPrompt, getSummary, showToast,
    setCompletedForTest(v, s) { completed = v; if (s !== undefined) compTime = s; },
    markVentsForTest(n) { THERMAL_VENTS.slice(0, n).forEach((v) => ventsUsed.add(v.id)); },
  };
}
