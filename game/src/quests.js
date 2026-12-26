// Open-world quest, contract, workshop, badge & 6-district progression manager with live libration feedback.
import { BADGE_SPECS, CONTRACT_SPECS, NPC_SPECS, PHYSICS as P, THERMAL_VENTS, WORKSHOP_UPGRADES } from './config.js';
import { getDistrictAt } from './world-data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createQuestManager(wd, nav) {
  const calIds = wd.landmarks.filter((l) => l.calibratable).sort((a, b) => a.order - b.order).map((l) => l.id);
  let actId = calIds[0], pref = 'fastest', curR = null, rOpts = null, done = false, el = 0, cTime = null, tTxt = '', tCol = '#ffbe4d', tTm = 0, dlg = null;
  const vUsed = new Set(), dCon = new Set(), bdg = new Set(), chs = new Set();

  const showToast = (t, c = '#ffbe4d', d = 3.2) => { tTxt = t; tCol = c; tTm = d; };
  const getLandmark = (id) => wd.landmarks.find((l) => l.id === id) || wd.landmarks[1];
  const getCalibratedCount = () => wd.landmarks.filter((l) => l.calibratable && l.calibrated).length;
  const nextUnc = () => calIds.map(getLandmark).find((l) => !l.calibrated) || getLandmark('convergence');
  const posOf = (s) => (s.mode === 'rover' ? s.rover : s.player), shCnt = () => wd.shards.filter((s) => s.collected).length;
  const rec = (pos) => { rOpts = nav.computeAllRoutes(pos.x, pos.z, getLandmark(actId)); return (curR = rOpts[pref] || rOpts.fastest); };
  const setTarget = (id, pos, p = pref) => { actId = id; pref = p; return rec(pos); };
  const setRoutePreference = (p, pos) => { pref = p; return rec(pos); };
  const cycleTarget = (pos) => { const ls = wd.landmarks.filter((l) => l.calibratable || l.isFinalGate), nx = ls[(ls.findIndex((l) => l.id === actId) + 1) % ls.length]; showToast(`ROUTE → ${nx.name.toUpperCase()}`, nx.color, 2.5); return setTarget(nx.id, pos, pref); };

  function shiftLibration(dl, st, ter, aud) {
    ter.setLibration(ter.getLibration() + dl); st.stats.librationShifts++; dCon.add('c_shift'); bdg.add('b_shift');
    if (st.upgrades.librationResonator) st.thermal.overdriveTimer = Math.max(st.thermal.overdriveTimer, 5.5);
    const s = ter.straitState(), dg = Math.round((ter.getLibration() / 48) * 18);
    if (s === 'frozen') { dCon.add('c_freeze'); showToast(`AURORA SHIFT ${dg}° · RIFT ICE-BRIDGES FROZEN OPEN!`, '#6cf2ff', 3.6); }
    else if (s === 'solar_surge') showToast(`SOLAR SHIFT +${dg}° · GOLDEN STRAIT UPDRAFTS ACTIVE!`, '#ffd262', 3.6);
    else showToast(`TERMINATOR SEAM (${dg > 0 ? `+${dg}` : dg}°)`, '#ffe49c', 2.4);
    rec(posOf(st)); aud?.playOverdrive();
  }

  function buyUpgrade(id, st, ter, aud) {
    const u = WORKSHOP_UPGRADES.find((x) => x.id === id);
    if (!u || st.boughtUpgrades.has(id) || shCnt() - st.shardsSpent < u.cost) return false;
    st.shardsSpent += u.cost; st.boughtUpgrades.add(id); bdg.add('b_shop');
    if (id === 'turbo_core') { st.upgrades.roverSpeedMul = 1.2; st.upgrades.turboCapacity = st.rover.turbo = 150; }
    else if (id === 'aether_wings') st.upgrades.gliderLiftMul = 1.35;
    else if (id === 'libration_coil') { st.upgrades.librationResonator = true; ter.setMaxLibration(64); }
    else if (id === 'dual_hull') { st.upgrades.heatShield = st.upgrades.cryoStabilizer = true; st.upgrades.overdriveBonus = 1.5; }
    aud?.playCalibration(); showToast(`WORKSHOP: ${u.name.toUpperCase()}`, '#62f5a8', 3.2); return true;
  }

  const openNpcDialog = (npc, aud) => { dlg = { npc, text: npc.greeting, pickedId: null }; aud?.playPing(); return { action: 'npc', npc }; };
  const closeDialog = () => { dlg = null; }, isDialogOpen = () => Boolean(dlg);

  function selectDialogOption(idx, st, ter, aud) {
    const o = dlg?.npc.options[idx]; if (!o) return null;
    chs.add(`${dlg.npc.id}:${o.id}`); if (o.contract) dCon.add(o.contract);
    if (o.action === 'close' || o.action === 'atlas') { dlg = null; aud?.playPing(); return { closed: true, openAtlas: o.action === 'atlas', opt: o }; }
    const fn = {
      overdrive: () => { st.thermal.overdriveTimer = 8; st.rover.turbo = st.upgrades.turboCapacity; aud?.playOverdrive(); showToast('DIRECTIVE ACTIVE · OVERDRIVE', '#ffe27a', 3.4); },
      turbo: () => { st.upgrades.turboCapacity = Math.max(st.upgrades.turboCapacity, 140); st.rover.turbo = st.upgrades.turboCapacity; aud?.playCalibration(); showToast('ROVER TURBO 140%', '#56f2ff', 3.2); },
      heatshield: () => { st.upgrades.heatShield = true; aud?.playCalibration(); showToast('SOLAR SHIELD ONLINE', '#ffae42', 3.2); },
      cryoshield: () => { st.upgrades.cryoStabilizer = true; aud?.playCalibration(); showToast('CRYO STABILIZER ONLINE', '#5cf4ff', 3.2); },
      libration: () => shiftLibration(o.delta || 36, st, ter, aud),
    }[o.action];
    if (fn) fn(); else { aud?.playPing(); showToast('EXPEDITION LORE UPDATED', '#72f4ff', 2.4); }
    let rc = false; if (o.pref) { pref = o.pref; rc = true; }
    if (o.target) { setTarget(o.target, posOf(st), pref); rc = true; } else if (rc) rec(posOf(st));
    dlg = { npc: dlg.npc, text: o.reply, pickedId: o.id }; return { closed: false, opt: o, routeChanged: rc };
  }

  function nearestNpc(pos) { let b = null, bd = P.npcInteractDist; for (const n of NPC_SPECS) { const d = dist(pos, n); if (d <= bd) { bd = d; b = n; } } return { npc: b, d: bd }; }

  function interactNearest(st, aud) {
    const pos = posOf(st), cal = getCalibratedCount();
    const rw = { viaduct: () => { st.upgrades.overdriveBonus = 1.25; dCon.add('c_oasis'); }, conservatory: () => { st.upgrades.heatShield = true; }, prism_arch: () => { st.upgrades.cryoStabilizer = true; }, helio_tower: () => { st.upgrades.turboCapacity = st.rover.turbo = 140; }, zenith_dish: () => { st.thermal.overdriveTimer = 7; } };
    for (const lm of wd.landmarks) {
      if (!lm.calibratable || lm.calibrated || dist(pos, lm) > P.landmarkCalibrateDist) continue;
      lm.calibrated = lm.discovered = true; rw[lm.id]?.(); bdg.add('b_relay'); aud?.playCalibration();
      const cnt = getCalibratedCount();
      if (cnt >= 5) { showToast('ALL 5 RELAYS CALIBRATED! PROCEED TO CONVERGENCE', '#ffe680', 4.5); setTarget('convergence', pos, pref); }
      else { showToast(`${lm.name.toUpperCase()} (${cnt}/5)`, lm.color, 3.6); setTarget(nextUnc().id, pos, pref); }
      return { action: 'calibrated', landmark: lm, count: cnt };
    }
    const g = getLandmark('convergence');
    if (cal >= 5 && !done && dist(pos, g) <= P.landmarkCalibrateDist + 14) {
      done = true; cTime = el; g.discovered = true; dlg = null; bdg.add('b_master'); aud?.playVictory();
      showToast('MERIDIAN CONVERGENCE COMPLETE!', '#fff0a6', 5); return { action: 'completed', landmark: g, count: 5 };
    }
    const { npc } = nearestNpc(pos); return npc ? openNpcDialog(npc, aud) : null;
  }

  function update(st, dt, aud) {
    if (!done) el += dt; if (tTm > 0) tTm = Math.max(0, tTm - dt);
    const pos = posOf(st); let chg = false;
    const dR = wd.districts.find((d) => d.id === getDistrictAt(pos.x, pos.z).id);
    if (dR && !dR.visited) { dR.visited = true; showToast(`DISTRICT: ${dR.name.toUpperCase()}`, dR.color, 2.8); aud?.playPing(); }
    for (const lm of wd.landmarks) if (!lm.discovered && dist(pos, lm) < 95) { lm.discovered = true; showToast(`DISCOVERED: ${lm.name.toUpperCase()}`, lm.color, 2.6); aud?.playPing(); }
    for (const sh of wd.shrines) if (!sh.discovered && dist(pos, sh) <= P.shrineDiscoverDist) { sh.discovered = true; st.rover.turbo = st.upgrades.turboCapacity; chg = true; showToast(`SHRINE: ${sh.name.toUpperCase()}`, '#6af4ff', 2.8); aud?.playShard(); }
    for (const sh of wd.shards) if (!sh.collected && dist(pos, sh) <= P.shardCollectDist) { sh.collected = true; st.rover.turbo = Math.min(st.upgrades.turboCapacity, st.rover.turbo + 35); chg = true; showToast(`SHARD (${shCnt()}/${wd.shards.length})`, '#ffd166', 2.2); aud?.playShard(); }
    if (st.mode === 'glider') for (const v of THERMAL_VENTS) if (!vUsed.has(v.id) && dist(pos, v) <= v.radius + 4) { vUsed.add(v.id); showToast(`UPDRAFT (${vUsed.size}/${THERMAL_VENTS.length})`, '#78f4ff', 2.6); aud?.playOverdrive(); }
    if (getCalibratedCount() > 0) bdg.add('b_relay');
    if (vUsed.size >= 2) { dCon.add('c_soar'); bdg.add('b_soar'); }
    if (shCnt() >= 6) { dCon.add('c_shards'); bdg.add('b_shards'); }
    const vd = wd.districts.filter((d) => d.visited).length;
    if (vd >= 4) dCon.add('c_districts'); if (vd >= 6) bdg.add('b_dist'); if (st.stats.iceCrossings > 0) bdg.add('b_ice');
    return chg;
  }

  function getInteractPrompt(st) {
    if (dlg) return null;
    const pos = posOf(st), cal = getCalibratedCount();
    for (const lm of wd.landmarks) if (lm.calibratable && !lm.calibrated && dist(pos, lm) <= P.landmarkCalibrateDist) return { key: 'F', label: `CALIBRATE ${lm.shortName}`, kind: 'calibrate' };
    const g = getLandmark('convergence');
    if (cal >= 5 && !done && dist(pos, g) <= P.landmarkCalibrateDist + 14) return { key: 'F', label: 'ACTIVATE CONVERGENCE GATE', kind: 'complete' };
    if (st.mode === 'foot') {
      const dR = dist(st.player, st.rover), { npc, d } = nearestNpc(pos);
      if (npc && d < dR - 1.5) return { key: 'F', label: `TALK TO ${npc.name.toUpperCase()}`, kind: 'npc' };
      if (dR <= P.roverInteractDist) return { key: 'E', label: 'BOARD STRIDER SAIL-ROVER', kind: 'board' };
      if (npc) return { key: 'F', label: `TALK TO ${npc.name.toUpperCase()}`, kind: 'npc' };
    }
    return null;
  }

  function getSummary(st) {
    const t = getLandmark(actId), pos = posOf(st), sf = shCnt(), cal = getCalibratedCount();
    return {
      activeTarget: t, currentDistrict: getDistrictAt(pos.x, pos.z), distanceToTarget: Math.round(dist(t, pos)), route: curR, routeOptions: rOpts, routePreference: pref,
      calibrated: cal, totalRelays: 5, districtsFound: wd.districts.filter((d) => d.visited).length, totalDistricts: wd.districts.length,
      shrinesFound: wd.shrines.filter((s) => s.discovered).length, totalShrines: wd.shrines.length, shardsFound: sf, shardsAvailable: sf - st.shardsSpent, totalShards: wd.shards.length,
      ventsRidden: vUsed.size, totalVents: THERMAL_VENTS.length, totalNamedSites: wd.totalNamedSites, contracts: CONTRACT_SPECS.map((c) => ({ ...c, done: dCon.has(c.id) })),
      sideQuestsCount: dCon.size, tasksDone: cal + (done ? 1 : 0) + dCon.size, totalTasks: 6 + CONTRACT_SPECS.length,
      badges: BADGE_SPECS.map((b) => ({ ...b, earned: bdg.has(b.id) })), badgesEarned: bdg.size, totalBadges: BADGE_SPECS.length,
      completed: done, elapsedTime: el, completionTime: cTime, toastText: tTxt, toastColor: tCol, toastTimer: tTm, npcDialog: dlg ? { ...dlg, chosen: chs } : null,
    };
  }

  return { getLandmark, getCalibratedCount, setTarget, setRoutePreference, cycleTarget, refreshRoute: rec, shiftLibration, buyUpgrade, calibrateNearestLandmark: interactNearest, openNpcDialog, selectDialogOption, closeDialog, isDialogOpen, update, getInteractPrompt, getSummary, showToast, setCompletedForTest(v, s) { done = v; if (s !== undefined) cTime = s; }, markVentsForTest(n) { THERMAL_VENTS.slice(0, n).forEach((v) => vUsed.add(v.id)); } };
}
