// World constants, monumental landmark specs, road topology, thermal updrafts, and outpost NPCs.
export const WORLD_SIZE = 1400;
export const WORLD_HALF = WORLD_SIZE * 0.5;
export const WATER_LEVEL = 4.2;
export const DEFAULT_SEED = 20261224;

export const PHYSICS = {
  gravity: 34, footSpeed: 15.5, footSprintSpeed: 23.5, footJumpVelocity: 15.5,
  roverMaxSpeed: 60, roverBoostSpeed: 88, roverAccel: 44, roverBrake: 58, roverTurnRate: 2.1,
  roverHoverHeight: 1.55, roverInteractDist: 10.5, landmarkCalibrateDist: 28,
  shardCollectDist: 8.0, shrineDiscoverDist: 18, npcInteractDist: 11.0,
  gliderForwardSpeed: 38, gliderBoostSpeed: 54, gliderSinkRate: 4.6, gliderUpdraftLift: 24.5, gliderTurnRate: 1.85,
};

export const THERMAL = { heatRate: 9.5, chillRate: 9.5, seamBalanceRate: 26, overdriveDuration: 6.0, overdriveSpeedMul: 1.28 };

export const LANDMARK_SPECS = [
  { id: 'outpost', name: 'Meridian Outpost Village', shortName: 'OUTPOST', zone: 'seam', x: 0, z: 248, baseHeight: 24.5, flatRadius: 36, towerHeight: 38, calibratable: false, color: '#f7efd8', questTitle: 'Outpost Staging Ridge', rewardText: 'Home Settlement & Rover Bay' },
  { id: 'viaduct', name: 'Basalt Viaduct Bridge', shortName: 'VIADUCT', zone: 'seam', x: 2, z: 36, baseHeight: 18.0, flatRadius: 24, towerHeight: 48, calibratable: true, order: 1, color: '#ffd97a', questTitle: 'Calibrate Viaduct Relay', rewardText: 'Unlocks Seam Overdrive +25%' },
  { id: 'conservatory', name: 'Amber Conservatory Dome', shortName: 'AMBER DOME', zone: 'sun', x: -192, z: 24, baseHeight: 23.5, flatRadius: 34, towerHeight: 62, calibratable: true, order: 2, color: '#ff9d3b', questTitle: 'Calibrate Amber Dome', rewardText: 'Unlocks Solar Heat Shield' },
  { id: 'prism_arch', name: 'Glacier Prism Arch', shortName: 'PRISM ARCH', zone: 'night', x: 196, z: 16, baseHeight: 19.0, flatRadius: 32, towerHeight: 68, calibratable: true, order: 3, color: '#4defff', questTitle: 'Calibrate Prism Arch', rewardText: 'Unlocks Cryo Stabilizer' },
  { id: 'helio_tower', name: 'Helio Mirror Tower', shortName: 'HELIO SPIRE', zone: 'sun', x: -188, z: -228, baseHeight: 31.0, flatRadius: 36, towerHeight: 102, calibratable: true, order: 4, color: '#ffbe3d', questTitle: 'Calibrate Helio Spire', rewardText: 'Unlocks Dual-Core Turbo' },
  { id: 'zenith_dish', name: 'Zenith Radio Dish', shortName: 'ZENITH DISH', zone: 'night', x: 204, z: -236, baseHeight: 33.0, flatRadius: 36, towerHeight: 88, calibratable: true, order: 5, color: '#57d4ff', questTitle: 'Calibrate Zenith Array', rewardText: 'Unlocks Meridian Convergence' },
  { id: 'convergence', name: 'Convergence Gate', shortName: 'CONVERGENCE', zone: 'seam', x: 0, z: -386, baseHeight: 28.0, flatRadius: 42, towerHeight: 122, calibratable: false, isFinalGate: true, color: '#fff2b2', questTitle: 'Activate Convergence Gate', rewardText: 'Final Survey Monument' },
];

export const THERMAL_VENTS = [
  { id: 'vent_1', name: 'South Sunstream', x: -58, z: 122, zone: 'sun', radius: 18, topHeight: 74 },
  { id: 'vent_2', name: 'Rift Seam Updraft', x: 52, z: 96, zone: 'night', radius: 18, topHeight: 76 },
  { id: 'vent_3', name: 'Conservatory Thermal', x: -146, z: -34, zone: 'sun', radius: 20, topHeight: 84 },
  { id: 'vent_4', name: 'Aurora Vortex', x: 158, z: -46, zone: 'night', radius: 20, topHeight: 86 },
  { id: 'vent_5', name: 'Helio Spiral Column', x: -125, z: -184, zone: 'sun', radius: 20, topHeight: 92 },
  { id: 'vent_6', name: 'Zenith Polar Gale', x: 132, z: -192, zone: 'night', radius: 20, topHeight: 92 },
];

export const NPC_SPECS = [
  { id: 'npc_solis', name: 'Dr. Solis', role: 'Survey Lead', x: -11.5, z: 220, yaw: 0.72, coatColor: 0x26658c, hatColor: 0xe8a83e, line: 'Calibrate all 5 horizon relays across sun & frost to ignite the Convergence Gate! Press [Z/C] to shift planetary libration.' },
  { id: 'npc_kael', name: 'Kael', role: 'Rover Mechanic', x: 13.8, z: 226, yaw: -0.95, coatColor: 0xc95a2b, hatColor: 0x3b4d6b, line: 'Board the Strider Sail-Rover [E], then cross the terminator seam for Seam Overdrive!' },
  { id: 'npc_nora', name: 'Nora', role: 'Glider Scout', x: -14.5, z: 102, yaw: 0.45, coatColor: 0x2a7d6f, hatColor: 0xffc857, line: 'Tap [G] or mid-air Space over rising thermal rings to soar above the 5-arch canyon!' },
];

export const ROAD_NODES = [
  { id: 'outpost', x: 0, z: 248, landmarkId: 'outpost' }, { id: 'south_fork', x: 0, z: 162 },
  { id: 'sun_pass', x: -138, z: 148 }, { id: 'night_pass', x: 142, z: 140 },
  { id: 'viaduct_south', x: 2, z: 96 }, { id: 'viaduct', x: 2, z: 36, landmarkId: 'viaduct', isBridge: true },
  { id: 'viaduct_north', x: 0, z: -32 }, { id: 'conservatory', x: -192, z: 24, landmarkId: 'conservatory' },
  { id: 'prism_arch', x: 196, z: 16, landmarkId: 'prism_arch' }, { id: 'sun_canyon', x: -260, z: -102 },
  { id: 'night_ridge', x: 256, z: -110 }, { id: 'seam_basin', x: -4, z: -146 },
  { id: 'helio_tower', x: -188, z: -228, landmarkId: 'helio_tower' }, { id: 'zenith_dish', x: 204, z: -236, landmarkId: 'zenith_dish' },
  { id: 'north_gate_approach', x: 0, z: -286 }, { id: 'convergence', x: 0, z: -386, landmarkId: 'convergence' },
];

export const ROAD_EDGES = [
  { a: 'outpost', b: 'south_fork', kind: 'seam' }, { a: 'south_fork', b: 'viaduct_south', kind: 'seam' },
  { a: 'south_fork', b: 'sun_pass', kind: 'sun' }, { a: 'south_fork', b: 'night_pass', kind: 'night' },
  { a: 'viaduct_south', b: 'viaduct', kind: 'bridge' }, { a: 'viaduct', b: 'viaduct_north', kind: 'bridge' },
  { a: 'sun_pass', b: 'conservatory', kind: 'sun' }, { a: 'night_pass', b: 'prism_arch', kind: 'night' },
  { a: 'conservatory', b: 'viaduct_south', kind: 'sun' }, { a: 'prism_arch', b: 'viaduct_south', kind: 'night' },
  { a: 'conservatory', b: 'sun_canyon', kind: 'sun' }, { a: 'prism_arch', b: 'night_ridge', kind: 'night' },
  { a: 'viaduct_north', b: 'seam_basin', kind: 'seam' }, { a: 'viaduct_north', b: 'conservatory', kind: 'sun' },
  { a: 'viaduct_north', b: 'prism_arch', kind: 'night' }, { a: 'sun_canyon', b: 'helio_tower', kind: 'sun' },
  { a: 'night_ridge', b: 'zenith_dish', kind: 'night' }, { a: 'seam_basin', b: 'helio_tower', kind: 'sun' },
  { a: 'seam_basin', b: 'zenith_dish', kind: 'night' }, { a: 'seam_basin', b: 'north_gate_approach', kind: 'seam' },
  { a: 'helio_tower', b: 'north_gate_approach', kind: 'sun' }, { a: 'zenith_dish', b: 'north_gate_approach', kind: 'night' },
  { a: 'north_gate_approach', b: 'convergence', kind: 'seam' },
];
