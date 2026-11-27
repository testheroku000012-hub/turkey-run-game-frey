// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot, so the frame is what a real run looks like and the same
// seed always gives the same frame.
//
// The autopilot looks ahead: it simulates the turkey's flight for half a
// second and jumps, double-jumps or slides only when the plain flight would
// run into something. That keeps it honest — it plays by the same physics
// and the same fairness rules as a human player.

import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER, World } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 14;
const KITCHEN_METRES = 710;
const END_LIMIT_SECONDS = 300;
const LOOKAHEAD = 1.45;
/** A hit closer than this is unavoidable by waiting: take the best chance. */
const IMMINENT = 0.3;

/** The turkey's box at a given feet height, sliding or standing. */
function boxAt(y, sliding) {
  const height = sliding > 0 ? TURKEY.slideHeight : TURKEY.height;
  return { x: TURKEY.x, y: y - height, width: TURKEY.width, height };
}

/**
 * Simulate the next `seconds` of flight from the turkey's current state,
 * with `firstInput` applied on the first step, and say what the turkey runs
 * into ('obstacle', 'knife' or null). Obstacles and knives scroll at the
 * world's current speed; the turkey's own jump and slide are the only
 * inputs. Pure arithmetic, no world is mutated. When the input is a jump,
 * the simulation stops shortly after the turkey lands again: what happens
 * after the landing is the next decision's job, so a jump over the first
 * fence of a pair is judged on the landing, not on the oven behind it.
 */
function lookahead(world, seconds, firstInput) {
  const t = world.turkey;
  let y = t.y;
  let vy = t.vy;
  let jumps = t.jumps;
  let sliding = t.sliding;
  let xShift = 0;
  const speed = world.speed;
  const jumping = firstInput.jump;
  let wasAirborne = false;
  let landedAt = null;
  if (firstInput.jump) {
    if (y >= FIELD.groundY && jumps === 0) {
      vy = TURKEY.jumpVelocity;
      jumps = 1;
      sliding = 0;
    } else if (jumps === 1 && vy > -200) {
      vy = TURKEY.doubleJumpVelocity;
      jumps = 2;
    }
  }
  if (firstInput.slide && y >= FIELD.groundY && sliding <= 0) sliding = TURKEY.slideTime;
  for (let time = 0; time < seconds; time += STEP) {
    vy += TURKEY.gravity * STEP;
    y += vy * STEP;
    if (y >= FIELD.groundY) {
      y = FIELD.groundY;
      vy = 0;
      jumps = 0;
      if (wasAirborne && landedAt === null) landedAt = time;
    } else {
      wasAirborne = true;
    }
    if (sliding > 0) sliding -= STEP;
    xShift += speed * STEP;
    const box = boxAt(y, sliding);
    for (const o of world.obstacles) {
      const moved = { x: o.x - xShift, y: o.y, width: o.width, height: o.height };
      if (World.overlaps(box, moved)) return 'obstacle';
    }
    for (const k of world.knives) {
      const moved = { x: k.x - xShift - 620 * time, y: k.y, width: k.width, height: k.height };
      if (World.overlaps(box, moved)) return 'knife';
    }
    if (jumping && landedAt !== null && time > landedAt + 0.35) return null;
  }
  return null;
}

/**
 * Decide this step's input. A thrown knife is handled on its own clock: it
 * arrives fast, so slide only once it is close, and never jump into it.
 * Everything else goes through the lookahead, which simulates the whole
 * jump arc — a jump is only taken when the full flight, landing included,
 * runs into nothing for the next 1.25 seconds.
 */
export function autopilot(world) {
  const t = world.turkey;
  const onGround = t.y >= FIELD.groundY;
  const front = TURKEY.x + TURKEY.width;
  let knife = null;
  for (const k of world.knives) {
    if (k.x + k.width < TURKEY.x) continue;
    if (knife === null || k.x < knife.x) knife = k;
  }
  if (knife) {
    const timeToKnife = (knife.x - front) / (world.speed + 620);
    if (timeToKnife < 0.65) {
      if (onGround) return { jump: false, slide: true };
      if (lookahead(world, LOOKAHEAD, { jump: true, slide: false }) === null) return { jump: true, slide: false };
      return { jump: false, slide: false };
    }
  }
  const plain = lookahead(world, LOOKAHEAD, { jump: false, slide: false });
  if (plain === null) return { jump: false, slide: false };
  if (plain === 'obstacle') {
    if (lookahead(world, LOOKAHEAD, { jump: true, slide: false }) === null) return { jump: true, slide: false };
    if (onGround && lookahead(world, LOOKAHEAD, { jump: false, slide: true }) === null) return { jump: false, slide: true };
    // The jump does not clear yet: wait for the window, unless the hit is
    // so close that waiting is worse than a desperate jump.
    if (lookahead(world, IMMINENT, { jump: false, slide: false }) !== null) return { jump: true, slide: false };
    return { jump: false, slide: false };
  }
  // A knife is coming but not close enough to slide under yet: wait.
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over a farmyard at dawn. play: a mid-run farmyard with an
 * oven, corn and the farmer closing in. kitchen: deep in the kitchen stage,
 * knives in the air. end: the escaped end screen after a full run.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    // The title screen runs a real run behind the overlay, steered by the
    // autopilot so Gus is still on his feet when the player arrives.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, autopilot(world));
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world)) & EVENT_OVER) break;
    }
    return { screen: world.state === 'run' ? SCREEN_PLAY : SCREEN_OVER };
  }
  if (name === 'kitchen') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (world.distance >= KITCHEN_METRES) break;
      if (world.step(STEP, autopilot(world)) & EVENT_OVER) break;
    }
    return { screen: world.state === 'run' ? SCREEN_PLAY : SCREEN_OVER };
  }
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, autopilot(world)) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER };
}
