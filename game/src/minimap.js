// Synchronized real-time dual-biome contour minimap & interactive full-world route-planning Atlas.
// Samples the exact terrain.js elevation and seamX function so the map matches the 3D world 1:1.

import { ROAD_EDGES, ROAD_NODES, WATER_LEVEL, WORLD_HALF, WORLD_SIZE } from './config.js';

export function createMapRenderer(terrain, worldData, minimapCanvas, atlasCanvas, onSelectLandmark) {
  const miniCtx = minimapCanvas.getContext('2d');
  const atlasCtx = atlasCanvas.getContext('2d');
  const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));

  // Pre-bake a crisp 300x300 dual-biome topographic relief + contour-line texture directly from terrain.js.
  const bakeSize = 300;
  const bakeCanvas = document.createElement('canvas');
  bakeCanvas.width = bakeSize;
  bakeCanvas.height = bakeSize;
  const bCtx = bakeCanvas.getContext('2d');
  const imgData = bCtx.createImageData(bakeSize, bakeSize);
  const data = imgData.data;

  for (let py = 0; py < bakeSize; py++) {
    const wz = ((py / (bakeSize - 1)) - 0.5) * WORLD_SIZE;
    for (let px = 0; px < bakeSize; px++) {
      const wx = ((px / (bakeSize - 1)) - 0.5) * WORLD_SIZE;
      const h = terrain.groundHeight(wx, wz);
      const idx = (py * bakeSize + px) * 4;

      if (h < WATER_LEVEL) {
        const isSun = wx < terrain.seamX(wz);
        data[idx] = isSun ? 186 : 24;
        data[idx + 1] = isSun ? 104 : 112;
        data[idx + 2] = isSun ? 46 : 158;
        data[idx + 3] = 255;
      } else {
        const [r, g, b] = terrain.terrainColor(wx, wz, h, 0.14);
        // Subtle topographic contour lines every 6 meters for genuine cartographic polish.
        const contour = Math.abs(((h % 6) + 6) % 6 - 3) > 2.74 ? 0.78 : 1.0;
        data[idx] = Math.min(255, Math.round(r * 255 * contour));
        data[idx + 1] = Math.min(255, Math.round(g * 255 * contour));
        data[idx + 2] = Math.min(255, Math.round(b * 255 * contour));
        data[idx + 3] = 255;
      }
    }
  }
  bCtx.putImageData(imgData, 0, 0);

  // Paint the glowing terminator seam meridian curve and road network onto the baked map.
  const worldToBake = (wx, wz) => [
    ((wx + WORLD_HALF) / WORLD_SIZE) * bakeSize,
    ((wz + WORLD_HALF) / WORLD_SIZE) * bakeSize,
  ];

  // Subtle road network lines.
  bCtx.save();
  bCtx.lineCap = 'round';
  for (const edge of ROAD_EDGES) {
    const a = nodeMap.get(edge.a);
    const b = nodeMap.get(edge.b);
    const [ax, ay] = worldToBake(a.x, a.z);
    const [bx, by] = worldToBake(b.x, b.z);
    bCtx.strokeStyle = edge.kind === 'bridge' ? 'rgba(255, 224, 130, 0.92)' : 'rgba(230, 236, 248, 0.42)';
    bCtx.lineWidth = edge.kind === 'bridge' ? 3.2 : 1.9;
    bCtx.beginPath();
    bCtx.moveTo(ax, ay);
    bCtx.lineTo(bx, by);
    bCtx.stroke();
  }

  // Terminator seam dashed glowing line.
  bCtx.strokeStyle = 'rgba(255, 246, 200, 0.78)';
  bCtx.lineWidth = 1.6;
  bCtx.setLineDash([5, 4]);
  bCtx.beginPath();
  for (let z = -WORLD_HALF; z <= WORLD_HALF; z += 20) {
    const [sx, sy] = worldToBake(terrain.seamX(z), z);
    if (z === -WORLD_HALF) bCtx.moveTo(sx, sy);
    else bCtx.lineTo(sx, sy);
  }
  bCtx.stroke();
  bCtx.restore();

  function drawLandmarkGlyph(ctx, x, y, lm, isActive, large = false) {
    const r = large ? 8.5 : 5.2;
    ctx.save();
    ctx.translate(x, y);

    if (isActive) {
      ctx.strokeStyle = '#ffe580';
      ctx.lineWidth = large ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + (large ? 5 : 3.2), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = lm.calibrated ? '#56f59a' : lm.color;
    ctx.strokeStyle = '#0c1320';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (lm.isFinalGate) {
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 1.15, 0);
      ctx.lineTo(0, r * 1.25);
      ctx.lineTo(-r * 1.15, 0);
      ctx.closePath();
    } else if (lm.id === 'outpost') {
      ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    } else {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    if (lm.calibrated && large) {
      ctx.strokeStyle = '#062014';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-3.5, 0);
      ctx.lineTo(-0.8, 3);
      ctx.lineTo(4.2, -3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayerArrow(ctx, x, y, yaw, isRover, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    // In world coords, forward is (+sin(yaw), +cos(yaw)), while on canvas +Y is south (+Z).
    const angle = Math.atan2(Math.cos(yaw), Math.sin(yaw));
    ctx.rotate(angle);
    ctx.fillStyle = isRover ? '#45f0ff' : '#ffffff';
    ctx.strokeStyle = '#09101d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(9 * scale, 0);
    ctx.lineTo(-6 * scale, -5.5 * scale);
    ctx.lineTo(-3.2 * scale, 0);
    ctx.lineTo(-6 * scale, 5.5 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Render real-time corner minimap showing surrounding 760m window centered on player.
  function renderMinimap(state, summary) {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const viewSpan = 820; // generous 820m tactical window so route + multiple landmarks are visible!
    const scale = w / viewSpan;

    const toMini = (wx, wz) => [
      w * 0.5 + (wx - pos.x) * scale,
      h * 0.5 + (wz - pos.z) * scale,
    ];

    miniCtx.clearRect(0, 0, w, h);
    miniCtx.fillStyle = '#0c1322';
    miniCtx.fillRect(0, 0, w, h);

    // Draw scaled portion of pre-baked topographic map.
    const [topLeftX, topLeftY] = toMini(-WORLD_HALF, -WORLD_HALF);
    miniCtx.drawImage(bakeCanvas, topLeftX, topLeftY, WORLD_SIZE * scale, WORLD_SIZE * scale);

    // Subtle radar grid rings.
    miniCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    miniCtx.lineWidth = 1;
    miniCtx.beginPath();
    miniCtx.arc(w * 0.5, h * 0.5, w * 0.25, 0, Math.PI * 2);
    miniCtx.arc(w * 0.5, h * 0.5, w * 0.44, 0, Math.PI * 2);
    miniCtx.stroke();

    // Draw glowing active navigation route polyline!
    if (summary.route && summary.route.samples.length > 1) {
      miniCtx.save();
      miniCtx.strokeStyle = '#ffd257';
      miniCtx.lineWidth = 3.2;
      miniCtx.lineJoin = 'round';
      miniCtx.lineCap = 'round';
      miniCtx.shadowColor = '#ffb72b';
      miniCtx.shadowBlur = 7;
      miniCtx.beginPath();
      summary.route.samples.forEach((pt, idx) => {
        const [mx, my] = toMini(pt.x, pt.z);
        if (idx === 0) miniCtx.moveTo(mx, my);
        else miniCtx.lineTo(mx, my);
      });
      miniCtx.stroke();
      miniCtx.restore();
    }

    // Draw shards & discovered shrines.
    for (const sh of worldData.shards) {
      if (sh.collected) continue;
      const [sx, sy] = toMini(sh.x, sh.z);
      if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
      miniCtx.fillStyle = sh.zone === 'sun' ? '#ffd366' : '#6cf5ff';
      miniCtx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
    }

    // Draw all landmarks (clamping active target beacon to rim if off-edge).
    for (const lm of worldData.landmarks) {
      let [lx, ly] = toMini(lm.x, lm.z);
      const isActive = summary.activeTarget && summary.activeTarget.id === lm.id;
      const inView = lx >= 8 && lx <= w - 8 && ly >= 8 && ly <= h - 8;
      if (!inView && !isActive) continue;
      if (!inView && isActive) {
        const dx = lx - w * 0.5;
        const dy = ly - h * 0.5;
        const mag = Math.hypot(dx, dy) || 1;
        lx = w * 0.5 + (dx / mag) * (w * 0.45);
        ly = h * 0.5 + (dy / mag) * (h * 0.45);
      }
      drawLandmarkGlyph(miniCtx, lx, ly, lm, isActive, false);
    }

    // Draw parked Hover-Rover icon when explorer is on foot.
    if (state.mode === 'foot') {
      const [rx, ry] = toMini(state.rover.x, state.rover.z);
      miniCtx.save();
      miniCtx.fillStyle = '#45f0ff';
      miniCtx.strokeStyle = '#09111f';
      miniCtx.lineWidth = 1.5;
      miniCtx.fillRect(rx - 4, ry - 4, 8, 8);
      miniCtx.strokeRect(rx - 4, ry - 4, 8, 8);
      miniCtx.restore();
    }

    // Draw player directional arrow in center.
    drawPlayerArrow(miniCtx, w * 0.5, h * 0.5, pos.yaw, state.mode === 'rover', 1.0);

    // Compass North indicator pill.
    miniCtx.fillStyle = 'rgba(10, 16, 28, 0.82)';
    miniCtx.fillRect(w * 0.5 - 11, 4, 22, 14);
    miniCtx.fillStyle = '#ffd978';
    miniCtx.font = 'bold 10px system-ui, sans-serif';
    miniCtx.textAlign = 'center';
    miniCtx.fillText('N', w * 0.5, 14);
  }

  // Render full interactive 1400m x 1400m tactical Atlas overlay with clickable landmarks & route preview.
  function renderAtlas(state, summary) {
    const w = atlasCanvas.width;
    const h = atlasCanvas.height;
    const pad = 16;
    const mapW = w - pad * 2;
    const mapH = h - pad * 2;
    const toAtlas = (wx, wz) => [
      pad + ((wx + WORLD_HALF) / WORLD_SIZE) * mapW,
      pad + ((wz + WORLD_HALF) / WORLD_SIZE) * mapH,
    ];

    atlasCtx.clearRect(0, 0, w, h);
    atlasCtx.fillStyle = '#0a101c';
    atlasCtx.fillRect(0, 0, w, h);
    atlasCtx.drawImage(bakeCanvas, pad, pad, mapW, mapH);

    // Biome banner pills on left/right halves with crisp dark backing for 100% legibility.
    atlasCtx.save();
    atlasCtx.font = '800 10.5px system-ui, sans-serif';
    atlasCtx.fillStyle = 'rgba(10, 16, 28, 0.86)';
    atlasCtx.fillRect(pad + 8, pad + 8, 212, 20);
    atlasCtx.fillRect(w - pad - 234, pad + 8, 226, 20);
    atlasCtx.fillStyle = '#ffd57a';
    atlasCtx.textAlign = 'left';
    atlasCtx.fillText('SUNWARD TERRACES · SOLAR HEAT', pad + 15, pad + 21.5);
    atlasCtx.fillStyle = '#7bf2ff';
    atlasCtx.textAlign = 'right';
    atlasCtx.fillText('AURORA FROST · NIGHTWARD GLACIER', w - pad - 15, pad + 21.5);
    atlasCtx.restore();

    // Subtle coordinate graticule.
    atlasCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    atlasCtx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const gx = pad + (mapW * i) / 4;
      const gy = pad + (mapH * i) / 4;
      atlasCtx.beginPath();
      atlasCtx.moveTo(gx, pad);
      atlasCtx.lineTo(gx, h - pad);
      atlasCtx.moveTo(pad, gy);
      atlasCtx.lineTo(w - pad, gy);
      atlasCtx.stroke();
    }

    // Active planned route with high-visibility glow + directional ticks.
    if (summary.route && summary.route.samples.length > 1) {
      atlasCtx.save();
      atlasCtx.strokeStyle = '#ffcf52';
      atlasCtx.lineWidth = 4.2;
      atlasCtx.lineCap = 'round';
      atlasCtx.lineJoin = 'round';
      atlasCtx.shadowColor = '#ffa62b';
      atlasCtx.shadowBlur = 10;
      atlasCtx.beginPath();
      summary.route.samples.forEach((pt, idx) => {
        const [ax, ay] = toAtlas(pt.x, pt.z);
        if (idx === 0) atlasCtx.moveTo(ax, ay);
        else atlasCtx.lineTo(ax, ay);
      });
      atlasCtx.stroke();
      atlasCtx.restore();
    }

    // Draw Shrines (hollow diamonds if undiscovered, cyan filled if discovered).
    for (const sh of worldData.shrines) {
      const [sx, sy] = toAtlas(sh.x, sh.z);
      atlasCtx.save();
      atlasCtx.translate(sx, sy);
      atlasCtx.rotate(Math.PI / 4);
      atlasCtx.fillStyle = sh.discovered ? '#63f5ff' : 'rgba(255,255,255,0.28)';
      atlasCtx.strokeStyle = '#0c1322';
      atlasCtx.lineWidth = 1.2;
      atlasCtx.fillRect(-3.5, -3.5, 7, 7);
      atlasCtx.strokeRect(-3.5, -3.5, 7, 7);
      atlasCtx.restore();
    }

    // Draw Shards.
    for (const sh of worldData.shards) {
      if (sh.collected) continue;
      const [sx, sy] = toAtlas(sh.x, sh.z);
      atlasCtx.fillStyle = sh.zone === 'sun' ? '#ffda78' : '#73f5ff';
      atlasCtx.beginPath();
      atlasCtx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      atlasCtx.fill();
    }

    // Draw all monumental landmarks with crisp legible labels.
    atlasCtx.font = '700 11px system-ui, sans-serif';
    atlasCtx.textAlign = 'center';
    for (const lm of worldData.landmarks) {
      const [lx, ly] = toAtlas(lm.x, lm.z);
      const isActive = summary.activeTarget && summary.activeTarget.id === lm.id;
      drawLandmarkGlyph(atlasCtx, lx, ly, lm, isActive, true);

      const label = lm.shortName + (lm.calibrated ? ' ✓' : '');
      const tw = atlasCtx.measureText(label).width + 10;
      const lyOff = lm.id === 'convergence' ? 22 : -15;
      atlasCtx.fillStyle = isActive ? 'rgba(255, 200, 72, 0.94)' : 'rgba(10, 17, 30, 0.84)';
      atlasCtx.fillRect(lx - tw * 0.5, ly + lyOff - 10, tw, 15);
      atlasCtx.fillStyle = isActive ? '#0a101b' : '#f2f5fb';
      atlasCtx.fillText(label, lx, ly + lyOff + 1);
    }

    // Draw Rover & Player markers.
    const [rx, ry] = toAtlas(state.rover.x, state.rover.z);
    if (state.mode === 'foot') {
      atlasCtx.fillStyle = '#45f0ff';
      atlasCtx.strokeStyle = '#0a101c';
      atlasCtx.lineWidth = 1.6;
      atlasCtx.fillRect(rx - 5, ry - 5, 10, 10);
      atlasCtx.strokeRect(rx - 5, ry - 5, 10, 10);
    }
    const pos = state.mode === 'rover' ? state.rover : state.player;
    const [px, py] = toAtlas(pos.x, pos.z);
    drawPlayerArrow(atlasCtx, px, py, pos.yaw, state.mode === 'rover', 1.25);
  }

  // Click on Atlas canvas to immediately set active 3D waypoint to nearest landmark.
  atlasCanvas.addEventListener('click', (ev) => {
    const rect = atlasCanvas.getBoundingClientRect();
    const cx = ((ev.clientX - rect.left) / rect.width) * atlasCanvas.width;
    const cy = ((ev.clientY - rect.top) / rect.height) * atlasCanvas.height;
    const pad = 16;
    const mapW = atlasCanvas.width - pad * 2;
    const mapH = atlasCanvas.height - pad * 2;
    const wx = ((cx - pad) / mapW) * WORLD_SIZE - WORLD_HALF;
    const wz = ((cy - pad) / mapH) * WORLD_SIZE - WORLD_HALF;

    let best = null;
    let bestDist = 115;
    for (const lm of worldData.landmarks) {
      const d = Math.hypot(lm.x - wx, lm.z - wz);
      if (d < bestDist) {
        bestDist = d;
        best = lm;
      }
    }
    if (best && onSelectLandmark) onSelectLandmark(best.id);
  });

  return {
    renderMinimap,
    renderAtlas,
  };
}
