// Emberfall Colony — keyboard and mouse input.
import { buildOn, canAfford } from './world.js';
import { BUILDINGS } from './config.js';
import { buildButtonAt, plotAtPoint, speedButtonAt } from './render.js';
import { sfxBuild, sfxClick, toggleMute } from './audio.js';

export function attachInput(canvas, world, onFirstGesture, onRestart) {
  const { state, random } = world;
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    const plot = plotAtPoint(p.x, p.y);
    state.hoverPlot = plot ? state.plots[plot.row * 10 + plot.col] : null;
  });
  canvas.addEventListener('click', (event) => {
    onFirstGesture();
    const p = canvasPoint(event);
    // Mute toggle, top right.
    if (p.x > 1212 && p.x < 1252 && p.y > 12 && p.y < 40) {
      toggleMute();
      return;
    }
    const speed = speedButtonAt(p.x, p.y);
    if (speed !== null && speed !== undefined) {
      state.speed = speed;
      state.paused = speed === 0;
      sfxClick();
      return;
    }
    const buildId = buildButtonAt(p.x, p.y);
    if (buildId) {
      state.buildPick = state.buildPick === buildId ? null : buildId;
      state.buildMenuOpen = true;
      sfxClick();
      return;
    }
    const plot = plotAtPoint(p.x, p.y);
    if (plot) {
      const target = state.plots[plot.row * 10 + plot.col];
      if (state.buildPick && !target.building) {
        const msg = buildOn(state, random, plot.col, plot.row, state.buildPick);
        state.message = msg;
        state.messageUntil = state.time + 4;
        if (msg.startsWith('Built')) {
          sfxBuild();
          state.buildPick = null;
        } else {
          sfxClick();
        }
      } else {
        state.selected = { col: plot.col, row: plot.row };
        sfxClick();
      }
      return;
    }
    // Clicking a colonist's name tag area is handled by plot clicks; anywhere
    // else clears the selection.
    state.selected = null;
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      state.paused = !state.paused;
      state.speed = state.paused ? 0 : 1;
    } else if (event.key === '1') {
      state.speed = 1;
      state.paused = false;
    } else if (event.key === '3') {
      state.speed = 3;
      state.paused = false;
    } else if (event.key === 'b' || event.key === 'B') {
      state.buildMenuOpen = !state.buildMenuOpen;
    } else if (event.key === 'm' || event.key === 'M') {
      toggleMute();
    } else if (event.key === 'r' || event.key === 'R') {
      onRestart();
    } else if (event.key === 'Escape') {
      state.buildPick = null;
      state.selected = null;
    }
  });
  return { canAfford };
}
export { BUILDINGS };
