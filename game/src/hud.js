// HUD controller: compass ribbon, active survey task tracker, dual-pole thermal gauge,
// interactive full-world atlas list, contextual prompts, and convergence completion card.

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function wrapAngle(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

export function createHudController(worldData, callbacks) {
  const el = {
    questTitle: document.getElementById('quest-title'),
    questTarget: document.getElementById('quest-target'),
    questDist: document.getElementById('quest-dist'),
    relayDots: document.getElementById('relay-dots'),
    relayCount: document.getElementById('relay-count'),
    discoveryStat: document.getElementById('discovery-stat'),
    biomePill: document.getElementById('biome-pill'),
    modeBadge: document.getElementById('mode-badge'),
    modeSub: document.getElementById('mode-sub'),
    speedVal: document.getElementById('speed-val'),
    turboFill: document.getElementById('turbo-fill'),
    thermalNeedle: document.getElementById('thermal-needle'),
    thermalLabel: document.getElementById('thermal-label'),
    interactBtn: document.getElementById('interact-prompt'),
    interactKey: document.getElementById('interact-key'),
    interactText: document.getElementById('interact-text'),
    toast: document.getElementById('toast-banner'),
    compassTrack: document.getElementById('compass-track'),
    atlasOverlay: document.getElementById('atlas-overlay'),
    atlasList: document.getElementById('atlas-landmark-list'),
    atlasRouteInfo: document.getElementById('atlas-route-info'),
    atlasSeed: document.getElementById('atlas-seed'),
    atlasConn: document.getElementById('atlas-connectivity'),
    prefButtons: Array.from(document.querySelectorAll('[data-route-pref]')),
    victoryOverlay: document.getElementById('victory-overlay'),
    vicTime: document.getElementById('vic-time'),
    vicFoot: document.getElementById('vic-foot'),
    vicRover: document.getElementById('vic-rover'),
    vicDiscover: document.getElementById('vic-discover'),
    vicSeed: document.getElementById('vic-seed'),
    heroStrip: document.getElementById('hero-strip'),
    btnOpenAtlas: document.getElementById('btn-open-atlas'),
    btnCloseAtlas: document.getElementById('btn-close-atlas'),
    btnContinue: document.getElementById('btn-continue'),
    btnNewSeed: document.getElementById('btn-new-seed'),
    btnMute: document.getElementById('btn-mute'),
  };

  let atlasOpen = false;
  let victoryDismissed = false;
  let lastAtlasListHash = '';

  function setAtlasOpen(open) {
    atlasOpen = Boolean(open);
    el.atlasOverlay.classList.toggle('hidden', !atlasOpen);
    if (callbacks.onAtlasToggle) callbacks.onAtlasToggle(atlasOpen);
  }

  el.btnOpenAtlas.addEventListener('click', () => setAtlasOpen(!atlasOpen));
  el.btnCloseAtlas.addEventListener('click', () => setAtlasOpen(false));
  el.interactBtn.addEventListener('click', () => callbacks.onInteract && callbacks.onInteract());
  el.btnContinue.addEventListener('click', () => {
    victoryDismissed = true;
    el.victoryOverlay.classList.add('hidden');
  });
  el.btnNewSeed.addEventListener('click', () => {
    if (callbacks.onNewSeed) callbacks.onNewSeed();
  });
  el.btnMute.addEventListener('click', () => {
    if (callbacks.onToggleMute) {
      const muted = callbacks.onToggleMute();
      el.btnMute.textContent = muted ? 'AUDIO OFF [X]' : 'AUDIO ON [X]';
    }
  });

  for (const btn of el.prefButtons) {
    btn.addEventListener('click', () => {
      const pref = btn.getAttribute('data-route-pref');
      if (callbacks.onRoutePref) callbacks.onRoutePref(pref);
    });
  }

  function rebuildAtlasList(summary) {
    const hash = `${summary.activeTarget.id}:${summary.calibrated}:${summary.routePreference}`;
    if (hash === lastAtlasListHash) return;
    lastAtlasListHash = hash;

    el.atlasList.innerHTML = '';
    for (const lm of worldData.landmarks) {
      if (lm.id === 'outpost') continue;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'atlas-item' + (summary.activeTarget.id === lm.id ? ' active' : '') + (lm.calibrated ? ' done' : '');
      const zoneTag = lm.zone === 'sun' ? 'SUNWARD' : lm.zone === 'night' ? 'NIGHTWARD' : 'SEAM';
      const statusText = lm.isFinalGate
        ? summary.calibrated >= 5 ? 'READY' : `${summary.calibrated}/5`
        : lm.calibrated ? 'CALIBRATED ✓' : 'UNSYNCED';
      item.innerHTML = `
        <div class="atlas-item-top">
          <span class="atlas-dot" style="background:${lm.calibrated ? '#56f59a' : lm.color}"></span>
          <span class="atlas-item-name">${lm.name}</span>
          <span class="atlas-item-status">${statusText}</span>
        </div>
        <div class="atlas-item-sub">${zoneTag} · ${lm.rewardText}</div>
      `;
      item.addEventListener('click', () => {
        if (callbacks.onSelectLandmark) callbacks.onSelectLandmark(lm.id);
      });
      el.atlasList.appendChild(item);
    }

    for (const btn of el.prefButtons) {
      btn.classList.toggle('active', btn.getAttribute('data-route-pref') === summary.routePreference);
    }
  }

  function updateCompass(state, cameraYaw, summary) {
    const pos = state.mode === 'rover' ? state.rover : state.player;
    // Camera forward vector is (-sin(cameraYaw), -cos(cameraYaw)).
    // Bearing 0 = North (-Z), +PI/2 = East (+X), -PI/2 = West (-X).
    const lookBearing = Math.atan2(-Math.sin(cameraYaw), Math.cos(cameraYaw));
    const fovRad = 1.45;
    const markers = [];

    const cardinals = [
      { label: 'N', angle: 0, accent: true },
      { label: 'NE', angle: Math.PI * 0.25 },
      { label: 'E', angle: Math.PI * 0.5 },
      { label: 'SE', angle: Math.PI * 0.75 },
      { label: 'S', angle: Math.PI },
      { label: 'SW', angle: -Math.PI * 0.75 },
      { label: 'W', angle: -Math.PI * 0.5 },
      { label: 'NW', angle: -Math.PI * 0.25 },
    ];

    for (const c of cardinals) {
      const diff = wrapAngle(c.angle - lookBearing);
      if (Math.abs(diff) <= fovRad * 0.52) {
        const pct = 50 + (diff / fovRad) * 100;
        markers.push(`<span class="compass-cardinal${c.accent ? ' north' : ''}" style="left:${pct.toFixed(1)}%">${c.label}</span>`);
      }
    }

    // Sort active target first so overlapping bearings never collide on the compass bar.
    const pins = [];
    for (const lm of worldData.landmarks) {
      if (lm.id === 'outpost') continue;
      const dx = lm.x - pos.x;
      const dz = lm.z - pos.z;
      const angle = Math.atan2(dx, -dz);
      const diff = wrapAngle(angle - lookBearing);
      if (Math.abs(diff) <= fovRad * 0.48) {
        const pct = 50 + (diff / fovRad) * 100;
        const isActive = summary.activeTarget && summary.activeTarget.id === lm.id;
        pins.push({ lm, pct, isActive, dist: Math.hypot(dx, dz) });
      }
    }
    pins.sort((a, b) => (b.isActive - a.isActive) || (a.dist - b.dist));
    const placedPcts = [];
    for (const p of pins) {
      const tooClose = placedPcts.some((prev) => Math.abs(prev - p.pct) < 16);
      if (tooClose && !p.isActive) continue;
      placedPcts.push(p.pct);
      const col = p.lm.calibrated ? '#56f59a' : p.lm.color;
      markers.push(
        `<span class="compass-pin${p.isActive ? ' active' : ''}" style="left:${p.pct.toFixed(1)}%;--pin-color:${col}" title="${p.lm.name}">${p.isActive ? '◆' : '●'} ${p.lm.shortName}</span>`
      );
    }
    el.compassTrack.innerHTML = markers.join('');
  }

  function update(state, summary, prompt, cameraYaw) {
    // Active quest box
    const isFinal = summary.calibrated >= 5;
    el.questTitle.textContent = summary.completed
      ? 'MERIDIAN SURVEY COMPLETE'
      : isFinal
        ? 'FINAL: ACTIVATE CONVERGENCE GATE'
        : `TASK: ${summary.activeTarget.questTitle.toUpperCase()}`;
    el.questTarget.textContent = `${summary.activeTarget.name}`;
    el.questDist.textContent = `${summary.distanceToTarget}m`;
    el.relayCount.textContent = `${summary.calibrated} / ${summary.totalRelays} RELAYS`;
    el.discoveryStat.textContent = `SHRINES ${summary.shrinesFound}/${summary.totalShrines} · SHARDS ${summary.shardsFound}/${summary.totalShards}`;

    // Relay progress pips
    let dotsHtml = '';
    for (let i = 0; i < 5; i++) {
      dotsHtml += `<span class="relay-pip${i < summary.calibrated ? ' lit' : ''}"></span>`;
    }
    el.relayDots.innerHTML = dotsHtml;

    // Biome pill over minimap
    const z = state.thermal.zone;
    el.biomePill.textContent = z === 'sun' ? 'SUNWARD TERRACES' : z === 'night' ? 'NIGHTWARD FROST' : 'TWILIGHT SEAM';
    el.biomePill.className = `biome-pill zone-${z}`;

    // Mode & speedometer & turbo
    const isRover = state.mode === 'rover';
    el.modeBadge.textContent = isRover ? 'STRIDER HOVER-ROVER' : 'ON FOOT · SURVEYOR';
    el.modeBadge.className = `mode-badge ${isRover ? 'rover' : 'foot'}`;
    el.modeSub.textContent = isRover ? '[E] EXIT ROVER · [SHIFT] TURBO' : '[E] BOARD NEARBY · [R] RECALL';

    const kmh = Math.round(isRover ? Math.abs(state.rover.speed) * 1.95 : state.player.speed * 2.2);
    el.speedVal.textContent = `${kmh} KM/H`;
    const turboPct = Math.round((state.rover.turbo / state.upgrades.turboCapacity) * 100);
    el.turboFill.style.width = `${Math.max(0, Math.min(100, turboPct))}%`;

    // Dual-pole thermal gauge
    const needlePct = 50 + (state.thermal.value / 100) * 48;
    el.thermalNeedle.style.left = `${needlePct.toFixed(1)}%`;
    if (state.thermal.overdriveTimer > 0) {
      el.thermalLabel.textContent = `SEAM OVERDRIVE · ${state.thermal.overdriveTimer.toFixed(1)}s`;
      el.thermalLabel.className = 'thermal-label overdrive';
    } else if (state.thermal.value < -25) {
      el.thermalLabel.textContent = `SOLAR CHARGE ${Math.round(-state.thermal.value)}% · CROSS SEAM FOR BOOST`;
      el.thermalLabel.className = 'thermal-label sun';
    } else if (state.thermal.value > 25) {
      el.thermalLabel.textContent = `FROST CHARGE ${Math.round(state.thermal.value)}% · CROSS SEAM FOR BOOST`;
      el.thermalLabel.className = 'thermal-label night';
    } else {
      el.thermalLabel.textContent = 'DUAL-POLE THERMAL EQUILIBRIUM';
      el.thermalLabel.className = 'thermal-label seam';
    }

    // Contextual interaction button
    if (prompt && !atlasOpen) {
      el.interactBtn.classList.remove('hidden');
      el.interactKey.textContent = prompt.key;
      el.interactText.textContent = prompt.label;
    } else {
      el.interactBtn.classList.add('hidden');
    }

    // Event toast banner
    if (summary.toastTimer > 0 && summary.toastText) {
      el.toast.textContent = summary.toastText;
      el.toast.style.borderColor = summary.toastColor;
      el.toast.classList.remove('hidden');
    } else {
      el.toast.classList.add('hidden');
    }

    // Compass
    updateCompass(state, cameraYaw, summary);

    // Atlas metadata & selectable landmark cards
    if (atlasOpen) {
      rebuildAtlasList(summary);
      const rDist = summary.route ? Math.round(summary.route.totalDistance) : summary.distanceToTarget;
      const hops = summary.route ? summary.route.nodes.length : 2;
      el.atlasRouteInfo.textContent = `ROUTE → ${summary.activeTarget.shortName} · ${rDist}m (${hops} NODES · ${summary.routePreference.toUpperCase()})`;
      el.atlasSeed.textContent = `WORLD SEED #${worldData.seed}`;
      el.atlasConn.textContent = worldData.connectivity.connected
        ? `GRAPH VERIFIED: ${worldData.connectivity.totalNodes} NODES / ${worldData.connectivity.edgeCount} ROADS`
        : 'GRAPH CHECK FAILED';
    }

    // Victory completion summary modal
    if (summary.completed && !victoryDismissed) {
      el.victoryOverlay.classList.remove('hidden');
      el.vicTime.textContent = formatTime(summary.completionTime ?? summary.elapsedTime);
      el.vicFoot.textContent = `${Math.round(state.stats.footDist)}m`;
      el.vicRover.textContent = `${Math.round(state.stats.roverDist)}m`;
      el.vicDiscover.textContent = `${summary.shrinesFound}/${summary.totalShrines} Shrines · ${summary.shardsFound}/${summary.totalShards} Shards`;
      el.vicSeed.textContent = `SEED #${worldData.seed}`;
    } else {
      el.victoryOverlay.classList.add('hidden');
    }
  }

  return {
    update,
    setAtlasOpen,
    isAtlasOpen: () => atlasOpen,
    setHeroCompact(compact) {
      el.heroStrip.classList.toggle('compact', compact);
    },
    resetVictoryDismissed() {
      victoryDismissed = false;
    },
  };
}
