// Slim adventure HUD: compass, quest card, tri-modal bar, interactive branching NPC Dialogue, Atlas & Victory card.
const fmt = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
const wrap = (a) => { let r = (a + Math.PI) % (Math.PI * 2); return (r < 0 ? r + Math.PI * 2 : r) - Math.PI; };
const $ = (id) => document.getElementById(id);

export function createHudController(worldData, cb) {
  const el = {
    qT: $('quest-title'), qTg: $('quest-target'), qD: $('quest-dist'), rD: $('relay-dots'), rC: $('relay-count'), ds: $('discovery-stat'),
    bm: $('biome-pill'), md: $('mode-badge'), sp: $('speed-val'), tb: $('turbo-fill'), tN: $('thermal-needle'), tL: $('thermal-label'),
    pB: $('interact-prompt'), pK: $('interact-key'), pX: $('interact-text'), nB: $('npc-dialogue'), nA: $('npc-avatar'), nN: $('npc-name'),
    nG: $('npc-tag'), nL: $('npc-line'), nO: $('npc-options'), ts: $('toast-banner'), cp: $('compass-track'), aO: $('atlas-overlay'),
    aL: $('atlas-landmark-list'), aI: $('atlas-route-info'), aS: $('atlas-seed'), aC: $('atlas-connectivity'),
    pr: Array.from(document.querySelectorAll('[data-route-pref]')), vO: $('victory-overlay'), vA: $('victory-atlas-canvas'),
    vT: $('vic-time'), vF: $('vic-foot'), vR: $('vic-rover'), vG: $('vic-glider'), vD: $('vic-discover'), vS: $('vic-seed'), lb: $('libration-pill'),
  };
  let atlasOpen = false, vicDismissed = false, lastH = '', lastNH = '';
  const setAtlasOpen = (o) => { atlasOpen = Boolean(o); el.aO.classList.toggle('hidden', !atlasOpen); };
  $('btn-open-atlas').onclick = () => setAtlasOpen(!atlasOpen); $('btn-close-atlas').onclick = () => setAtlasOpen(false);
  $('btn-close-npc').onclick = () => cb.onCloseDialog?.(); el.pB.onclick = () => cb.onInteract?.();
  $('btn-continue').onclick = () => { vicDismissed = true; el.vO.classList.add('hidden'); }; $('btn-new-seed').onclick = () => cb.onNewSeed?.();
  $('btn-mute').onclick = (e) => { if (cb.onToggleMute) e.currentTarget.textContent = cb.onToggleMute() ? 'AUDIO OFF' : 'AUDIO ON'; };
  el.pr.forEach((b) => { b.onclick = () => cb.onRoutePref?.(b.getAttribute('data-route-pref')); });

  function renderNpc(dlg) {
    const h = `${dlg.npc.id}:${dlg.pickedId || ''}:${dlg.chosen.size}`; if (h === lastNH) return; lastNH = h;
    const { npc } = dlg; el.nA.textContent = npc.name.split(' ').map((w) => w[0]).join('').slice(0, 2); el.nA.className = `npc-avatar zone-${npc.zone || 'seam'}`;
    el.nN.textContent = `${npc.name} · ${npc.role}`; el.nG.textContent = dlg.pickedId ? 'DIRECTIVE UPDATED ✓' : npc.questTag; el.nL.textContent = `"${dlg.text}"`; el.nO.innerHTML = '';
    npc.options.forEach((opt, i) => {
      const done = dlg.chosen.has(`${npc.id}:${opt.id}`), btn = document.createElement('button'); btn.type = 'button'; btn.className = `npc-opt${done ? ' picked' : ''}`;
      btn.innerHTML = `<span class="npc-opt-key">${i + 1}</span><span class="npc-opt-label">${opt.label}</span><span class="npc-opt-tag">${done ? 'DONE ✓' : opt.tag}</span>`;
      btn.onclick = () => cb.onSelectDialogOption?.(i); el.nO.appendChild(btn);
    });
  }

  function update(state, sum, prompt, camYaw, mapRenderer, lib = 0) {
    if (el.lb) { const deg = Math.round((lib / 48) * 18); el.lb.textContent = `SUN SHIFT ${deg > 0 ? `+${deg}` : deg}° [Z/C]`; }
    el.qT.textContent = sum.completed ? 'MERIDIAN SURVEY COMPLETE' : sum.calibrated >= 5 ? 'FINAL: CONVERGENCE GATE' : `TASK · ${sum.activeTarget.questTitle.toUpperCase()}`;
    el.qTg.textContent = sum.activeTarget.name; el.qD.textContent = `${sum.distanceToTarget}m`; el.rC.textContent = `${sum.calibrated} / 5 RELAYS`;
    el.ds.textContent = `SHRINES ${sum.shrinesFound}/${sum.totalShrines} · SHARDS ${sum.shardsFound}/${sum.totalShards} · QUESTS ${sum.sideQuestsCount}/3`;
    el.rD.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="relay-pip${i < sum.calibrated ? ' lit' : ''}"></span>`).join('');
    const z = state.thermal.zone, m = state.mode;
    el.bm.textContent = z === 'sun' ? 'SUNWARD TERRACES' : z === 'night' ? 'AURORA GLACIER' : 'TWILIGHT SEAM'; el.bm.className = `biome-pill zone-${z}`;
    el.md.textContent = m === 'rover' ? 'SAIL-ROVER' : m === 'glider' ? 'THERMAL GLIDER' : 'ON FOOT'; el.md.className = `mode-badge ${m}`;
    el.sp.textContent = m === 'glider' ? `${Math.round(state.player.speed * 2)} KM/H · ALT ${Math.max(0, Math.round(state.player.y))}m` : `${Math.round(m === 'rover' ? Math.abs(state.rover.speed) * 1.95 : state.player.speed * 2.2)} KM/H`;
    el.tb.style.width = `${Math.max(0, Math.min(100, Math.round((state.rover.turbo / state.upgrades.turboCapacity) * 100)))}%`;
    el.tN.style.left = `${(50 + (state.thermal.value / 100) * 48).toFixed(1)}%`;
    const [tl, tc] = state.thermal.inUpdraft ? ['UPDRAFT LIFT · GAINING ALTITUDE', 'overdrive'] : state.thermal.overdriveTimer > 0 ? [`SEAM OVERDRIVE · ${state.thermal.overdriveTimer.toFixed(1)}s`, 'overdrive']
      : state.thermal.value < -25 ? [`SOLAR CHARGE ${Math.round(-state.thermal.value)}%`, 'sun'] : state.thermal.value > 25 ? [`FROST CHARGE ${Math.round(state.thermal.value)}%`, 'night'] : ['SUN ◄─ SEAM BOOST ─► FROST', 'seam'];
    el.tL.textContent = tl; el.tL.className = `thermal-label ${tc}`;

    const showNpc = Boolean(sum.npcDialog && !atlasOpen && !sum.completed);
    el.nB.classList.toggle('hidden', !showNpc); if (showNpc) renderNpc(sum.npcDialog); else lastNH = '';
    const showP = Boolean(prompt && !atlasOpen && !showNpc && !sum.completed);
    el.pB.classList.toggle('hidden', !showP); if (showP) { el.pK.textContent = prompt.key; el.pX.textContent = prompt.label; }
    const showT = Boolean(sum.toastTimer > 0 && sum.toastText && !sum.completed);
    el.ts.classList.toggle('hidden', !showT); if (showT) { el.ts.textContent = sum.toastText; el.ts.style.borderColor = sum.toastColor; }

    const pos = m === 'rover' ? state.rover : state.player, look = Math.atan2(-Math.sin(camYaw), Math.cos(camYaw)), fov = 1.45, out = [], pins = [], pl = [];
    [['N', 0, 1], ['NE', 0.785], ['E', 1.571], ['SE', 2.356], ['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]].forEach(([l, a, n]) => { const d = wrap(a - look); if (Math.abs(d) <= fov * 0.5) out.push(`<span class="compass-cardinal${n ? ' north' : ''}" style="left:${(50 + (d / fov) * 100).toFixed(1)}%">${l}</span>`); });
    for (const lm of worldData.landmarks) if (lm.id !== 'outpost') { const d = wrap(Math.atan2(lm.x - pos.x, -(lm.z - pos.z)) - look); if (Math.abs(d) <= fov * 0.48) pins.push({ lm, pct: 50 + (d / fov) * 100, act: sum.activeTarget?.id === lm.id, dist: Math.hypot(lm.x - pos.x, lm.z - pos.z) }); }
    pins.sort((a, b) => (b.act - a.act) || (a.dist - b.dist)).forEach((p) => { if (!pl.some((x) => Math.abs(x - p.pct) < 17) || p.act) { pl.push(p.pct); out.push(`<span class="compass-pin${p.act ? ' active' : ''}" style="left:${p.pct.toFixed(1)}%;--pin-color:${p.lm.calibrated ? '#56f59a' : p.lm.color}">${p.act ? '◆' : '●'} ${p.lm.shortName}</span>`); } });
    el.cp.innerHTML = out.join('');

    if (atlasOpen) {
      const h = `${sum.activeTarget.id}:${sum.calibrated}:${sum.routePreference}`;
      if (h !== lastH) {
        lastH = h; el.aL.innerHTML = '';
        for (const lm of worldData.landmarks) if (lm.id !== 'outpost') {
          const b = document.createElement('button'); b.type = 'button'; b.className = `atlas-item${sum.activeTarget.id === lm.id ? ' active' : ''}${lm.calibrated ? ' done' : ''}`;
          b.innerHTML = `<div class="atlas-item-top"><span class="atlas-dot" style="background:${lm.calibrated ? '#56f59a' : lm.color}"></span><span class="atlas-item-name">${lm.name}</span><span class="atlas-item-status">${lm.isFinalGate ? (sum.calibrated >= 5 ? 'READY' : `${sum.calibrated}/5`) : lm.calibrated ? 'CALIBRATED ✓' : 'UNSYNCED'}</span></div><div class="atlas-item-sub">${lm.zone.toUpperCase()} · ${lm.rewardText}</div>`;
          b.onclick = () => cb.onSelectLandmark?.(lm.id); el.aL.appendChild(b);
        }
        el.pr.forEach((b) => b.classList.toggle('active', b.getAttribute('data-route-pref') === sum.routePreference));
      }
      el.aI.textContent = `ROUTE → ${sum.activeTarget.shortName} · ${Math.round(sum.route ? sum.route.totalDistance : sum.distanceToTarget)}m (${sum.routePreference.toUpperCase()})`;
      el.aS.textContent = `WORLD SEED #${worldData.seed}`; el.aC.textContent = worldData.connectivity.connected ? `GRAPH VERIFIED: ${worldData.connectivity.totalNodes} NODES / ${worldData.connectivity.edgeCount} ROADS` : 'GRAPH CHECK FAILED';
    }
    const showV = Boolean(sum.completed && !vicDismissed); el.vO.classList.toggle('hidden', !showV);
    if (showV) {
      el.vT.textContent = fmt(sum.completionTime ?? sum.elapsedTime); el.vF.textContent = `${Math.round(state.stats.footDist)}m`; el.vR.textContent = `${Math.round(state.stats.roverDist)}m`; el.vG.textContent = `${Math.round(state.stats.gliderDist)}m`;
      el.vD.textContent = `${sum.shrinesFound}/${sum.totalShrines} Shrines · ${sum.shardsFound}/${sum.totalShards} Shards · ${sum.ventsRidden}/${sum.totalVents} Vents`; el.vS.textContent = `SEED #${worldData.seed}`;
      mapRenderer?.renderAtlasTo(el.vA, state, sum, true);
    }
  }
  return { update, setAtlasOpen, isAtlasOpen: () => atlasOpen, resetVictoryDismissed() { vicDismissed = false; } };
}
