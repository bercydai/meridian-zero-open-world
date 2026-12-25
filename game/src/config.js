// World constants, monumental landmarks, oasis/strait basins, sky islands, settlements & branching NPCs.

export const WORLD_SIZE = 1400;
export const WORLD_HALF = 700;
export const WATER_LEVEL = 4.5;
export const DEFAULT_SEED = 20261224;

export const PHYSICS = {
  gravity: 34, footSpeed: 15.5, footSprintSpeed: 23.5, footJumpVelocity: 15.5,
  roverMaxSpeed: 62, roverBoostSpeed: 90, roverAccel: 46, roverBrake: 58,
  roverTurnRate: 2.1, roverHoverHeight: 1.55, roverInteractDist: 13.5,
  landmarkCalibrateDist: 28, shardCollectDist: 8, shrineDiscoverDist: 18, npcInteractDist: 13,
  gliderForwardSpeed: 39, gliderBoostSpeed: 56, gliderSinkRate: 4.5, gliderUpdraftLift: 24.5, gliderTurnRate: 1.85,
};
export const THERMAL = { heatRate: 9.5, chillRate: 9.5, seamBalanceRate: 26, overdriveDuration: 6.5, overdriveSpeedMul: 1.28 };

const mkLm = (id, name, shortName, zone, x, z, baseHeight, flatRadius, towerHeight, color, questTitle, rewardText, order = 0, isFinalGate = false) =>
  ({ id, name, shortName, zone, x, z, baseHeight, flatRadius, towerHeight, calibratable: order > 0, order, isFinalGate, color, questTitle, rewardText });
const mkOpt = (id, label, tag, reply, action, extra = {}) => ({ id, label, tag, reply, action, ...extra });

export const LANDMARK_SPECS = [
  mkLm('outpost', 'Meridian Outpost Ridge', 'OUTPOST', 'seam', 0, 238, 25.5, 34, 34, '#f7efd8', 'Outpost Staging Ridge', 'Home Settlement & Rover Bay'),
  mkLm('viaduct', 'Basalt Viaduct Bridge', 'VIADUCT', 'seam', 2, 36, 18, 24, 46, '#ffd97a', 'Calibrate Viaduct Relay', 'Seam Overdrive +25%', 1),
  mkLm('conservatory', 'Amber Conservatory Dome', 'AMBER DOME', 'sun', -192, 24, 24, 34, 62, '#ff9d3b', 'Calibrate Amber Dome', 'Solar Heat Shield', 2),
  mkLm('prism_arch', 'Glacier Prism Arch', 'PRISM ARCH', 'night', 196, 16, 19.5, 32, 68, '#58e8ff', 'Calibrate Prism Arch', 'Cryo Stabilizer', 3),
  mkLm('helio_tower', 'Helio Mirror Spire', 'HELIO SPIRE', 'sun', -188, -228, 31, 36, 102, '#ffbe3d', 'Calibrate Helio Spire', 'Dual-Core Turbo', 4),
  mkLm('zenith_dish', 'Zenith Radio Dish', 'ZENITH DISH', 'night', 204, -236, 33, 36, 88, '#63d6ff', 'Calibrate Zenith Dish', 'Meridian Convergence', 5),
  mkLm('convergence', 'Convergence Gate', 'CONVERGENCE', 'seam', 0, -386, 28, 42, 122, '#fff2b2', 'Activate Convergence Gate', 'Final Survey Monument', 0, true),
];

export const OASIS_LAKES = [['twilight_oasis', -78, 126, 52, 46, 20, 'oasis'], ['rift_lake', 78, 112, 56, 48, 19, 'lake'], ['mirror_lake', -66, -96, 56, 48, 17, 'oasis'], ['glacier_lake', 132, -88, 64, 54, 18, 'lake']]
  .map(([id, x, z, rx, rz, depth, kind]) => ({ id, x, z, rx, rz, depth, kind }));

export const SKY_ISLANDS = [[-102, 86, -18, 15, 'sun', true], [104, 88, -26, 15, 'night', true], [-134, 94, -124, 17, 'sun', true], [136, 96, -132, 16.5, 'night', true], [-94, 102, -236, 15, 'sun', false], [96, 104, -242, 15.5, 'night', false]]
  .map(([x, y, z, r, zone, hasWaterfall]) => ({ x, y, z, r, zone, hasWaterfall }));

export const VILLAGES = [['oasis_hamlet', -108, 146, 'sun'], ['frostpine_village', 114, 132, 'night'], ['basin_hamlet', -34, -146, 'seam']].map(([id, x, z, zone]) => ({ id, x, z, zone }));
export const WATCHTOWERS = [[38, 148, 'night'], [-126, 106, 'sun'], [130, 96, 'night'], [28, -62, 'seam']].map(([x, z, zone]) => ({ x, z, zone }));
export const LIGHTHOUSES = [[-66, 106, 'sun', 32], [66, 100, 'night', 32], [-142, -26, 'sun', 34], [148, -32, 'night', 34]].map(([x, z, zone, h]) => ({ x, z, zone, h }));

export const THERMAL_VENTS = [['vent_1', 'South Sunstream', -62, 112, 'sun', 18, 74], ['vent_2', 'Rift Seam Updraft', 56, 90, 'night', 18, 76], ['vent_3', 'Conservatory Thermal', -146, -34, 'sun', 20, 84], ['vent_4', 'Aurora Vortex', 158, -46, 'night', 20, 86], ['vent_5', 'Helio Spiral Column', -125, -184, 'sun', 20, 92], ['vent_6', 'Zenith Polar Gale', 132, -192, 'night', 20, 92]]
  .map(([id, name, x, z, zone, radius, topHeight]) => ({ id, name, x, z, zone, radius, topHeight }));

export const NPC_SPECS = [
  {
    id: 'npc_solis', name: 'Dr. Solis', role: 'Survey Lead', zone: 'seam', x: -15.5, z: 234, yaw: 0.62, coatColor: 0x26658c, hatColor: 0xe8a83e, questTag: 'SURVEY DIRECTIVE',
    greeting: 'Three routes lead north across the planetary terminator: ride the Seam Viaduct for Overdrive, curve west via Twilight Oasis, or take the Frostpine Ridge.',
    options: [
      mkOpt('accept_survey', 'Accept Directive: Calibrate Viaduct & Oasis Relays', '+SEAM OVERDRIVE', 'Route locked to Basalt Viaduct and Overdrive charged!', 'overdrive', { target: 'viaduct', sideQuest: 'Scout Oasis & Viaduct' }),
      mkOpt('ask_fissure', 'Ask about Shifting the Terminator Seam [Z/C]', 'LORE · LIBRATION', 'Press [Z] or [C] anytime to shift planetary libration!', 'lore', { target: 'conservatory' }),
      mkOpt('shift_sun', 'Shift Planetary Libration (+6° Sunward) & Depart', 'SHIFT SEAM', 'Libration rings engaged — sunlight advancing east!', 'libration', { delta: 14 }),
    ],
  },
  {
    id: 'npc_kael', name: 'Kael', role: 'Rover Mechanic', zone: 'night', x: 16.5, z: 235, yaw: -0.78, coatColor: 0xc95a2b, hatColor: 0x3b4d6b, questTag: 'ROVER TUNING',
    greeting: 'Strider Sail-Rover is ready! Cross sun & frost for Overdrive speed.',
    options: [
      mkOpt('turbo_tune', 'Install Dual-Pole Turbo Manifold (+140%)', '+140 TURBO', 'Turbo 140%! Board with [E] and hit [Shift].', 'turbo'),
      mkOpt('route_prism', 'Plot Frostpine Village & Lighthouse Route', 'ROUTE: FROST', 'Marked Nightward ridge past Frostpine Village.', 'route', { target: 'prism_arch', pref: 'night' }),
      mkOpt('close', 'Heading to the Rover now', 'DEPART', 'Clear winds!', 'close'),
    ],
  },
  {
    id: 'npc_mira', name: 'Mira', role: 'Oasis Botanist', zone: 'sun', x: -102, z: 144, yaw: 0.52, coatColor: 0x2d8a68, hatColor: 0xf4c453, questTag: 'OASIS SURVEY',
    greeting: 'Welcome to Oasis Hamlet! Desert foxes roam beneath the rock pillars.',
    options: [
      mkOpt('oasis_quest', 'Accept Survey: Map Amber Dome Canopy', '+HEAT SHIELD', 'Solar Heat Shield installed!', 'heatshield', { target: 'conservatory', sideQuest: 'Map Amber Dome' }),
      mkOpt('ask_fauna', 'Ask about Oasis Wildlife & Sky Islands', 'WILDLIFE', 'Sun-hawks ride thermals above the palms.', 'lore'),
      mkOpt('close', 'I will report back from Amber Dome', 'DEPART', 'Safe travels!', 'close'),
    ],
  },
  {
    id: 'npc_bram', name: 'Bram', role: 'Lighthouse Keeper', zone: 'night', x: 106, z: 128, yaw: -0.62, coatColor: 0x2b5f8a, hatColor: 0x62f2ff, questTag: 'BEACON WATCH',
    greeting: 'Our lighthouse sweeps Rift Lake and the snow-pines!',
    options: [
      mkOpt('cryo_kit', 'Request Cryo Stabilizer for Ice-Towers', '+CRYO SHIELD', 'Cryo Stabilizer installed!', 'cryoshield', { target: 'prism_arch', sideQuest: 'Chart Ice-Towers' }),
      mkOpt('shift_frost', 'Shift Libration West (-6° Aurora Drift)', 'SHIFT FROST', 'Aurora light advancing west!', 'libration', { delta: -14 }),
      mkOpt('close', 'Keep the beacon burning, Bram', 'DEPART', 'Always lit!', 'close'),
    ],
  },
  {
    id: 'npc_nora', name: 'Nora', role: 'Glider Scout', zone: 'seam', x: -14.5, z: 102, yaw: 0.45, coatColor: 0x2a7d6f, hatColor: 0xffc857, questTag: 'GLIDER FLIGHT',
    greeting: 'Press [G] near updraft rings to soar past the Sky Islands!',
    options: [
      mkOpt('glider_boost', 'Charge Thermal Wings for Sky-Island Ascent', '+OVERDRIVE', 'Thermal wings charged — catch the updraft ahead!', 'overdrive', { target: 'helio_tower' }),
      mkOpt('close', 'See you in the clouds!', 'DEPART', 'Ride the thermals!', 'close'),
    ],
  },
];

export const ROAD_NODES = [
  ['outpost', 0, 238, 'outpost'], ['south_fork', 0, 184], ['sun_pass', -78, 148], ['night_pass', 80, 142],
  ['viaduct_south', 2, 96], ['viaduct', 2, 36, 'viaduct', true], ['viaduct_north', 0, -32],
  ['conservatory', -192, 24, 'conservatory'], ['prism_arch', 196, 16, 'prism_arch'],
  ['sun_canyon', -260, -102], ['night_ridge', 256, -110], ['seam_basin', -4, -146],
  ['helio_tower', -188, -228, 'helio_tower'], ['zenith_dish', 204, -236, 'zenith_dish'],
  ['north_gate_approach', 0, -286], ['convergence', 0, -386, 'convergence'],
].map(([id, x, z, landmarkId, isBridge]) => ({ id, x, z, ...(landmarkId ? { landmarkId } : {}), ...(isBridge ? { isBridge } : {}) }));

export const ROAD_EDGES = [
  ['outpost', 'south_fork', 'seam'], ['south_fork', 'viaduct_south', 'seam'], ['south_fork', 'sun_pass', 'sun'],
  ['south_fork', 'night_pass', 'night'], ['sun_pass', 'viaduct_south', 'sun'], ['night_pass', 'viaduct_south', 'night'],
  ['viaduct_south', 'viaduct', 'bridge'], ['viaduct', 'viaduct_north', 'bridge'], ['sun_pass', 'conservatory', 'sun'],
  ['night_pass', 'prism_arch', 'night'], ['conservatory', 'viaduct_south', 'sun'], ['prism_arch', 'viaduct_south', 'night'],
  ['conservatory', 'sun_canyon', 'sun'], ['prism_arch', 'night_ridge', 'night'], ['viaduct_north', 'seam_basin', 'seam'],
  ['viaduct_north', 'conservatory', 'sun'], ['viaduct_north', 'prism_arch', 'night'], ['sun_canyon', 'helio_tower', 'sun'],
  ['night_ridge', 'zenith_dish', 'night'], ['seam_basin', 'helio_tower', 'sun'], ['seam_basin', 'zenith_dish', 'night'],
  ['seam_basin', 'north_gate_approach', 'seam'], ['helio_tower', 'north_gate_approach', 'sun'],
  ['zenith_dish', 'north_gate_approach', 'night'], ['north_gate_approach', 'convergence', 'seam'],
].map(([a, b, kind]) => ({ a, b, kind }));
