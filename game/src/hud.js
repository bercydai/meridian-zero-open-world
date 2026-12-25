// Slim adventure HUD: compass, quest card, tri-modal bar, NPC dialogue, interactive Atlas, & dual-pane Victory card.
const fmt = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
const wrap = (a) => { let r = (a + Math.PI) % (Math.PI * 2); return (r < 0 ? r + Math.PI * 2 : r) - Math.PI; };
const $ = (id) => document.getElementById(id);

export function createHudController(worldData, cb) {
  const el = {
    qTitle: $('quest-title'), qTarget: $('quest-target'), qDist: $('quest-dist'), rDots: $('relay-dots'), rCount: $('relay-count'),
    disc: $('discovery-stat'), biome: $('biome-pill'), mode: $('mode-badge'), spd: $('speed-val'), turbo: $('turbo-fill'),
    tNeedle: $('thermal-needle'), tLabel: $('thermal-label'), pBtn: $('interact-prompt'), pKey: $('interact-key'), pTxt: $('interact-text'),
    npcBox: $('npc-dialogue'), npcName: $('npc-name'), npcLine: $('npc-line'), toast: $('toast-banner'), comp: $('compass-track'),
    aOverlay: $('atlas-overlay'), aList: $('atlas-landmark-list'), aInfo: $('atlas-route-info'), aSeed: $('atlas-seed'), aConn: $('atlas-connectivity'),
    prefs: Array.from(document.querySelectorAll('[data-route-pref]')),
    vOverlay: $('victory-overlay'), vAtlas: $('victory-atlas-canvas'), vTime: $('vic-time'), vFoot: $('vic-foot'),
    vRover: $('vic-rover'), vGlider: $('vic-glider'), vDisc: $('vic-discover'), vSeed: $('vic-seed'),
    libPill: $('libration-pill'),
  };

  let atlasOpen = false, vicDismissed = false, lastHash = '';
  const setAtlasOpen = (open) => { atlasOpen = Boolean(open); el.aOverlay.classList.toggle('hidden', !atlasOpen); };

  $('btn-open-atlas').addEventListener('click', () => setAtlasOpen(!atlasOpen));
  $('btn-close-atlas').addEventListener('click', () => setAtlasOpen(false));
  el.pBtn.addEventListener('click', () => cb.onInteract && cb.onInteract());
  $('btn-continue').addEventListener('click', () => { vicDismissed = true; el.vOverlay.classList.add('hidden'); });
  $('btn-new-seed').addEventListener('click', () => cb.onNewSeed && cb.onNewSeed());
  $('btn-mute').addEventListener('click', (e) => { if (cb.onToggleMute) e.currentTarget.textContent = cb.onToggleMute() ? 'AUDIO OFF' : 'AUDIO ON'; });
  el.prefs.forEach((b) => b.addEventListener('click', () => cb.onRoutePref && cb.onRoutePref(b.getAttribute('data-route-pref'))));

  function rebuildAtlasList(sum) {
    const hash = `${sum.activeTarget.id}:${sum.calibrated}:${sum.routePreference}`;
    if (hash === lastHash) return;
    lastHash = hash; el.aList.innerHTML = '';
    for (const lm of worldData.landmarks) {
      if (lm.id === 'outpost') continue;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = `atlas-item${sum.activeTarget.id === lm.id ? ' active' : ''}${lm.calibrated ? ' done' : ''}`;
      const st = lm.isFinalGate ? (sum.calibrated >= 5 ? 'READY' : `${sum.calibrated}/5`) : (lm.calibrated ? 'CALIBRATED ✓' : 'UNSYNCED');
      btn.innerHTML = `<div class="atlas-item-top"><span class="atlas-dot" style="background:${lm.calibrated ? '#56f59a' : lm.color}"></span><span class="atlas-item-name">${lm.name}</span><span class="atlas-item-status">${st}</span></div><div class="atlas-item-sub">${lm.zone.toUpperCase()} · ${lm.rewardText}</div>`;
      btn.addEventListener('click', () => cb.onSelectLandmark && cb.onSelectLandmark(lm.id));
      el.aList.appendChild(btn);
    }
    el.prefs.forEach((b) => b.classList.toggle('active', b.getAttribute('data-route-pref') === sum.routePreference));
  }

  function updateCompass(state, camYaw, sum) {
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const look = Math.atan2(-Math.sin(camYaw), Math.cos(camYaw)), fov = 1.45, out = [];
    [['N', 0, 1], ['NE', 0.785], ['E', 1.571], ['SE', 2.356], ['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]].forEach(([lbl, a, n]) => {
      const d = wrap(a - look);
      if (Math.abs(d) <= fov * 0.5) out.push(`<span class="compass-cardinal${n ? ' north' : ''}" style="left:${(50 + (d / fov) * 100).toFixed(1)}%">${lbl}</span>`);
    });
    const pins = [];
    for (const lm of worldData.landmarks) {
      if (lm.id === 'outpost') continue;
      const dx = lm.x - pos.x, dz = lm.z - pos.z, d = wrap(Math.atan2(dx, -dz) - look);
      if (Math.abs(d) <= fov * 0.48) pins.push({ lm, pct: 50 + (d / fov) * 100, act: sum.activeTarget?.id === lm.id, dist: Math.hypot(dx, dz) });
    }
    pins.sort((a, b) => (b.act - a.act) || (a.dist - b.dist));
    const placed = [];
    for (const p of pins) {
      if (placed.some((x) => Math.abs(x - p.pct) < 17) && !p.act) continue;
      placed.push(p.pct);
      out.push(`<span class="compass-pin${p.act ? ' active' : ''}" style="left:${p.pct.toFixed(1)}%;--pin-color:${p.lm.calibrated ? '#56f59a' : p.lm.color}">${p.act ? '◆' : '●'} ${p.lm.shortName}</span>`);
    }
    el.comp.innerHTML = out.join('');
  }

  function update(state, sum, prompt, camYaw, mapRenderer, libration = 0) {
    if (el.libPill) {
      const deg = Math.round((libration / 48) * 18);
      el.libPill.textContent = `SUN SHIFT ${deg > 0 ? `+${deg}` : deg}° [Z/C]`;
    }
    el.qTitle.textContent = sum.completed ? 'MERIDIAN SURVEY COMPLETE' : sum.calibrated >= 5 ? 'FINAL: CONVERGENCE GATE' : `TASK · ${sum.activeTarget.questTitle.toUpperCase()}`;
    el.qTarget.textContent = sum.activeTarget.name;
    el.qDist.textContent = `${sum.distanceToTarget}m`;
    el.rCount.textContent = `${sum.calibrated} / 5 RELAYS`;
    el.disc.textContent = `SHRINES ${sum.shrinesFound}/${sum.totalShrines} · SHARDS ${sum.shardsFound}/${sum.totalShards} · VENTS ${sum.ventsRidden}/${sum.totalVents}`;
    el.rDots.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="relay-pip${i < sum.calibrated ? ' lit' : ''}"></span>`).join('');

    const z = state.thermal.zone;
    el.biome.textContent = z === 'sun' ? 'SUNWARD TERRACES' : z === 'night' ? 'AURORA GLACIER' : 'TWILIGHT SEAM';
    el.biome.className = `biome-pill zone-${z}`;

    const m = state.mode;
    el.mode.textContent = m === 'rover' ? 'SAIL-ROVER' : m === 'glider' ? 'THERMAL GLIDER' : 'ON FOOT';
    el.mode.className = `mode-badge ${m}`;
    el.spd.textContent = m === 'glider'
      ? `${Math.round(state.player.speed * 2)} KM/H · ALT ${Math.max(0, Math.round(state.player.y))}m`
      : `${Math.round(m === 'rover' ? Math.abs(state.rover.speed) * 1.95 : state.player.speed * 2.2)} KM/H`;
    el.turbo.style.width = `${Math.max(0, Math.min(100, Math.round((state.rover.turbo / state.upgrades.turboCapacity) * 100)))}%`;

    el.tNeedle.style.left = `${(50 + (state.thermal.value / 100) * 48).toFixed(1)}%`;
    if (state.thermal.inUpdraft) { el.tLabel.textContent = 'UPDRAFT LIFT · GAINING ALTITUDE'; el.tLabel.className = 'thermal-label overdrive'; }
    else if (state.thermal.overdriveTimer > 0) { el.tLabel.textContent = `SEAM OVERDRIVE · ${state.thermal.overdriveTimer.toFixed(1)}s`; el.tLabel.className = 'thermal-label overdrive'; }
    else if (state.thermal.value < -25) { el.tLabel.textContent = `SOLAR CHARGE ${Math.round(-state.thermal.value)}%`; el.tLabel.className = 'thermal-label sun'; }
    else if (state.thermal.value > 25) { el.tLabel.textContent = `FROST CHARGE ${Math.round(state.thermal.value)}%`; el.tLabel.className = 'thermal-label night'; }
    else { el.tLabel.textContent = 'SUN ◄─ SEAM BOOST ─► FROST'; el.tLabel.className = 'thermal-label seam'; }

    const showPrompt = Boolean(prompt && !atlasOpen && !sum.completed);
    el.pBtn.classList.toggle('hidden', !showPrompt);
    if (showPrompt) { el.pKey.textContent = prompt.key; el.pTxt.textContent = prompt.label; }

    el.npcBox.classList.toggle('hidden', !(sum.npcDialog && !atlasOpen));
    if (sum.npcDialog && !atlasOpen) { el.npcName.textContent = `${sum.npcDialog.name} · ${sum.npcDialog.role}`; el.npcLine.textContent = `"${sum.npcDialog.line}"`; }

    const showToast = Boolean(sum.toastTimer > 0 && sum.toastText && !sum.completed);
    el.toast.classList.toggle('hidden', !showToast);
    if (showToast) { el.toast.textContent = sum.toastText; el.toast.style.borderColor = sum.toastColor; }

    updateCompass(state, camYaw, sum);

    if (atlasOpen) {
      rebuildAtlasList(sum);
      el.aInfo.textContent = `ROUTE → ${sum.activeTarget.shortName} · ${Math.round(sum.route ? sum.route.totalDistance : sum.distanceToTarget)}m (${sum.routePreference.toUpperCase()})`;
      el.aSeed.textContent = `WORLD SEED #${worldData.seed}`;
      el.aConn.textContent = worldData.connectivity.connected ? `GRAPH VERIFIED: ${worldData.connectivity.totalNodes} NODES / ${worldData.connectivity.edgeCount} ROADS` : 'GRAPH CHECK FAILED';
    }

    const showVic = Boolean(sum.completed && !vicDismissed);
    el.vOverlay.classList.toggle('hidden', !showVic);
    if (showVic) {
      el.vTime.textContent = fmt(sum.completionTime ?? sum.elapsedTime);
      el.vFoot.textContent = `${Math.round(state.stats.footDist)}m`;
      el.vRover.textContent = `${Math.round(state.stats.roverDist)}m`;
      el.vGlider.textContent = `${Math.round(state.stats.gliderDist)}m`;
      el.vDisc.textContent = `${sum.shrinesFound}/${sum.totalShrines} Shrines · ${sum.shardsFound}/${sum.totalShards} Shards · ${sum.ventsRidden}/${sum.totalVents} Vents`;
      el.vSeed.textContent = `SEED #${worldData.seed}`;
      if (mapRenderer && el.vAtlas) mapRenderer.renderAtlasTo(el.vAtlas, state, sum, true);
    }
  }

  return { update, setAtlasOpen, isAtlasOpen: () => atlasOpen, resetVictoryDismissed() { vicDismissed = false; } };
}
