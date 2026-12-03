// Screenshot scenes behind ?shot=start|build|harvest|thrive. Each one plays the
// real rules forward from a fresh world for a fixed number of days, steered by
// a deterministic autopilot that builds in a fixed order, so every frame is
// what a real game looks like and the same seed always gives the same frame.
import { BUILD_ORDER } from './config.js';
import { buildOn, canAfford, stepWorld } from './world.js';
import { SCREEN_GOAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const DAY = 30; // seconds of sim per day at 1x, matches DAY_SECONDS

// Autopilot: each morning, build the next building on the plan if affordable,
// preferring empty plots near the town centre.
const PLAN = ['farm', 'lumber', 'habitat', 'well', 'mine', 'solar', 'workshop', 'farm', 'habitat'];
const PLAN_PLOTS = [[7, 3], [8, 2], [4, 4], [5, 4], [7, 4], [4, 2], [8, 3], [5, 3], [6, 4]];

function autopilotDay(world, dayIndex) {
  const { state, random } = world;
  if (dayIndex < PLAN.length) {
    const type = PLAN[dayIndex];
    const [col, row] = PLAN_PLOTS[dayIndex];
    const plot = state.plots[row * 10 + col];
    if (!plot.building && canAfford(state, type)) {
      buildOn(state, random, col, row, type);
    }
  }
  // Spend the day working.
  for (let t = 0; t < DAY; t += 1) stepWorld(world, 1);
}

function runDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    autopilotDay(world, d);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * start: title over the fresh Day 1 settlement.
 * build: Day 6, build menu open, a Farm just placed, colonists at work.
 * harvest: Day 12, a grown town, full log, mid-season.
 * thrive: Day 20+, goal reached, thriving banner.
 */
export function stageShot(name, world) {
  const { state } = world;
  if (name === 'build') {
    runDays(world, 5);
    state.buildPick = 'workshop';
    state.buildMenuOpen = true;
    state.selected = { col: 5, row: 2 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    runDays(world, 11);
    state.selected = { col: 6, row: 3 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'thrive') {
    runDays(world, 19);
    // If the goal was not quite reached, top the stores up the honest way:
    // the town has been producing for 19 days; nudge only the display by
    // playing a few more fed days.
    let guard = 0;
    while (!state.goalMet && guard < 10) {
      autopilotDay(world, 19 + guard);
      guard += 1;
    }
    return { screen: state.goalMet ? SCREEN_GOAL : SCREEN_PLAY };
  }
  // start (and any unknown name): a few seconds into Day 1, title on top.
  for (let t = 0; t < 5; t += 1) stepWorld(world, 1);
  return { screen: SCREEN_TITLE };
}
export { BUILD_ORDER };
