// Expedition HUD, live ETA 3-route selector, NPC dialogue, 1:5000 Atlas Workshop, Badges & Victory.
import { WORKSHOP_UPGRADES } from './config.js';

const fmt = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0')}`;
const eta = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const wrap = (a) => { const r = (a + Math.PI) % (Math.PI * 2); return (r < 0 ? r + Math.PI * 2 : r) - Math.PI; };
const $ = (id) => document.getElementById(id), txt = (id, v) => { $(id).textContent = v; }, tog = (id, h) => $(id).classList.toggle('hidden', h);

export function createHudController(wd, cb) {
  const rP = [...document.querySelectorAll('[data-hud-route]')], pf = [...document.querySelectorAll('[data-route-pref]')];
  let atlas = false, vOff = false, lA = '', lN = '';
  const setAtlasOpen = (o) => { atlas = Boolean(o); tog('atlas-overlay', !atlas); tog('hud-layer', atlas); };
  const mkB = (cls, html, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.onclick = fn; return b; };

  $('btn-open-atlas').onclick = () => setAtlasOpen(!atlas); $('btn-close-atlas').onclick = () => setAtlasOpen(false);
  $('btn-close-npc').onclick = () => cb.onCloseDialog?.(); $('interact-prompt').onclick = () => cb.onInteract?.();
  $('btn-continue').onclick = () => { vOff = true; tog('victory-overlay', true); tog('hud-layer', false); };
  $('btn-new-seed').onclick = () => cb.onNewSeed?.();
  $('btn-mute').onclick = (e) => { if (cb.onToggleMute) e.currentTarget.textContent = cb.onToggleMute() ? 'AUDIO OFF' : 'AUDIO ON'; };
  pf.forEach((b) => { b.onclick = () => cb.onRoutePref?.(b.dataset.routePref); });
  rP.forEach((b) => { b.onclick = () => cb.onRoutePref?.(b.dataset.hudRoute); });

  function renderNpc(dlg) {
    const h = `${dlg.npc.id}:${dlg.pickedId || ''}:${dlg.chosen.size}`; if (h === lN) return;
    lN = h; const { npc } = dlg, av = $('npc-avatar');
    av.textContent = npc.name.split(' ').map((w) => w[0]).join('').slice(0, 2); av.className = `npc-avatar zone-${npc.zone || 'seam'}`;
    txt('npc-name', `${npc.name} · ${npc.role}`); txt('npc-tag', dlg.pickedId ? 'DIRECTIVE UPDATED ✓' : npc.questTag); txt('npc-line', `"${dlg.text}"`);
    const list = $('npc-options'); list.innerHTML = '';
    npc.options.forEach((o, i) => { const dn = dlg.chosen.has(`${npc.id}:${o.id}`); list.appendChild(mkB(`npc-opt${dn ? ' picked' : ''}`, `<span class="npc-opt-key">${i + 1}</span><span class="npc-opt-label">${o.label}</span><span class="npc-opt-tag">${dn ? 'DONE ✓' : o.tag}</span>`, () => cb.onSelectDialogOption?.(i))); });
  }

  function compass(st, yaw, sum) {
    const pos = st.mode === 'rover' ? st.rover : st.player, lk = Math.atan2(-Math.sin(yaw), Math.cos(yaw)), fov = 1.45, out = [], pins = [], pl = [];
    for (const lm of wd.landmarks) { if (lm.id === 'outpost') continue; const d = wrap(Math.atan2(lm.x - pos.x, -(lm.z - pos.z)) - lk); if (Math.abs(d) <= fov * 0.4) pins.push({ lm, pct: 50 + (d / fov) * 100, act: sum.activeTarget?.id === lm.id, dist: Math.hypot(lm.x - pos.x, lm.z - pos.z) }); }
    pins.sort((a, b) => (b.act - a.act) || (a.dist - b.dist)).forEach((p) => { if (pl.some((x) => Math.abs(x - p.pct) < 20) && !p.act) return; pl.push(p.pct); out.push(`<span class="compass-pin${p.act ? ' active' : ''}" style="left:${p.pct.toFixed(1)}%;--pin-color:${p.lm.calibrated ? '#56f59a' : p.lm.color}">${p.act ? '◆' : '●'} ${p.lm.shortName}</span>`); });
    [['N', 0, 1], ['NE', 0.785], ['E', 1.571], ['SE', 2.356], ['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]].forEach(([l, a, n]) => { const d = wrap(a - lk), pct = 50 + (d / fov) * 100; if (Math.abs(d) <= fov * 0.44 && !pl.some((x) => Math.abs(x - pct) < 11)) out.push(`<span class="compass-cardinal${n ? ' north' : ''}" style="left:${pct.toFixed(1)}%">${l}</span>`); });
    $('compass-track').innerHTML = out.join('');
  }

  function update(st, sum, prompt, yaw, mapR, lib = 0, sSt = 'balanced') {
    const deg = Math.round((lib / 48) * 18), lp = $('libration-pill');
    lp.textContent = sSt === 'frozen' ? `SUN SHIFT ${deg}° · ICE-BRIDGE` : sSt === 'solar_surge' ? `SUN SHIFT +${deg}° · SOLAR SURGE` : `SUN SHIFT ${deg > 0 ? `+${deg}` : deg}° [Z/C]`;
    lp.className = `libration-pill${sSt === 'frozen' ? ' frozen' : sSt === 'solar_surge' ? ' surge' : ''}`;
    txt('quest-title', sum.completed ? 'MERIDIAN SURVEY COMPLETE' : sum.calibrated >= 5 ? 'FINAL · CONVERGENCE GATE' : `EXPEDITION · ${sum.activeTarget.questTitle.toUpperCase()}`);
    txt('quest-target', sum.activeTarget.name); txt('quest-dist', `${sum.distanceToTarget}m`); txt('relay-count', `${sum.calibrated} / 5 RELAYS`);
    txt('discovery-stat', `DISTRICTS ${sum.districtsFound}/${sum.totalDistricts} · TASKS ${sum.tasksDone}/${sum.totalTasks} · SHARDS ${sum.shardsFound}/${sum.totalShards}`);
    $('relay-dots').innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="relay-pip${i < sum.calibrated ? ' lit' : ''}"></span>`).join('');
    if (sum.routeOptions) rP.forEach((b) => { const p = b.dataset.hudRoute, ro = sum.routeOptions[p], el = b.querySelector('.rt-dist'); if (el && ro) el.textContent = `${eta(ro.etaSec)} · ${Math.round(ro.totalDistance)}m`; b.classList.toggle('active', p === sum.routePreference); });

    const z = st.thermal.zone, m = st.mode, bp = $('biome-pill'), mb = $('mode-badge');
    bp.textContent = (sum.currentDistrict?.name || 'TWILIGHT SEAM').toUpperCase(); bp.className = `biome-pill zone-${z}`;
    mb.textContent = m === 'rover' ? 'SAIL-ROVER' : m === 'glider' ? 'THERMAL GLIDER' : 'ON FOOT'; mb.className = `mode-badge ${m}`;
    txt('speed-val', m === 'glider' ? `${Math.round(st.player.speed * 2)} KM/H · ALT ${Math.max(0, Math.round(st.player.y))}m` : `${Math.round(m === 'rover' ? Math.abs(st.rover.speed) * 1.95 : st.player.speed * 2.2)} KM/H`);
    $('turbo-fill').style.width = `${Math.max(0, Math.min(100, Math.round((st.rover.turbo / st.upgrades.turboCapacity) * 100)))}%`;
    $('thermal-needle').style.left = `${(50 + (st.thermal.value / 100) * 48).toFixed(1)}%`;
    const [tT, tC] = st.thermal.inUpdraft ? ['UPDRAFT LIFT · ASCENDING', 'overdrive'] : st.thermal.overdriveTimer > 0 ? [`SEAM OVERDRIVE · ${st.thermal.overdriveTimer.toFixed(1)}s`, 'overdrive'] : st.thermal.value < -25 ? [`SOLAR CHARGE ${Math.round(-st.thermal.value)}%`, 'sun'] : st.thermal.value > 25 ? [`FROST CHARGE ${Math.round(st.thermal.value)}%`, 'night'] : ['SUN ◄─ SEAM BOOST ─► FROST', 'seam'];
    const tl = $('thermal-label'); tl.textContent = tT; tl.className = `thermal-label ${tC}`;

    const sN = Boolean(sum.npcDialog && !atlas && !sum.completed); tog('npc-dialogue', !sN); if (sN) renderNpc(sum.npcDialog); else lN = '';
    const sP = Boolean(prompt && !atlas && !sN && !sum.completed); tog('interact-prompt', !sP); if (sP) { txt('interact-key', prompt.key); txt('interact-text', prompt.label); }
    const sT = Boolean(sum.toastTimer > 0 && sum.toastText && !atlas && !sum.completed), tb = $('toast-banner'); tb.classList.toggle('hidden', !sT); if (sT) { tb.textContent = sum.toastText; tb.style.borderColor = sum.toastColor; }
    compass(st, yaw, sum);

    if (atlas) {
      const h = `${sum.activeTarget.id}:${sum.calibrated}:${sum.routePreference}:${sum.shardsAvailable}:${st.boughtUpgrades.size}:${sum.districtsFound}:${sum.tasksDone}:${sum.badgesEarned}:${sSt}`;
      if (h !== lA) {
        lA = h; const ls = $('atlas-landmark-list'), sp = $('atlas-workshop'); ls.innerHTML = sp.innerHTML = '';
        for (const lm of wd.landmarks) if (lm.id !== 'outpost') ls.appendChild(mkB(`atlas-item${sum.activeTarget.id === lm.id ? ' active' : ''}${lm.calibrated ? ' done' : ''}`, `<div class="atlas-item-top"><span class="atlas-dot" style="background:${lm.calibrated ? '#56f59a' : lm.color}"></span><span class="atlas-item-name">${lm.name}</span><span class="atlas-item-status">${lm.isFinalGate ? (sum.calibrated >= 5 ? 'READY' : `${sum.calibrated}/5`) : lm.calibrated ? 'SYNCED ✓' : 'RELAY'}</span></div>`, () => cb.onSelectLandmark?.(lm.id)));
        for (const u of WORKSHOP_UPGRADES) { const ow = st.boughtUpgrades.has(u.id), ok = !ow && sum.shardsAvailable >= u.cost; sp.appendChild(mkB(`shop-item${ow ? ' owned' : ok ? ' ready' : ''}`, `<div class="shop-top"><span class="shop-name">${u.name}</span><span class="shop-cost">${ow ? 'INSTALLED ✓' : `${u.cost}◆`}</span></div><div class="shop-desc">${u.desc}</div>`, () => cb.onBuyUpgrade?.(u.id))); }
        $('atlas-badges').innerHTML = sum.badges.map((bg) => `<span class="badge-pill${bg.earned ? ' earned' : ''}">${bg.earned ? '★ ' : '○ '}${bg.name}</span>`).join('');
        pf.forEach((b) => b.classList.toggle('active', b.dataset.routePref === sum.routePreference));
      }
      txt('atlas-route-info', `ROUTE → ${sum.activeTarget.shortName} · ${eta(sum.route?.etaSec || 12)} · ${Math.round(sum.route?.totalDistance || sum.distanceToTarget)}m (${sum.routePreference.toUpperCase()})`);
      txt('atlas-seed', `1:5000 ATLAS · ${sum.districtsFound}/${sum.totalDistricts} DISTRICTS · ${sum.totalNamedSites} SITES · ${sum.shardsAvailable}◆ SHARDS · ${st.weather.label}`);
      txt('atlas-connectivity', `CONTRACTS ${sum.tasksDone}/${sum.totalTasks} · BADGES ${sum.badgesEarned}/${sum.totalBadges} · GRAPH ${wd.connectivity.totalNodes}N/${wd.connectivity.edgeCount}E`);
    }

    const sV = Boolean(sum.completed && !vOff); tog('victory-overlay', !sV);
    if (sV) {
      txt('vic-time', fmt(sum.completionTime ?? sum.elapsedTime)); txt('vic-foot', `${Math.round(st.stats.footDist)}m`); txt('vic-rover', `${Math.round(st.stats.roverDist)}m`); txt('vic-glider', `${Math.round(st.stats.gliderDist)}m`);
      txt('vic-discover', `${sum.districtsFound}/6 Districts · ${sum.shrinesFound}/${sum.totalShrines} Shrines · ${sum.shardsFound}/${sum.totalShards} Shards · ${sum.badgesEarned}/${sum.totalBadges} Badges`);
      txt('vic-seed', `SEED #${wd.seed}`); mapR?.renderAtlasTo($('victory-atlas-canvas'), st, sum, true);
    }
  }
  return { update, setAtlasOpen, isAtlasOpen: () => atlas, resetVictoryDismissed() { vOff = false; } };
}
