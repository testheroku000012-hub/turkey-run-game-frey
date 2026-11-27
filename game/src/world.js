// The simulation: Gus the turkey runs right while the world scrolls left.
// No DOM here, only numbers, so the screenshot stager and a Node test can
// drive it. The farmer trails behind; every stumble lets him close in, and
// three hits (or a closed gap) means Thanksgiving dinner. Reach 1000 m and
// Gus slips through the forest gate: escaped.

import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLE,
  PICKUP,
  POINTS_PER_METRE,
  SPAWN,
  SPEED,
  STAGES,
  STEP,
  THROWN_KNIFE,
  TURKEY,
} from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_THROW = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_JUMP = 32;
export const EVENT_SLIDE = 64;

/** Pixels the turkey covers per metre of distance. */
export const PX_PER_METRE = 40;

const PATTERNS = ['single', 'pair', 'cornArc', 'cornLine', 'pieHigh', 'knifeLow'];

function obstacleBox(kind) {
  const spec = OBSTACLE[kind];
  return { kind, width: spec.width, height: spec.height };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = makeRandom(seed);
    this.reset();
  }

  reset() {
    this.random = makeRandom(this.seed);
    this.state = 'run';
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.lives = LIVES;
    this.gap = FARMER.startGap;
    this.speed = SPEED.start;
    this.turkey = {
      y: FIELD.groundY,
      vy: 0,
      jumps: 0,
      sliding: 0,
      invulnerable: 0,
      stumble: 0,
      runPhase: 0,
    };
    this.obstacles = [];
    this.knives = [];
    this.pickups = [];
    this.particles = [];
    this.spawnIn = SPAWN.firstAt;
    this.throwIn = 3.2;
    this.stats = { jumps: 0, slides: 0, corn: 0, pies: 0, feathers: 0, dodged: 0, thrown: 0 };
    this.stageIndex = 0;
    this.flash = 0;
  }

  stage() {
    return STAGES[this.stageIndex];
  }

  turkeyBox() {
    const t = this.turkey;
    const height = t.sliding > 0 ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY.x, y: t.y - height, width: TURKEY.width, height };
  }

  static overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  spawnWave() {
    const pattern = pick(this.random, PATTERNS);
    const x = FIELD.width + 60;
    if (pattern === 'single' || pattern === 'pair') {
      const kinds = ['oven', 'fence', 'hay', 'pumpkin', 'knifeGround'];
      const first = obstacleBox(pick(this.random, kinds));
      this.addObstacle(first, x);
      if (pattern === 'pair') {
        const second = obstacleBox(pick(this.random, kinds));
        this.addObstacle(second, x + first.width + range(this.random, 130, 200));
      }
      if (this.random() < 0.55) this.addPickup('corn', x + range(this.random, 30, 90), FIELD.groundY - range(this.random, 130, 200));
    } else if (pattern === 'cornArc') {
      for (let i = 0; i < 5; i += 1) {
        const arc = Math.sin((i / 4) * Math.PI) * 120;
        this.addPickup('corn', x + i * 46, FIELD.groundY - 70 - arc);
      }
      if (this.random() < 0.5) this.addObstacle(obstacleBox('fence'), x + 130);
    } else if (pattern === 'cornLine') {
      for (let i = 0; i < 4; i += 1) this.addPickup('corn', x + i * 52, FIELD.groundY - 46);
      this.addObstacle(obstacleBox(pick(this.random, ['hay', 'pumpkin'])), x + 260);
    } else if (pattern === 'pieHigh') {
      this.addPickup('pie', x + 40, FIELD.groundY - 250);
      this.addObstacle(obstacleBox('oven'), x + 120);
    } else {
      // knifeLow: a thrown-knife-height trap low on the ground, jump it.
      this.addObstacle(obstacleBox('knifeGround'), x);
      this.addPickup('corn', x + 120, FIELD.groundY - 150);
    }
    if (this.random() < 0.07) this.addPickup('feather', x + range(this.random, 0, 200), FIELD.groundY - range(this.random, 240, 300));
  }

  addObstacle(spec, x) {
    this.obstacles.push({ kind: spec.kind, x, y: FIELD.groundY - spec.height, width: spec.width, height: spec.height, passed: false });
  }

  addPickup(kind, x, y) {
    const spec = PICKUP[kind];
    this.pickups.push({ kind, x, y: y - spec.size / 2, size: spec.size, bob: this.random() * Math.PI * 2, taken: false });
  }

  throwKnife() {
    const y = FIELD.groundY - THROWN_KNIFE.flyHeight - THROWN_KNIFE.height;
    this.knives.push({ x: FIELD.width + 40, y, width: THROWN_KNIFE.width, height: THROWN_KNIFE.height, spin: 0 });
    this.stats.thrown += 1;
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length > 120) return;
      const angle = this.random() * Math.PI * 2;
      const velocity = range(this.random, speed * 0.4, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 120,
        life: range(this.random, 0.4, 0.9),
        maxLife: 0.9,
        color,
        size: range(this.random, 3, 7),
      });
    }
  }

  jump() {
    const t = this.turkey;
    if (this.state !== 'run') return EVENT_NONE;
    if (t.y >= FIELD.groundY && t.jumps === 0) {
      t.vy = TURKEY.jumpVelocity;
      t.jumps = 1;
      t.sliding = 0;
      this.stats.jumps += 1;
      return EVENT_JUMP;
    }
    if (t.jumps === 1 && t.vy > -200) {
      t.vy = TURKEY.doubleJumpVelocity;
      t.jumps = 2;
      this.stats.jumps += 1;
      this.burst(TURKEY.x + TURKEY.width / 2, t.y, '#ffffff', 6, 120);
      return EVENT_JUMP;
    }
    return EVENT_NONE;
  }

  slide() {
    const t = this.turkey;
    if (this.state !== 'run') return EVENT_NONE;
    if (t.y >= FIELD.groundY && t.sliding <= 0) {
      t.sliding = TURKEY.slideTime;
      this.stats.slides += 1;
      return EVENT_SLIDE;
    }
    return EVENT_NONE;
  }

  hitObstacle(box) {
    const t = this.turkey;
    if (t.invulnerable > 0 || this.state !== 'run') return EVENT_NONE;
    this.lives -= 1;
    this.gap = Math.max(0, this.gap - FARMER.closeOnHit);
    t.invulnerable = TURKEY.invulnerable;
    t.stumble = TURKEY.stumbleSlow;
    this.flash = 0.25;
    const center = this.turkeyBox();
    this.burst(center.x + center.width / 2, center.y + center.height / 2, '#8a5230', 18, 260);
    this.burst(center.x + center.width / 2, center.y + 10, '#e8a33c', 10, 200);
    if (this.lives <= 0 || this.gap <= FARMER.catchGap) {
      this.state = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  step(dt, input) {
    if (this.state !== 'run') {
      this.updateParticles(dt);
      return this.state === 'caught' || this.state === 'escaped' ? EVENT_OVER : EVENT_NONE;
    }
    let events = EVENT_NONE;
    const t = this.turkey;
    this.time += dt;

    if (input.jump) events |= this.jump();
    if (input.slide) events |= this.slide();

    // Speed grows with distance; a stumble slows the turkey briefly.
    const target = Math.min(SPEED.max, SPEED.start + this.distance * SPEED.perMetre);
    this.speed = t.stumble > 0 ? target * SPEED.stumbleFactor : target;
    if (t.stumble > 0) t.stumble -= dt;
    if (t.invulnerable > 0) t.invulnerable -= dt;
    if (t.sliding > 0) t.sliding -= dt;
    if (this.flash > 0) this.flash -= dt;

    // Gravity and landing.
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY) {
      t.y = FIELD.groundY;
      t.vy = 0;
      t.jumps = 0;
    }
    t.runPhase += dt * (this.speed / 40);

    // Distance, score and stage.
    const metres = (this.speed * dt) / PX_PER_METRE;
    this.distance += metres;
    this.score = Math.floor(this.distance * POINTS_PER_METRE) + this.stats.corn * 10 + this.stats.pies * 25 + this.stats.feathers * 50;
    while (this.stageIndex + 1 < STAGES.length && this.distance >= STAGES[this.stageIndex + 1].from) this.stageIndex += 1;

    // The farmer recovers ground while the turkey runs clean.
    this.gap = Math.min(FARMER.startGap, this.gap + FARMER.recoverPerSecond * dt);

    // Spawn waves.
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawnWave();
      const interval = Math.max(SPAWN.intervalMin, SPAWN.interval - this.distance * SPAWN.intervalPerMetre);
      this.spawnIn = interval * range(this.random, 0.85, 1.2);
    }

    // The farmer throws a carving knife now and then, but never while an
    // obstacle is close ahead: dodging a knife and an oven at the same
    // instant would be unfair, and Gus deserves a fair run.
    this.throwIn -= dt;
    if (this.throwIn <= 0 && this.distance > 60) {
      let clearAhead = true;
      for (const o of this.obstacles) {
        if (o.x > TURKEY.x - 40 && o.x < TURKEY.x + 560) {
          clearAhead = false;
          break;
        }
      }
      if (clearAhead) {
        this.throwKnife();
        events |= EVENT_THROW;
        this.throwIn = range(this.random, THROWN_KNIFE.minInterval, THROWN_KNIFE.maxInterval);
      } else {
        this.throwIn = 0.5;
      }
    }

    const move = this.speed * dt;
    const box = this.turkeyBox();

    for (const obstacle of this.obstacles) {
      obstacle.x -= move;
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        this.stats.dodged += 1;
      }
      if (!obstacle.passed && World.overlaps(box, obstacle)) events |= this.hitObstacle(obstacle);
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.width > -80);

    for (const knife of this.knives) {
      knife.x -= (this.speed + THROWN_KNIFE.speed) * dt;
      knife.spin += dt * 14;
      if (World.overlaps(box, knife)) events |= this.hitObstacle(knife);
    }
    this.knives = this.knives.filter((k) => k.x + k.width > -80);

    for (const pickup of this.pickups) {
      pickup.x -= move;
      pickup.bob += dt * 5;
      if (!pickup.taken && World.overlaps(box, { x: pickup.x - pickup.size / 2, y: pickup.y + Math.sin(pickup.bob) * 4, width: pickup.size, height: pickup.size })) {
        pickup.taken = true;
        if (pickup.kind === 'corn') this.stats.corn += 1;
        if (pickup.kind === 'pie') this.stats.pies += 1;
        if (pickup.kind === 'feather') this.stats.feathers += 1;
        this.burst(pickup.x, pickup.y, pickup.kind === 'feather' ? '#ffd166' : '#f2c94c', 8, 140);
        events |= EVENT_PICKUP;
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -60);

    this.updateParticles(dt);

    if (this.distance >= ESCAPE_DISTANCE) {
      this.state = 'escaped';
      events |= EVENT_ESCAPED | EVENT_OVER;
      for (let i = 0; i < 5; i += 1) {
        this.burst(TURKEY.x + range(this.random, -40, 120), FIELD.groundY - range(this.random, 40, 220), pick(this.random, ['#ffd166', '#90be6d', '#e07a5f', '#f4d35e']), 10, 220);
      }
    }
    return events;
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  /** The farmer's screen position, trailing the turkey by the gap. */
  farmerX() {
    return TURKEY.x - this.gap - FARMER.width;
  }
}
