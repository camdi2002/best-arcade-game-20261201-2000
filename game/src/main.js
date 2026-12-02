// Entrypoint for SOLSTICE LANCE: wires canvas, fixed-timestep loop, input, audio, and shot mode.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { renderGame } from './render.js';
import { prepareShotScene } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('arcade-canvas');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed')) || 1;

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(audio, seedParam);

if (shotName) {
  prepareShotScene(world, shotName, seedParam);
  renderGame(ctx, world);
  window.__SOLSTICE_SHOT_READY = shotName;
} else {
  const FIXED_DT = 1 / 60;
  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += elapsed;

    while (accumulator >= FIXED_DT) {
      stepWorld(world, input, FIXED_DT);
      input.endFrame();
      accumulator -= FIXED_DT;
    }

    renderGame(ctx, world);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
