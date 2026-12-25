// Minimalist Expedition HUD: compass, 3-Route Selector card, branching NPC Dialogue, minimap, Atlas & Victory card.
const fmt = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
const wrap = (a) => { const r = (a + Math.PI) % (Math.PI * 2); return (r < 0 ? r + Math.PI * 2 : r) - Math.PI; };
const $ = (id) => document.getElementById(id);
const txt = (id, v) => { $(id).textContent = v; };
const tog = (id, hide) => $(id).classList.toggle('hidden', hide);

export function createHudController(worldData, cb) {
  const rPills = [...document.querySelectorAll('[data-hud-route]')], prefs = [...document.querySelectorAll('[data-route-pref]')];
  let atlasOpen = false, vicDismissed = false, lastAtlas = '', lastNpc = '';
  const setAtlasOpen = (o) => { atlasOpen = Boolean(o); tog('atlas-overlay', !atlasOpen); };

  $('btn-open-atlas').onclick = () => setAtlasOpen(!atlasOpen);
  $('btn-close-atlas').onclick = () => setAtlasOpen(false);
  $('btn-close-npc').onclick = () => cb.onCloseDialog?.();
  $('interact-prompt').onclick = () => cb.onInteract?.();
  $('btn-continue').onclick = () => { vicDismissed = true; tog('victory-overlay', true); };
  $('btn-new-seed').onclick = () => cb.onNewSeed?.();
  $('btn-mute').onclick = (e) => { if (cb.onToggleMute) e.currentTarget.textContent = cb.onToggleMute() ? 'AUDIO OFF' : 'AUDIO ON'; };
  prefs.forEach((b) => { b.onclick = () => cb.onRoutePref?.(b.dataset.routePref); });
  rPills.forEach((b) => { b.onclick = () => cb.onRoutePref?.(b.dataset.hudRoute); });

  function renderNpc(dlg) {
    const hash = `${dlg.npc.id}:${dlg.pickedId || ''}:${dlg.chosen.size}`;
    if (hash === lastNpc) return;
    lastNpc = hash;
    const { npc } = dlg, av = $('npc-avatar');
    av.textContent = npc.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    av.className = `npc-avatar zone-${npc.zone || 'seam'}`;
    txt('npc-name', `${npc.name} · ${npc.role}`);
    txt('npc-tag', dlg.pickedId ? 'DIRECTIVE UPDATED ✓' : npc.questTag);
    txt('npc-line', `"${dlg.text}"`);
    const list = $('npc-options'); list.innerHTML = '';
    npc.options.forEach((opt, i) => {
      const done = dlg.chosen.has(`${npc.id}:${opt.id}`), btn = document.createElement('button');
      btn.type = 'button'; btn.className = `npc-opt${done ? ' picked' : ''}`;
      btn.innerHTML = `<span class="npc-opt-key">${i + 1}</span><span class="npc-opt-label">${opt.label}</span><span class="npc-opt-tag">${done ? 'DONE ✓' : opt.tag}</span>`;
      btn.onclick = () => cb.onSelectDialogOption?.(i); list.appendChild(btn);
    });
  }

  function updateCompass(state, camYaw, sum) {
    const pos = state.mode === 'rover' ? state.rover : state.player, look = Math.atan2(-Math.sin(camYaw), Math.cos(camYaw));
    const fov = 1.45, out = [], pins = [], placed = [];
    [['N', 0, 1], ['NE', 0.785], ['E', 1.571], ['SE', 2.356], ['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]].forEach(([l, a, n]) => {
      const d = wrap(a - look); if (Math.abs(d) <= fov * 0.5) out.push(`<span class="compass-cardinal${n ? ' north' : ''}" style="left:${(50 + (d / fov) * 100).toFixed(1)}%">${l}</span>`);
    });
    for (const lm of worldData.landmarks) {
      if (lm.id === 'outpost') continue;
      const d = wrap(Math.atan2(lm.x - pos.x, -(lm.z - pos.z)) - look);
      if (Math.abs(d) <= fov * 0.48) pins.push({ lm, pct: 50 + (d / fov) * 100, act: sum.activeTarget?.id === lm.id, dist: Math.hypot(lm.x - pos.x, lm.z - pos.z) });
    }
    pins.sort((a, b) => (b.act - a.act) || (a.dist - b.dist)).forEach((p) => {
      if (placed.some((x) => Math.abs(x - p.pct) < 17) && !p.act) return;
      placed.push(p.pct);
      out.push(`<span class="compass-pin${p.act ? ' active' : ''}" style="left:${p.pct.toFixed(1)}%;--pin-color:${p.lm.calibrated ? '#56f59a' : p.lm.color}">${p.act ? '◆' : '●'} ${p.lm.shortName}</span>`);
    });
    $('compass-track').innerHTML = out.join('');
  }

  function update(state, sum, prompt, camYaw, mapRenderer, lib = 0) {
    const deg = Math.round((lib / 48) * 18);
    txt('libration-pill', `SUN SHIFT ${deg > 0 ? `+${deg}` : deg}° [Z/C]`);
    txt('quest-title', sum.completed ? 'MERIDIAN SURVEY COMPLETE' : sum.calibrated >= 5 ? 'FINAL · CONVERGENCE GATE' : `EXPEDITION · ${sum.activeTarget.questTitle.toUpperCase()}`);
    txt('quest-target', sum.activeTarget.name); txt('quest-dist', `${sum.distanceToTarget}m`);
    txt('relay-count', `${sum.calibrated} / 5 RELAYS`);
    txt('discovery-stat', `SHRINES ${sum.shrinesFound}/${sum.totalShrines} · SHARDS ${sum.shardsFound}/${sum.totalShards} · QUESTS ${sum.sideQuestsCount}/3`);
    $('relay-dots').innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="relay-pip${i < sum.calibrated ? ' lit' : ''}"></span>`).join('');

    if (sum.routeOptions) rPills.forEach((b) => {
      const p = b.dataset.hudRoute, dEl = b.querySelector('.rt-dist');
      if (dEl) dEl.textContent = `${Math.round(sum.routeOptions[p]?.totalDistance ?? sum.distanceToTarget)}m`;
      b.classList.toggle('active', p === sum.routePreference);
    });

    const z = state.thermal.zone, m = state.mode, bp = $('biome-pill'), mb = $('mode-badge');
    bp.textContent = z === 'sun' ? 'SUNWARD OASIS' : z === 'night' ? 'AURORA GLACIER' : 'TWILIGHT SEAM'; bp.className = `biome-pill zone-${z}`;
    mb.textContent = m === 'rover' ? 'SAIL-ROVER' : m === 'glider' ? 'THERMAL GLIDER' : 'ON FOOT'; mb.className = `mode-badge ${m}`;
    txt('speed-val', m === 'glider' ? `${Math.round(state.player.speed * 2)} KM/H · ALT ${Math.max(0, Math.round(state.player.y))}m` : `${Math.round(m === 'rover' ? Math.abs(state.rover.speed) * 1.95 : state.player.speed * 2.2)} KM/H`);
    $('turbo-fill').style.width = `${Math.max(0, Math.min(100, Math.round((state.rover.turbo / state.upgrades.turboCapacity) * 100)))}%`;

    $('thermal-needle').style.left = `${(50 + (state.thermal.value / 100) * 48).toFixed(1)}%`;
    const [tText, tCls] = state.thermal.inUpdraft ? ['UPDRAFT LIFT · ASCENDING', 'overdrive']
      : state.thermal.overdriveTimer > 0 ? [`SEAM OVERDRIVE · ${state.thermal.overdriveTimer.toFixed(1)}s`, 'overdrive']
        : state.thermal.value < -25 ? [`SOLAR CHARGE ${Math.round(-state.thermal.value)}%`, 'sun']
          : state.thermal.value > 25 ? [`FROST CHARGE ${Math.round(state.thermal.value)}%`, 'night'] : ['SUN ◄─ SEAM BOOST ─► FROST', 'seam'];
    const tl = $('thermal-label'); tl.textContent = tText; tl.className = `thermal-label ${tCls}`;

    const showNpc = Boolean(sum.npcDialog && !atlasOpen && !sum.completed);
    tog('npc-dialogue', !showNpc); if (showNpc) renderNpc(sum.npcDialog); else lastNpc = '';

    const showP = Boolean(prompt && !atlasOpen && !showNpc && !sum.completed);
    tog('interact-prompt', !showP); if (showP) { txt('interact-key', prompt.key); txt('interact-text', prompt.label); }

    const showT = Boolean(sum.toastTimer > 0 && sum.toastText && !sum.completed), tb = $('toast-banner');
    tb.classList.toggle('hidden', !showT); if (showT) { tb.textContent = sum.toastText; tb.style.borderColor = sum.toastColor; }

    updateCompass(state, camYaw, sum);

    if (atlasOpen) {
      const hash = `${sum.activeTarget.id}:${sum.calibrated}:${sum.routePreference}`;
      if (hash !== lastAtlas) {
        lastAtlas = hash; const list = $('atlas-landmark-list'); list.innerHTML = '';
        for (const lm of worldData.landmarks) {
          if (lm.id === 'outpost') continue;
          const b = document.createElement('button'); b.type = 'button';
          b.className = `atlas-item${sum.activeTarget.id === lm.id ? ' active' : ''}${lm.calibrated ? ' done' : ''}`;
          const st = lm.isFinalGate ? (sum.calibrated >= 5 ? 'READY' : `${sum.calibrated}/5`) : (lm.calibrated ? 'CALIBRATED ✓' : 'UNSYNCED');
          b.innerHTML = `<div class="atlas-item-top"><span class="atlas-dot" style="background:${lm.calibrated ? '#56f59a' : lm.color}"></span><span class="atlas-item-name">${lm.name}</span><span class="atlas-item-status">${st}</span></div><div class="atlas-item-sub">${lm.zone.toUpperCase()} · ${lm.rewardText}</div>`;
          b.onclick = () => cb.onSelectLandmark?.(lm.id); list.appendChild(b);
        }
        prefs.forEach((b) => b.classList.toggle('active', b.dataset.routePref === sum.routePreference));
      }
      txt('atlas-route-info', `ROUTE → ${sum.activeTarget.shortName} · ${Math.round(sum.route ? sum.route.totalDistance : sum.distanceToTarget)}m (${sum.routePreference.toUpperCase()})`);
      txt('atlas-seed', `WORLD SEED #${worldData.seed}`);
      txt('atlas-connectivity', worldData.connectivity.connected ? `GRAPH VERIFIED: ${worldData.connectivity.totalNodes} NODES / ${worldData.connectivity.edgeCount} ROADS` : 'GRAPH CHECK FAILED');
    }

    const showVic = Boolean(sum.completed && !vicDismissed);
    tog('victory-overlay', !showVic);
    if (showVic) {
      txt('vic-time', fmt(sum.completionTime ?? sum.elapsedTime));
      txt('vic-foot', `${Math.round(state.stats.footDist)}m`); txt('vic-rover', `${Math.round(state.stats.roverDist)}m`); txt('vic-glider', `${Math.round(state.stats.gliderDist)}m`);
      txt('vic-discover', `${sum.shrinesFound}/${sum.totalShrines} Shrines · ${sum.shardsFound}/${sum.totalShards} Shards · ${sum.ventsRidden}/${sum.totalVents} Vents`);
      txt('vic-seed', `SEED #${worldData.seed}`); mapRenderer?.renderAtlasTo($('victory-atlas-canvas'), state, sum, true);
    }
  }

  return { update, setAtlasOpen, isAtlasOpen: () => atlasOpen, resetVictoryDismissed() { vicDismissed = false; } };
}
