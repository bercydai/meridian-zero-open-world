// World constants: 6 districts, 24 sites, 12 tasks, workshop, badges & NPCs.
export const WORLD_SIZE = 1400, WORLD_HALF = 700, WATER_LEVEL = 4.5, DEFAULT_SEED = 20261224;
export const PHYSICS = { gravity: 34, footSpeed: 15.5, footSprintSpeed: 23.5, footJumpVelocity: 15.5, roverMaxSpeed: 62, roverBoostSpeed: 90, roverAccel: 46, roverBrake: 58, roverTurnRate: 2.1, roverHoverHeight: 1.55, roverInteractDist: 13.5, landmarkCalibrateDist: 28, shardCollectDist: 8.5, shrineDiscoverDist: 18, npcInteractDist: 13, gliderForwardSpeed: 39, gliderBoostSpeed: 56, gliderSinkRate: 4.4, gliderUpdraftLift: 25, gliderTurnRate: 1.85 };
export const THERMAL = { heatRate: 9.5, chillRate: 9.5, seamBalanceRate: 26, overdriveDuration: 6.5, overdriveSpeedMul: 1.28 };

export const DISTRICTS = [
  ['outpost_terrace', 'Outpost Terrace', 'seam', 0, 224, '#f7e5ad', 0, 390], ['sunward_oasis', 'Sunward Oasis', 'sun', -154, 78, '#ff9d42', -430, 172],
  ['frostpine_ridge', 'Frostpine Ridge', 'night', 154, 74, '#56e8ff', 430, 172], ['rift_viaduct', 'Rift Strait', 'seam', 0, 34, '#ffe07d', -2, -118],
  ['helio_badlands', 'Helio Badlands', 'sun', -196, -210, '#ff7b36', -440, -340], ['zenith_shelf', 'Zenith Shelf', 'night', 196, -216, '#62d4ff', 440, -340],
].map(([id, name, zone, cx, cz, color, lx, lz]) => ({ id, name, zone, cx, cz, color, lx, lz }));

export const LANDMARK_SPECS = [
  ['outpost', 'Meridian Outpost Ridge', 'OUTPOST', 'seam', 'outpost_terrace', 0, 238, 25.5, 34, 34, '#f7efd8', 'Outpost Staging Ridge', 'Camp & Rover Bay', 0, false],
  ['viaduct', 'Basalt Viaduct Bridge', 'VIADUCT', 'seam', 'rift_viaduct', 2, 36, 18.5, 24, 46, '#ffd97a', 'Calibrate Viaduct Relay', 'Seam Overdrive +25%', 1, false],
  ['conservatory', 'Amber Conservatory', 'AMBER DOME', 'sun', 'sunward_oasis', -192, 24, 24, 34, 62, '#ff9d3b', 'Calibrate Amber Dome', 'Solar Heat Shield', 2, false],
  ['prism_arch', 'Glacier Prism Arch', 'PRISM ARCH', 'night', 'frostpine_ridge', 196, 16, 19.5, 32, 68, '#58e8ff', 'Calibrate Prism Arch', 'Cryo Stabilizer', 3, false],
  ['helio_tower', 'Helio Mirror Spire', 'HELIO SPIRE', 'sun', 'helio_badlands', -188, -228, 31, 36, 102, '#ffbe3d', 'Calibrate Helio Spire', 'Dual-Core Turbo', 4, false],
  ['zenith_dish', 'Zenith Radio Dish', 'ZENITH DISH', 'night', 'zenith_shelf', 204, -236, 33, 36, 88, '#63d6ff', 'Calibrate Zenith Dish', 'Meridian Convergence', 5, false],
  ['convergence', 'Convergence Gate', 'CONVERGENCE', 'seam', 'rift_viaduct', 0, -386, 28, 42, 122, '#fff2b2', 'Activate Convergence Gate', 'Final Monument', 0, true],
].map(([id, name, shortName, zone, distId, x, z, baseHeight, flatRadius, towerHeight, color, questTitle, rewardText, order, isFinalGate]) =>
  ({ id, name, shortName, zone, distId, x, z, baseHeight, flatRadius, towerHeight, calibratable: order > 0, order, isFinalGate, color, questTitle, rewardText }));

export const OASIS_LAKES = [['twilight_oasis', -96, 118, 46, 36, 15, 'oasis'], ['mirror_lake', -74, -104, 50, 42, 16, 'oasis'], ['glacier_lake', 136, -94, 58, 46, 16, 'lake']].map(([id, x, z, rx, rz, depth, kind]) => ({ id, x, z, rx, rz, depth, kind }));
export const SKY_ISLANDS = [[-102, 84, -18, 15, 'sun', true], [104, 86, -26, 15, 'night', true], [-134, 92, -124, 17, 'sun', true], [136, 94, -132, 16.5, 'night', true], [-94, 100, -236, 15, 'sun', false], [96, 102, -242, 15.5, 'night', false]].map(([x, y, z, r, zone, hasWaterfall]) => ({ x, y, z, r, zone, hasWaterfall }));
export const VILLAGES = [['oasis_hamlet', 'Oasis Hamlet', -116, 156, 'sun'], ['frostpine_village', 'Frostpine Village', 118, 146, 'night'], ['basin_hamlet', 'Seam Basin Camp', -36, -148, 'seam']].map(([id, name, x, z, zone]) => ({ id, name, x, z, zone }));
export const WATCHTOWERS = [['east_watch', 'Frost Watch', 42, 154, 'night'], ['sun_watch', 'Amber Watch', -138, 116, 'sun'], ['ridge_watch', 'Glacier Watch', 138, 108, 'night'], ['north_watch', 'Rift Watch', 30, -68, 'seam']].map(([id, name, x, z, zone]) => ({ id, name, x, z, zone }));
export const LIGHTHOUSES = [['lh_sun_s', 'Oasis Point Light', -68, 92, 'sun', 32], ['lh_ice_s', 'Frost Cape Light', 74, 94, 'night', 32], ['lh_sun_n', 'Helio Beacon', -146, -28, 'sun', 34], ['lh_ice_n', 'Aurora Beacon', 150, -34, 'night', 34]].map(([id, name, x, z, zone, h]) => ({ id, name, x, z, zone, h }));
export const THERMAL_VENTS = [['vent_1', 'South Sunstream', -62, 114, 'sun', 18, 74], ['vent_2', 'Rift Seam Updraft', 56, 92, 'night', 18, 76], ['vent_3', 'Conservatory Thermal', -146, -34, 'sun', 20, 84], ['vent_4', 'Aurora Vortex', 158, -46, 'night', 20, 86], ['vent_5', 'Helio Spiral', -125, -184, 'sun', 20, 92], ['vent_6', 'Zenith Gale', 132, -192, 'night', 20, 92]].map(([id, name, x, z, zone, radius, topHeight]) => ({ id, name, x, z, zone, radius, topHeight }));
export const WORKSHOP_UPGRADES = [['turbo_core', 'Dual-Core Turbo', 3, 'Rover speed +20% · 150% Turbo'], ['aether_wings', 'Aether Glider Sails', 3, 'Glider lift +35% · Cruise +20%'], ['libration_coil', 'Libration Resonator', 4, 'Shift range ±24° · Shift Overdrive'], ['dual_hull', 'Cryo-Solar Hull', 4, 'Thermal shield · +3.5s Overdrive']].map(([id, name, cost, desc]) => ({ id, name, cost, desc }));
export const CONTRACT_SPECS = [['c_oasis', 'Scout Oasis & Viaduct'], ['c_shift', 'Shift the Planetary Seam'], ['c_freeze', 'Freeze Rift Ice-Bridge'], ['c_soar', 'Ride 2 Thermal Updrafts'], ['c_shards', 'Gather 6 Meridian Shards'], ['c_districts', 'Chart 4 World Districts']].map(([id, title]) => ({ id, title }));
export const BADGE_SPECS = [['b_relay', 'Relay Pioneer'], ['b_shift', 'Seam Shifter'], ['b_ice', 'Ice-Bridge Runner'], ['b_soar', 'Sky Cartographer'], ['b_shop', 'Field Engineer'], ['b_shards', 'Shard Seeker'], ['b_dist', 'Six-Zone Explorer'], ['b_master', 'Meridian Master']].map(([id, name]) => ({ id, name }));
export const WEATHER_PHASES = [['clear', 'CLEAR MERIDIAN', '#e8f4ff'], ['solar_flare', 'SOLAR FLARE · +UPDRAFT', '#ffcc66'], ['aurora_gale', 'AURORA GALE · +TAILWIND', '#6cf2ff']].map(([id, label, color]) => ({ id, label, color }));

const o = (id, label, tag, reply, action, ex = {}) => ({ id, label, tag, reply, action, ...ex });
export const NPC_SPECS = [
  ['npc_solis', 'Dr. Solis', 'Survey Lead', 'seam', -15.5, 234, 0.62, 0x26658c, 0xe8a83e, 'SURVEY DIRECTIVE', 'Press [Z/C] to freeze Rift Ice-Bridges or ignite Solar Strait updrafts!',
    [o('s1', 'Accept Directive: Viaduct & Oasis', '+OVERDRIVE', 'Route locked & Overdrive charged!', 'overdrive', { target: 'viaduct', contract: 'c_oasis' }), o('s2', 'Shift Libration (+14° Solar Surge)', 'SHIFT +14°', 'Sunlight surging east across Rift Strait!', 'libration', { delta: 36 }), o('s3', 'Shift Libration (-14° Freeze Bridges)', 'SHIFT -14°', 'Aurora frost freezing Rift Ice-Bridges!', 'libration', { delta: -36 })]],
  ['npc_kael', 'Kael', 'Mechanic', 'night', 16.5, 235, -0.78, 0xc95a2b, 0x3b4d6b, 'WORKSHOP BAY', 'Spend Shards in the [M] Atlas Workshop to upgrade Rover, Glider & Seam Coil!',
    [o('k1', 'Tune Turbo Manifold (+140% Cap)', '+140 TURBO', 'Turbo boosted to 140%!', 'turbo'), o('k2', 'Open 1:5000 Atlas & Workshop', 'WORKSHOP [M]', 'Atlas Workshop open!', 'atlas'), o('k3', 'Plot Frostpine & Prism Arch', 'ROUTE: FROST', 'Marked Nightward ridge!', 'route', { target: 'prism_arch', pref: 'night' })]],
  ['npc_mira', 'Mira', 'Botanist', 'sun', -108, 152, 0.52, 0x2d8a68, 0xf4c453, 'OASIS SURVEY', 'Shift [C] Sunward to bloom golden updrafts over Oasis bay.',
    [o('m1', 'Install Solar Shield & Chart Dome', '+HEAT SHIELD', 'Solar Heat Shield online!', 'heatshield', { target: 'conservatory', contract: 'c_oasis' }), o('m2', 'Heading to Amber Dome', 'DEPART', 'Safe travels!', 'close')]],
  ['npc_bram', 'Bram', 'Keeper', 'night', 112, 140, -0.62, 0x2b5f8a, 0x62f2ff, 'BEACON WATCH', 'Shift [Z] West to freeze the strait ice-bridges solid!',
    [o('b1', 'Install Cryo Stabilizer', '+CRYO SHIELD', 'Cryo Stabilizer installed!', 'cryoshield', { target: 'prism_arch' }), o('b2', 'Shift West (-14° Freeze Strait)', 'FREEZE STRAIT', 'Strait ice-bridges crystallized!', 'libration', { delta: -36 }), o('b3', 'Keep beacon burning', 'DEPART', 'Always lit!', 'close')]],
  ['npc_nora', 'Nora', 'Glider Scout', 'seam', -14.5, 102, 0.45, 0x2a7d6f, 0xffc857, 'GLIDER FLIGHT', 'Press [G] near wind rings to soar over Rift Strait & Sky Islands!',
    [o('n1', 'Charge Thermal Wings', '+OVERDRIVE', 'Thermal wings charged!', 'overdrive', { target: 'helio_tower' }), o('n2', 'See you aloft!', 'DEPART', 'Ride the thermals!', 'close')]],
].map(([id, name, role, zone, x, z, yaw, coatColor, hatColor, questTag, greeting, options]) => ({ id, name, role, zone, x, z, yaw, coatColor, hatColor, questTag, greeting, options }));

export const ROAD_NODES = [
  ['outpost', 0, 238, 'outpost'], ['south_fork', 0, 184], ['sun_pass', -84, 152], ['night_pass', 84, 146], ['viaduct_south', 2, 96], ['viaduct', 2, 36, 'viaduct', true], ['viaduct_north', 0, -32], ['conservatory', -192, 24, 'conservatory'], ['prism_arch', 196, 16, 'prism_arch'], ['sun_canyon', -260, -102], ['night_ridge', 256, -110], ['seam_basin', -4, -146], ['helio_tower', -188, -228, 'helio_tower'], ['zenith_dish', 204, -236, 'zenith_dish'], ['north_gate_approach', 0, -286], ['convergence', 0, -386, 'convergence'],
].map(([id, x, z, landmarkId, isBridge]) => ({ id, x, z, ...(landmarkId ? { landmarkId } : {}), ...(isBridge ? { isBridge } : {}) }));

export const ROAD_EDGES = [
  ['outpost', 'south_fork', 'seam'], ['south_fork', 'viaduct_south', 'seam'], ['south_fork', 'sun_pass', 'sun'], ['south_fork', 'night_pass', 'night'], ['sun_pass', 'viaduct_south', 'sun'], ['night_pass', 'viaduct_south', 'night'], ['viaduct_south', 'viaduct', 'bridge'], ['viaduct', 'viaduct_north', 'bridge'], ['sun_pass', 'conservatory', 'sun'], ['night_pass', 'prism_arch', 'night'], ['conservatory', 'viaduct_south', 'sun'], ['prism_arch', 'viaduct_south', 'night'], ['conservatory', 'sun_canyon', 'sun'], ['prism_arch', 'night_ridge', 'night'], ['viaduct_north', 'seam_basin', 'seam'], ['viaduct_north', 'conservatory', 'sun'], ['viaduct_north', 'prism_arch', 'night'], ['sun_canyon', 'helio_tower', 'sun'], ['night_ridge', 'zenith_dish', 'night'], ['seam_basin', 'helio_tower', 'sun'], ['seam_basin', 'zenith_dish', 'night'], ['seam_basin', 'north_gate_approach', 'seam'], ['helio_tower', 'north_gate_approach', 'sun'], ['zenith_dish', 'north_gate_approach', 'night'], ['north_gate_approach', 'convergence', 'seam'],
].map(([a, b, kind]) => ({ a, b, kind }));
