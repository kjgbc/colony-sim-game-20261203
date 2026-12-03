// Emberfall Colony — boot, game loop and screenshot scenes.
// ?shot=start|build|harvest|thrive stages a real played-forward scene for
// screenshots; without it, the game starts on its title screen.
import { VIEW } from './config.js';
import { createWorld, stepWorld, EVENT_GOAL } from './world.js';
import { draw, SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfxDay, sfxGoal } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let world = createWorld(20261203);
let screen = SCREEN_TITLE;
let started = false;

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
  started = true;
  world.state.paused = true;
  world.state.speed = 0;
}

function restart() {
  world = createWorld(20261203);
  screen = SCREEN_TITLE;
  started = false;
}
attachInput(canvas, world, () => {
  if (!started) {
    started = true;
    screen = SCREEN_PLAY;
  }
}, restart);

let last = performance.now();
let lastDay = world.state.day;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (started && screen !== SCREEN_TITLE) {
    const event = stepWorld(world, dt);
    if (world.state.day !== lastDay) {
      lastDay = world.state.day;
      sfxDay();
    }
    if (event === EVENT_GOAL) {
      sfxGoal();
      screen = SCREEN_GOAL;
    }
    if (world.state.message && world.state.time > world.state.messageUntil) {
      world.state.message = '';
    }
  }
  draw(ctx, world.state, screen);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
