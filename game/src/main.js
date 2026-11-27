// Gobble Run — the game loop: screens, input, sound and the fixed-step
// simulation. Opens on the title screen; Space or a click starts the run.
// With ?shot=start|play|kitchen|end&seed=N it stages one deterministic
// screenshot scene instead and draws it once.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_THROW, World } from './world.js';
import { Renderer, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const world = new World(seed);
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();

let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}
let lastTime = 0;
let accumulator = 0;

function fitCanvas() {
  renderer.resize(window.innerWidth, window.innerHeight);
}

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just does not persist.
    }
  }
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  sounds.unlock();
  sounds.click();
  sounds.startMusic();
  announce('Gus is running! Jump the ovens, slide under the knives, reach the forest gate.');
}

function endRun() {
  saveBest();
  screen = SCREEN_OVER;
  sounds.stopMusic();
  if (world.state === 'escaped') {
    sounds.escaped();
    announce(`Escaped! Gus ran ${Math.floor(world.distance)} metres and scored ${world.score}.`);
  } else {
    sounds.caught();
    announce(`Caught! The farmer got Gus after ${Math.floor(world.distance)} metres. Score ${world.score}.`);
  }
}

function handleInput() {
  if (input.mutePressed) {
    sounds.unlock();
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    if (input.anyPressed || input.startPressed) startRun();
    return;
  }
  if (screen === SCREEN_PLAY) {
    if (input.pausePressed) {
      screen = SCREEN_PAUSE;
      sounds.stopMusic();
      announce('Paused.');
      return;
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.pausePressed || input.anyPressed) {
      screen = SCREEN_PLAY;
      sounds.startMusic();
      announce('Running again.');
    }
    return;
  } else if (screen === SCREEN_OVER) {
    if (input.restartPressed || input.anyPressed) startRun();
    return;
  }
  if (input.restartPressed) startRun();
}

function frame(time) {
  requestAnimationFrame(frame);
  const delta = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  handleInput();
  if (screen === SCREEN_PLAY) {
    accumulator += delta;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, { jump: input.jumpPressed, slide: input.slidePressed });
      if (events & EVENT_PICKUP) sounds.pickup('corn');
      if (events & EVENT_HIT) sounds.hit();
      if (events & EVENT_THROW) sounds.knifeThrow();
      if (events & EVENT_OVER) {
        endRun();
        break;
      }
    }
    // Edge-triggered jump/slide sounds, once per press.
    if (input.jumpPressed && world.turkey.jumps > 0) sounds.jump();
    if (input.slidePressed && world.turkey.sliding > 0) sounds.slide();
  } else if (screen === SCREEN_TITLE) {
    world.time += delta;
  } else if (screen === SCREEN_OVER) {
    world.time += delta;
  }
  renderer.draw(world, screen, { best });
  input.endFrame();
}

if (shotName) {
  // Screenshot mode: stage the scene and freeze it. The frame loop only
  // redraws (the title and end screens pulse with world.time); the world
  // never steps again, so the captured frame is exactly the staged scene.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (staged.screen === SCREEN_OVER) saveBest();
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  renderer.draw(world, screen, { best });
  const frozenFrame = (time) => {
    requestAnimationFrame(frozenFrame);
    const delta = Math.min(0.1, (time - lastTime) / 1000 || 0);
    lastTime = time;
    world.time += delta;
    renderer.draw(world, screen, { best });
  };
  requestAnimationFrame(frozenFrame);
} else {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  announce('Gobble Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}
