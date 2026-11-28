// GOBBLE DASH — tuning, palette and stage table.
// One clear job: every number the rest of the game shares lives here, so a
// balance change never means hunting through the rules or the drawing code.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;
export const STEP = 1 / 60;

/** The turkey is free once it has run this far, in metres. */
export const WIN_DISTANCE = 1000;
/** World pixels that make one metre of the run. */
export const PX_PER_METRE = 30;
/** How far the turkey may roam, in canvas pixels. */
export const FIELD = { left: 36, right: CANVAS_WIDTH - 36, top: 108, bottom: CANVAS_HEIGHT - 28 };

export const PLAYER = {
  radius: 17,
  speed: 280,
  dashSpeed: 600,
  dashTime: 0.34,
  dashCooldown: 2.4,
  invulnerableTime: 1.6,
  startX: CANVAS_WIDTH / 2,
  startY: CANVAS_HEIGHT - 150,
};

export const FARMER = {
  radius: 24,
  baseSpeed: 118,
  speedPerMetre: 0.07,
  surgeSpeed: 82,
  surgeEvery: 6.5,
  surgeTime: 2.0,
  tiredTime: 2.6,
  tiredSlowdown: 55,
  catchRadius: 30,
  startY: CANVAS_HEIGHT + 120,
};

/** Lives the turkey starts a run with. */
export const START_LIVES = 3;

export const SCORE = {
  corn: 10,
  feather: 50,
  pie: 25,
  perMetre: 1,
  stageBonus: 100,
};

/** Spawn pacing: seconds between obstacle rows, tightening as the run goes on. */
export const SPAWN = { startInterval: 1.2, minInterval: 0.55, intervalPerMetre: 0.00045 };

/** Scroll speed of the world, pixels per second, rising with distance. */
export function scrollSpeedAt(distance) {
  return 150 + Math.min(120, distance * 0.12);
}

/** The four legs of the escape, by distance. Each stage changes the look of
 * the ground, what spawns, and the banner the player sees. */
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    ground: '#7fb069',
    groundDark: '#6da055',
    accent: '#e9c46a',
    sky: '#f4e3b2',
    spawn: ['fence', 'hay', 'corn', 'pumpkin'],
    banner: 'Run, Gobbles, run!',
  },
  {
    name: 'The Old Barn',
    from: 250,
    ground: '#a67c52',
    groundDark: '#96683f',
    accent: '#d9a05b',
    sky: '#e8c98f',
    spawn: ['fence', 'hay', 'corn', 'pumpkin', 'hay'],
    banner: 'Through the barn — don\'t stop!',
  },
  {
    name: 'The Farmhouse Kitchen',
    from: 500,
    ground: '#c98f5f',
    groundDark: '#b57a4e',
    accent: '#e76f51',
    sky: '#f2b880',
    spawn: ['fence', 'oven', 'knife', 'corn', 'hay'],
    banner: 'The oven is lit! The knives are out!',
  },
  {
    name: 'The Forest Edge',
    from: 750,
    ground: '#4d7c4f',
    groundDark: '#3f6b42',
    accent: '#a7c957',
    sky: '#cfe3a8',
    spawn: ['fence', 'hay', 'corn', 'tree', 'knife'],
    banner: 'Almost free — the forest is ahead!',
  },
];

/** Which stage a distance belongs to. */
export function stageAt(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.from) stage = candidate;
  }
  return stage;
}

/** Autumn palette shared by the drawing code. */
export const PALETTE = {
  turkeyBody: '#8d5a2b',
  turkeyBelly: '#c89b6a',
  turkeyHead: '#e8b4b8',
  turkeyBeak: '#e9a13b',
  turkeyWattle: '#d64545',
  turkeyTail: '#6b4423',
  turkeyFeather: '#a06a35',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b5b8c',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9a441',
  corn: '#ffd23f',
  cornHusk: '#5da24a',
  feather: '#ffd23f',
  pie: '#e07a5f',
  oven: '#5b5b66',
  ovenFire: '#ff7b24',
  knifeBlade: '#dfe3e8',
  knifeHandle: '#4a3226',
  fence: '#8b5e3c',
  hay: '#e3b505',
  pumpkin: '#e07b39',
  tree: '#2e5d34',
  heart: '#e63946',
  ink: '#2b2118',
  cream: '#fff6e0',
};
