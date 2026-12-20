/**
 * Shared constants, aircraft specs, runway coordinates, and three courier sorties.
 */

export const WORLD_RADIUS = 1650;
export const WATER_LEVEL = 0;

/**
 * Beacon Bluff Cliffside Airstrip (Runway 27 faces roughly North-East->South-West or North-West).
 * Heading convention: yaw = 0 faces -Z (North, HDG 000), yaw = -PI/2 faces +X (East, HDG 090).
 */
export const RUNWAY = {
  x: 120,
  z: -240,
  elevation: 28,
  headingRad: 0.22, // Runway centerline heads 347 deg magnetic (RWY 35)
  length: 210,
  width: 28,
  label: 'RWY 35',
};

export const FUEL_BUOY = {
  x: -95,
  y: 12,
  z: -165,
  radius: 42,
};

/** Landmark arch coordinates shared by world geometry & Thread-The-Needle collider/bonus. */
export const SEA_ARCH = {
  x: -205,
  z: -290,
  yaw: 0.62,
  spanRadius: 34,
  pillarRadius: 11.5,
  archHeight: 33,
};

export const AIRCRAFT = {
  minSpeed: 22,       // m/s (~43 kt) stall warning floor
  stallSpeed: 24,     // m/s (~47 kt)
  cruiseSpeed: 54,    // m/s (~105 kt)
  maxSpeed: 86,       // m/s (~167 kt)
  boostSpeed: 102,    // m/s (~198 kt)
  idleThrottle: 0.16,
  defaultThrottle: 0.72,
  maxPitchRad: 0.78,
  maxRollRad: 1.12,
  turnRate: 1.05,
  pitchRate: 1.25,
  rollRate: 2.45,
  rudderRate: 0.68,
  adverseYaw: 0.09,
  groundEffectAlt: 18, // ~1.5x wingspan flare cushion
  fuelBurnCruise: 0.0046, // per second at 100% throttle
  fuelBurnBoost: 0.0115,
  ringRadius: 24,
  wingSpan: 11.4,
};

/** Lighting / weather palettes keyed by sortie id. */
export const WORLD_MAPS = [
  {
    id: 'tropics',
    code: 'MAP 01',
    name: 'Coral Archipelago',
    short: 'Beacon Bluff · Volcano · Sea Arch',
    weather: 'golden',
    badge: 'TROPICS',
  },
  {
    id: 'japan',
    code: 'MAP 02',
    name: 'Japan Bay & Kyoto',
    short: 'Mt. Fuji · Sea Torii · 5-Tier Pagoda',
    weather: 'sakura',
    badge: 'JAPAN',
  },
  {
    id: 'paris',
    code: 'MAP 03',
    name: 'Paris Seine Horizon',
    short: 'Eiffel Tower · Arc · Haussmann',
    weather: 'paris',
    badge: 'PARIS',
  },
  {
    id: 'fjord',
    code: 'MAP 04',
    name: 'Metropolis & Fjord',
    short: '260m Bridge · Art-Deco · Alpine Peaks',
    weather: 'fjord',
    badge: 'FJORD',
  },
];

export function getWorldMapSpec(id) {
  return WORLD_MAPS.find((m) => m.id === id) || WORLD_MAPS[0];
}

export const WEATHER_PRESETS = {
  golden: {
    name: 'Golden Hour',
    duskFactor: 0.76,
    skyTop: '#1b478f',
    skyMid: '#4e8cc9',
    skyHorizon: '#ffcb86',
    sunColor: '#ffe0a6',
    sunGlow: '#ff9d4d',
    sunDir: [0.64, 0.25, -0.72],
    sunIntensity: 3.35,
    hemiSky: '#ffd7a8',
    hemiGround: '#4b5e54',
    hemiIntensity: 1.08,
    fogColor: '#ebd0b0',
    fogNear: 410,
    fogFar: 2350,
    waterShallow: '#1ec0b8',
    waterDeep: '#0a4475',
    cloudLit: '#fff0d6',
    cloudShadow: '#7b78a4',
    rain: false,
    exposure: 1.09,
  },
  sakura: {
    name: 'Kyoto Spring Dusk',
    duskFactor: 0.64,
    skyTop: '#244a8e',
    skyMid: '#789ed4',
    skyHorizon: '#ffd6c4',
    sunColor: '#ffe7cf',
    sunGlow: '#ffae8c',
    sunDir: [0.54, 0.28, -0.79],
    sunIntensity: 3.25,
    hemiSky: '#ffd8d4',
    hemiGround: '#4f5d58',
    hemiIntensity: 1.12,
    fogColor: '#edd4cc',
    fogNear: 460,
    fogFar: 2450,
    waterShallow: '#24b5ba',
    waterDeep: '#0d4675',
    cloudLit: '#fff2ec',
    cloudShadow: '#8d82a8',
    rain: false,
    exposure: 1.08,
  },
  paris: {
    name: 'Paris Golden Dusk',
    duskFactor: 0.84,
    skyTop: '#23386b',
    skyMid: '#a66b6e',
    skyHorizon: '#ffd296',
    sunColor: '#ffda9e',
    sunGlow: '#ff9f58',
    sunDir: [-0.56, 0.22, -0.80],
    sunIntensity: 3.35,
    hemiSky: '#f7b98f',
    hemiGround: '#4a4e5c',
    hemiIntensity: 1.06,
    fogColor: '#e5be9e',
    fogNear: 430,
    fogFar: 2350,
    waterShallow: '#287e8e',
    waterDeep: '#123d5e',
    cloudLit: '#ffecd1',
    cloudShadow: '#6d6287',
    rain: false,
    exposure: 1.10,
  },
  fjord: {
    name: 'Nordic Alpenglow',
    duskFactor: 0.72,
    skyTop: '#183f78',
    skyMid: '#5889ba',
    skyHorizon: '#f7cfa2',
    sunColor: '#ffe0b3',
    sunGlow: '#ffaa64',
    sunDir: [0.58, 0.26, -0.77],
    sunIntensity: 3.25,
    hemiSky: '#c7dff5',
    hemiGround: '#3e525c',
    hemiIntensity: 1.10,
    fogColor: '#c9d9e6',
    fogNear: 480,
    fogFar: 2450,
    waterShallow: '#1b899e',
    waterDeep: '#0a3357',
    cloudLit: '#fff4e3',
    cloudShadow: '#6b7e9c',
    rain: false,
    exposure: 1.08,
  },
  morning: {
    name: 'Trade Winds',
    duskFactor: 0.28,
    skyTop: '#1e5cb3',
    skyMid: '#5eb4e8',
    skyHorizon: '#f8e6c2',
    sunColor: '#fff2cf',
    sunGlow: '#ffd285',
    sunDir: [0.58, 0.42, -0.69],
    sunIntensity: 3.1,
    hemiSky: '#98d2ff',
    hemiGround: '#4e6f56',
    hemiIntensity: 1.15,
    fogColor: '#bfe0f0',
    fogNear: 420,
    fogFar: 2200,
    waterShallow: '#21b6b6',
    waterDeep: '#0c5286',
    cloudLit: '#fff9ed',
    cloudShadow: '#8fb4d9',
    rain: false,
    exposure: 1.08,
  },
  noon: {
    name: 'Clear High Sun',
    duskFactor: 0.18,
    skyTop: '#1954a6',
    skyMid: '#48a6e6',
    skyHorizon: '#e4f2f8',
    sunColor: '#fff8e8',
    sunGlow: '#ffe0a3',
    sunDir: [0.35, 0.68, -0.64],
    sunIntensity: 3.3,
    hemiSky: '#a8deff',
    hemiGround: '#54785a',
    hemiIntensity: 1.2,
    fogColor: '#c6e5f5',
    fogNear: 460,
    fogFar: 2350,
    waterShallow: '#1ec4c0',
    waterDeep: '#0a4a7d',
    cloudLit: '#ffffff',
    cloudShadow: '#84aad4',
    rain: false,
    exposure: 1.04,
  },
  squall: {
    name: 'Golden Squall',
    duskFactor: 0.90,
    skyTop: '#243c6e',
    skyMid: '#c46c4e',
    skyHorizon: '#ffcf87',
    sunColor: '#ffd494',
    sunGlow: '#ff9b52',
    sunDir: [-0.62, 0.24, -0.74],
    sunIntensity: 3.4,
    hemiSky: '#f4a97d',
    hemiGround: '#394652',
    hemiIntensity: 1.0,
    fogColor: '#e4b38c',
    fogNear: 340,
    fogFar: 1850,
    waterShallow: '#1f8f96',
    waterDeep: '#0c3659',
    cloudLit: '#ffebd0',
    cloudShadow: '#645c82',
    rain: true,
    exposure: 1.12,
  },
};

/**
 * Three distinct courier sorties with varying mission objectives, wind, and lighting.
 */
export const SORTIES = [
  {
    id: 0,
    code: 'SORTIE 01',
    title: 'Reef Ring Express',
    short: '12 wind rings · Golden hour trade breeze',
    weather: 'golden',
    mode: 'rings',
    windDirDeg: 315,
    windSpeedKt: 5,
    gustStrength: 0.25,
    startFuel: 100,
    dropTargets: [],
    ringCount: 12,
    ringAltOffset: 0,
  },
  {
    id: 1,
    code: 'SORTIE 02',
    title: 'Archipelago Mail Drop',
    short: '4 barge drops + 8 rings · 9 kt wind',
    weather: 'noon',
    mode: 'drop',
    windDirDeg: 250,
    windSpeedKt: 9,
    gustStrength: 0.55,
    startFuel: 90,
    ringCount: 8,
    ringAltOffset: 10,
    dropTargets: [
      { id: 'D1', x: -165, z: -20, label: 'LAGOON PIER' },
      { id: 'D2', x: 310, z: 120, label: 'CORAL BARGE' },
      { id: 'D3', x: 180, z: 430, label: 'OUTPOST DOCK' },
      { id: 'D4', x: -290, z: 320, label: 'COVE TENDER' },
    ],
  },
  {
    id: 2,
    code: 'SORTIE 03',
    title: 'Golden Squall Beacon',
    short: '12 storm rings · 14 kt crosswind',
    weather: 'squall',
    mode: 'rings',
    windDirDeg: 105,
    windSpeedKt: 14,
    gustStrength: 1.0,
    startFuel: 82,
    dropTargets: [],
    ringCount: 12,
    ringAltOffset: 16,
  },
];

/**
 * Hand-authored island definitions (single source of truth for ocean foam shader + terrain height).
 */
export const ISLAND_SPECS = [
  // Main hero island — Beacon Bluff with elevated plateau runway, lighthouse, and harbor cove
  { name: 'Beacon Bluff', x: 120, z: -240, rx: 195, rz: 215, height: 34, plateau: true, angle: 0.22 },
  { name: 'Sunfin Atoll', x: -220, z: -60, rx: 125, rz: 96, height: 48, plateau: false, angle: -0.45 },
  { name: 'Amber Spire', x: 400, z: -40, rx: 112, rz: 102, height: 74, plateau: false, angle: 0.6 },
  { name: 'Driftwood Cay', x: -260, z: 320, rx: 145, rz: 110, height: 52, plateau: false, angle: 0.3 },
  { name: 'Palmetto Ridge', x: 205, z: 435, rx: 155, rz: 118, height: 64, plateau: false, angle: -0.25 },
  { name: 'Pelican Twin', x: -490, z: 85, rx: 92, rz: 76, height: 46, plateau: false, angle: 0.8 },
  { name: 'Saffron Horn', x: 460, z: -410, rx: 138, rz: 110, height: 82, plateau: false, angle: -0.6 },
  { name: 'Kitebreaker', x: -290, z: -500, rx: 128, rz: 98, height: 66, plateau: false, angle: 0.15 },
];
