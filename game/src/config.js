// Gobble Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** How far the turkey runs before it is free: the forest gate. */
export const ESCAPE_DISTANCE = 1000;

export const TURKEY = {
  x: 260,
  width: 64,
  height: 62,
  runBob: 6,
  jumpVelocity: -1250,
  doubleJumpVelocity: -950,
  gravity: 2400,
  slideHeight: 34,
  slideTime: 0.55,
  invulnerable: 1.6,
  stumbleSlow: 0.55,
};

export const FARMER = {
  width: 78,
  height: 118,
  /** Gap in pixels between farmer and turkey when the run starts. */
  startGap: 210,
  /** How many pixels the farmer closes in on every stumble. */
  closeOnHit: 62,
  /** How many pixels the gap grows back per clean second of running. */
  recoverPerSecond: 7,
  /** The farmer catches the turkey when the gap falls below this. */
  catchGap: 26,
};

export const SPEED = {
  start: 300,
  perMetre: 0.22,
  max: 480,
  stumbleFactor: 0.45,
};

export const LIVES = 3;

/** Ground obstacles the turkey jumps over. */
export const OBSTACLE = {
  oven: { width: 88, height: 118, kind: 'oven' },
  fence: { width: 54, height: 64, kind: 'fence' },
  hay: { width: 84, height: 58, kind: 'hay' },
  pumpkin: { width: 70, height: 52, kind: 'pumpkin' },
  knifeGround: { width: 60, height: 40, kind: 'knifeGround' },
};

/** Knives the farmer throws: they fly at chest height, slide under them. */
export const THROWN_KNIFE = {
  width: 64,
  height: 22,
  flyHeight: 44,
  speed: 620,
  minInterval: 2.4,
  maxInterval: 4.6,
};

export const PICKUP = {
  corn: { size: 30, points: 10 },
  pie: { size: 34, points: 25 },
  feather: { size: 36, points: 50 },
};

/** Spawn pacing: seconds between obstacle waves, shrinking as speed grows. */
export const SPAWN = {
  firstAt: 1.2,
  interval: 1.5,
  intervalMin: 1.0,
  intervalPerMetre: 0.00035,
};

/** The three legs of the escape, by distance in metres. */
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    sky: ['#f7b267', '#f4845f'],
    sun: '#ffd166',
    ground: '#8a5a2b',
    grass: '#7fb069',
    hill: '#a9713f',
    barn: '#b4432f',
  },
  {
    name: 'THE BARN',
    from: 300,
    sky: ['#7b5ea7', '#e07a5f'],
    sun: '#f4a261',
    ground: '#6b4226',
    grass: '#5d8a4a',
    hill: '#7a4a2b',
    barn: '#8c2f22',
  },
  {
    name: 'THE KITCHEN',
    from: 700,
    sky: ['#2b2d42', '#4a3b63'],
    sun: '#ffd166',
    ground: '#5a3d2b',
    grass: '#4a6741',
    hill: '#3d2c1e',
    barn: '#6e2b20',
  },
];

export const PALETTE = {
  text: '#fff7e6',
  muted: '#ffe9c4',
  panel: 'rgba(43, 24, 8, 0.72)',
  panelEdge: '#ffd166',
  danger: '#e63946',
  good: '#90be6d',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#f4d35e'],
  turkeyHead: '#e9edf2',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f4a261',
  farmerShirt: '#4a7c59',
  farmerOveralls: '#2f4858',
  farmerHat: '#e9c46a',
  farmerSkin: '#f2c094',
  ovenBody: '#3d405b',
  ovenDoor: '#22223b',
  ovenFire: '#f4845f',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#5c3a21',
  corn: '#f2c94c',
  cornHusk: '#7fb069',
  pie: '#e07a5f',
  feather: '#ffd166',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';

/** Points per metre run, before pickups. */
export const POINTS_PER_METRE = 2;
