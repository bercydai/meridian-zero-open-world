// World constants, monumental landmarks, oasis lakes, sky islands, roadside villages/towers/lighthouses & branching NPCs.
export const WORLD_SIZE = 1400, WORLD_HALF = 700, WATER_LEVEL = 4.2, DEFAULT_SEED = 20261224;
export const PHYSICS = {
  gravity: 34, footSpeed: 15.5, footSprintSpeed: 23.5, footJumpVelocity: 15.5, roverMaxSpeed: 60, roverBoostSpeed: 88,
  roverAccel: 44, roverBrake: 58, roverTurnRate: 2.1, roverHoverHeight: 1.55, roverInteractDist: 12.2, landmarkCalibrateDist: 28,
  shardCollectDist: 8, shrineDiscoverDist: 18, npcInteractDist: 12.5, gliderForwardSpeed: 38, gliderBoostSpeed: 54,
  gliderSinkRate: 4.6, gliderUpdraftLift: 24.5, gliderTurnRate: 1.85,
};
export const THERMAL = { heatRate: 9.5, chillRate: 9.5, seamBalanceRate: 26, overdriveDuration: 6, overdriveSpeedMul: 1.28 };

const L = (id, name, shortName, zone, x, z, baseHeight, flatRadius, towerHeight, cal, order, color, questTitle, rewardText, fin) => ({ id, name, shortName, zone, x, z, baseHeight, flatRadius, towerHeight, calibratable: Boolean(cal), order, color, questTitle, rewardText, isFinalGate: Boolean(fin) });
export const LANDMARK_SPECS = [
  L('outpost', 'Meridian Outpost Village', 'OUTPOST', 'seam', 0, 248, 24.5, 36, 38, 0, 0, '#f7efd8', 'Outpost Staging Ridge', 'Home Settlement & Rover Bay'),
  L('viaduct', 'Basalt Viaduct Bridge', 'VIADUCT', 'seam', 2, 36, 18, 24, 48, 1, 1, '#ffd97a', 'Calibrate Viaduct Relay', 'Unlocks Seam Overdrive +25%'),
  L('conservatory', 'Amber Conservatory Dome', 'AMBER DOME', 'sun', -192, 24, 23.5, 34, 62, 1, 2, '#ff9d3b', 'Calibrate Amber Dome', 'Unlocks Solar Heat Shield'),
  L('prism_arch', 'Glacier Prism Arch', 'PRISM ARCH', 'night', 196, 16, 19, 32, 68, 1, 3, '#4defff', 'Calibrate Prism Arch', 'Unlocks Cryo Stabilizer'),
  L('helio_tower', 'Helio Mirror Tower', 'HELIO SPIRE', 'sun', -188, -228, 31, 36, 102, 1, 4, '#ffbe3d', 'Calibrate Helio Spire', 'Unlocks Dual-Core Turbo'),
  L('zenith_dish', 'Zenith Radio Dish', 'ZENITH DISH', 'night', 204, -236, 33, 36, 88, 1, 5, '#57d4ff', 'Calibrate Zenith Array', 'Unlocks Meridian Convergence'),
  L('convergence', 'Convergence Gate', 'CONVERGENCE', 'seam', 0, -386, 28, 42, 122, 0, 6, '#fff2b2', 'Activate Convergence Gate', 'Final Survey Monument', 1),
];

export const OASIS_LAKES = [
  { id: 'twilight_oasis', x: -78, z: 138, rx: 48, rz: 44, depth: 19, kind: 'oasis' }, { id: 'rift_lake', x: 78, z: 106, rx: 52, rz: 46, depth: 18, kind: 'lake' },
  { id: 'mirror_lake', x: -64, z: -96, rx: 54, rz: 48, depth: 16, kind: 'oasis' }, { id: 'glacier_lake', x: 132, z: -88, rx: 62, rz: 54, depth: 17, kind: 'lake' },
];
export const SKY_ISLANDS = [
  { x: -78, y: 70, z: 82, r: 14, zone: 'sun', hasWaterfall: 1 }, { x: 96, y: 74, z: 72, r: 14.5, zone: 'night', hasWaterfall: 1 },
  { x: -108, y: 82, z: -42, r: 17, zone: 'sun', hasWaterfall: 1 }, { x: 108, y: 84, z: -52, r: 16.5, zone: 'night', hasWaterfall: 1 },
  { x: -88, y: 94, z: -186, r: 15, zone: 'sun', hasWaterfall: 0 }, { x: 92, y: 96, z: -196, r: 15.5, zone: 'night', hasWaterfall: 0 },
];
export const VILLAGES = [{ id: 'oasis_hamlet', x: -96, z: 156, zone: 'sun' }, { id: 'frostpine_village', x: 104, z: 138, zone: 'night' }, { id: 'basin_hamlet', x: -28, z: -146, zone: 'seam' }];
export const WATCHTOWERS = [{ x: 26, z: 154, zone: 'night' }, { x: -124, z: 120, zone: 'sun' }, { x: 126, z: 108, zone: 'night' }, { x: 24, z: -56, zone: 'seam' }];
export const LIGHTHOUSES = [{ x: -42, z: 156, zone: 'sun', h: 31 }, { x: 48, z: 144, zone: 'night', h: 31 }, { x: -136, z: -22, zone: 'sun', h: 34 }, { x: 144, z: -28, zone: 'night', h: 34 }];
export const THERMAL_VENTS = [
  { id: 'vent_1', name: 'South Sunstream', x: -58, z: 118, zone: 'sun', radius: 18, topHeight: 74 }, { id: 'vent_2', name: 'Rift Seam Updraft', x: 52, z: 92, zone: 'night', radius: 18, topHeight: 76 },
  { id: 'vent_3', name: 'Conservatory Thermal', x: -146, z: -34, zone: 'sun', radius: 20, topHeight: 84 }, { id: 'vent_4', name: 'Aurora Vortex', x: 158, z: -46, zone: 'night', radius: 20, topHeight: 86 },
  { id: 'vent_5', name: 'Helio Spiral Column', x: -125, z: -184, zone: 'sun', radius: 20, topHeight: 92 }, { id: 'vent_6', name: 'Zenith Polar Gale', x: 132, z: -192, zone: 'night', radius: 20, topHeight: 92 },
];

const O = (id, label, tag, reply, action, extra = {}) => ({ id, label, tag, reply, action, ...extra });
export const NPC_SPECS = [
  { id: 'npc_solis', name: 'Dr. Solis', role: 'Survey Lead', zone: 'seam', x: -10.2, z: 219.5, yaw: 0.68, coatColor: 0x26658c, hatColor: 0xe8a83e, questTag: 'MAIN & SIDE QUEST',
    greeting: 'The terminator fissure is surging along the meridian! Cross the 5-Arch Viaduct, scout the Oasis & Frost Lighthouses, and calibrate all 5 horizon relays.',
    options: [
      O('accept_survey', 'Accept Directive: Scout Oasis & Calibrate Viaduct Relay', '+SEAM OVERDRIVE', 'Route locked to Basalt Viaduct! Seam Overdrive supercharged — follow the glowing fissure north.', 'overdrive', { target: 'viaduct', sideQuest: 'Scout Oasis & Calibrate Viaduct' }),
      O('ask_fissure', 'Ask about the Glowing Fissure & Floating Sky Islands', 'LORE · SKY ISLES', 'Solar heat meets glacial frost right beneath our boots, lifting monolith islands skyward. Catch a Thermal Vent [G] to soar beside them!', 'lore', { target: 'conservatory' }),
      O('shift_sun', 'Calibrate Planetary Libration (+6° Sun Shift) & Set Out', 'SHIFT SEAM', 'Libration rings engaged! Watch the glowing seam crack and golden sunlight sweep east across the frost.', 'libration', { delta: 14 }),
    ] },
  { id: 'npc_kael', name: 'Kael', role: 'Rover Mechanic', zone: 'night', x: 13.8, z: 224.5, yaw: -0.92, coatColor: 0xc95a2b, hatColor: 0x3b4d6b, questTag: 'ROVER TUNING',
    greeting: 'Strider Sail-Rover is fueled and hovering! Drive across the twilight fissure to trigger automatic Seam Overdrive boosts.',
    options: [
      O('turbo_tune', 'Install Dual-Pole Turbo Tune-Up', '+140 TURBO', 'Turbo manifold expanded to 140%! Hop in with [E] and hit [Shift] across the Viaduct bridge.', 'turbo'),
      O('route_prism', 'Plot Scenic Frostpine Village & Prism Arch Route', 'ROUTE: PRISM', 'Marked the Nightward frost-forest highway past Frostpine Village and the Ice-Towers.', 'route', { target: 'prism_arch' }),
      O('close', 'Thanks Kael — heading to the Rover now', 'DEPART', 'Safe skies, Explorer!', 'close'),
    ] },
  { id: 'npc_mira', name: 'Mira', role: 'Oasis Botanist', zone: 'sun', x: -91, z: 152, yaw: 0.52, coatColor: 0x2d8a68, hatColor: 0xf4c453, questTag: 'OASIS RESEARCH',
    greeting: 'Welcome to Oasis Hamlet! Desert foxes drink beside the emerald pools here, right below the sandstone rock-pillar arrays.',
    options: [
      O('oasis_quest', 'Accept Botanical Survey: Map Amber Dome Canopy', '+HEAT SHIELD', 'Solar Heat Shield fitted! Follow the golden trail west through the rock pillars.', 'heatshield', { target: 'conservatory', sideQuest: 'Map Amber Dome Canopy' }),
      O('ask_fauna', 'Ask about the Desert Foxes & Soaring Sun-Hawks', 'WILDLIFE', 'Sun-hawks ride the canyon thermals above the palms while fennec foxes patrol the warm oasis banks.', 'lore'),
      O('close', 'I will report back after checking the Dome', 'DEPART', 'May the warm breeze guide you!', 'close'),
    ] },
  { id: 'npc_bram', name: 'Bram', role: 'Lighthouse Keeper', zone: 'night', x: 96, z: 134, yaw: -0.62, coatColor: 0x2b5f8a, hatColor: 0x62f2ff, questTag: 'BEACON WATCH',
    greeting: 'Our rotating lighthouse beams cut straight through the aurora snow-pines. Watch for snow-hares darting past the Rift Lake!',
    options: [
      O('cryo_kit', 'Request Cryo Stabilizer for the Glacier Ice-Towers', '+CRYO SHIELD', 'Cryo Stabilizer installed! Explore the Snowfield Ice-Towers and Zenith Dish without chill.', 'cryoshield', { target: 'prism_arch', sideQuest: 'Chart Glacier Ice-Towers' }),
      O('shift_frost', 'Shift Libration West (-6° Aurora Drift)', 'SHIFT FROST', 'Aurora curtains advancing westward across the canyon!', 'libration', { delta: -14 }),
      O('close', 'Keep the beacon burning, Bram', 'DEPART', 'Always lit for travelers!', 'close'),
    ] },
  { id: 'npc_nora', name: 'Nora', role: 'Glider Scout', zone: 'seam', x: -14.5, z: 102, yaw: 0.45, coatColor: 0x2a7d6f, hatColor: 0xffc857, questTag: 'GLIDER FLIGHT',
    greeting: 'Press [G] near the canyon updraft rings to soar past the Floating Sky Islands and cascading waterfalls!',
    options: [O('glider_boost', 'Charge Thermal Wings for Sky-Island Ascent', '+OVERDRIVE', 'Thermal sails charged! Ride the South Sunstream ring right ahead.', 'overdrive', { target: 'helio_tower' }), O('close', 'See you in the clouds!', 'DEPART', 'Catch the updrafts!', 'close')] },
];

export const ROAD_NODES = [
  ['outpost', 0, 248, 'outpost'], ['south_fork', 0, 162], ['sun_pass', -138, 148], ['night_pass', 142, 140], ['viaduct_south', 2, 96],
  ['viaduct', 2, 36, 'viaduct', 1], ['viaduct_north', 0, -32], ['conservatory', -192, 24, 'conservatory'], ['prism_arch', 196, 16, 'prism_arch'],
  ['sun_canyon', -260, -102], ['night_ridge', 256, -110], ['seam_basin', -4, -146], ['helio_tower', -188, -228, 'helio_tower'],
  ['zenith_dish', 204, -236, 'zenith_dish'], ['north_gate_approach', 0, -286], ['convergence', 0, -386, 'convergence'],
].map(([id, x, z, landmarkId, isBridge]) => ({ id, x, z, ...(landmarkId ? { landmarkId } : {}), ...(isBridge ? { isBridge: true } : {}) }));

export const ROAD_EDGES = [
  ['outpost', 'south_fork', 'seam'], ['south_fork', 'viaduct_south', 'seam'], ['south_fork', 'sun_pass', 'sun'], ['south_fork', 'night_pass', 'night'],
  ['viaduct_south', 'viaduct', 'bridge'], ['viaduct', 'viaduct_north', 'bridge'], ['sun_pass', 'conservatory', 'sun'], ['night_pass', 'prism_arch', 'night'],
  ['conservatory', 'viaduct_south', 'sun'], ['prism_arch', 'viaduct_south', 'night'], ['conservatory', 'sun_canyon', 'sun'], ['prism_arch', 'night_ridge', 'night'],
  ['viaduct_north', 'seam_basin', 'seam'], ['viaduct_north', 'conservatory', 'sun'], ['viaduct_north', 'prism_arch', 'night'], ['sun_canyon', 'helio_tower', 'sun'],
  ['night_ridge', 'zenith_dish', 'night'], ['seam_basin', 'helio_tower', 'sun'], ['seam_basin', 'zenith_dish', 'night'], ['seam_basin', 'north_gate_approach', 'seam'],
  ['helio_tower', 'north_gate_approach', 'sun'], ['zenith_dish', 'north_gate_approach', 'night'], ['north_gate_approach', 'convergence', 'seam'],
].map(([a, b, kind]) => ({ a, b, kind }));
