// Emberfall Colony — simulation state and rules.
// A day is DAY_SECONDS of real time at 1x. Each day every staffed building
// produces, every colonist eats and drinks, and the colony grows, stalls or
// starves for reasons the player can see coming.
import { BUILDINGS, COLONIST_COLORS, COLONIST_NAMES, DAY_SECONDS, GOAL_FOOD, GOAL_POP, JOBS, MAP, SEASONS, SEASON_DAYS } from './config.js';
import { mulberry32 } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL = 1;

function plotCentre(col, row) {
  return {
    x: MAP.x + col * (MAP.cell + MAP.gap) + MAP.cell / 2,
    y: MAP.y + row * (MAP.cell + MAP.gap) + MAP.cell / 2,
  };
}
function plotAt(state, col, row) {
  return state.plots[row * MAP.cols + col];
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const state = {
    seed,
    day: 1,
    dayTime: 0, // seconds into the current day
    speed: 1, // 0 paused, 1, 3
    paused: false,
    res: { wood: 24, stone: 16, metal: 4, food: 40, water: 30 },
    powerMade: 0,
    powerUsed: 0,
    log: [],
    plots: [],
    colonists: [],
    selected: null, // {col,row} or {colonist} or null
    buildPick: null, // building id chosen in the build menu
    buildMenuOpen: false,
    goalMet: false,
    starvingDays: 0,
    surplusDays: 0,
    nextColonist: 6,
    message: '',
    messageUntil: 0,
    time: 0,
  };
  for (let row = 0; row < MAP.rows; row += 1) {
    for (let col = 0; col < MAP.cols; col += 1) {
      state.plots.push({ col, row, building: null, level: 0, built: false });
    }
  }
  // Starting settlement, laid out like a small designed town.
  const start = [
    [2, 2, 'habitat'], [3, 2, 'habitat'], [5, 2, 'farm'], [6, 2, 'farm'],
    [2, 3, 'lumber'], [4, 3, 'well'], [6, 3, 'mine'], [3, 4, 'solar'],
  ];
  for (const [col, row, type] of start) {
    const p = plotAt(state, col, row);
    p.building = type;
    p.built = true;
  }
  // Six founders, each with a job and a home plot to walk from.
  const jobs = ['Farmer', 'Farmer', 'Lumberjack', 'Miner', 'Keeper', 'Builder'];
  for (let i = 0; i < 6; i += 1) {
    const home = plotAt(state, 2 + (i % 2), 2);
    const c = plotCentre(home.col, home.row);
    state.colonists.push({
      id: i,
      name: COLONIST_NAMES[i],
      color: COLONIST_COLORS[i],
      job: jobs[i],
      x: c.x + (random() - 0.5) * 30,
      y: c.y + (random() - 0.5) * 30,
      tx: c.x,
      ty: c.y,
      work: null,
      workTimer: 0,
      state: 'walk',
      speed: 26 + random() * 14,
    });
  }
  assignJobs(state, random);
  addLog(state, 'Day 1 — Emberfall Colony founded. Six settlers, one well, and a long winter ahead.');
  return { state, random };
}

function staffedCount(state, type) {
  let n = 0;
  for (const c of state.colonists) if (c.work === type) n += 1;
  return n;
}

// Give every colonist a workplace: fill each building's jobs first, the rest
// become Builders who wander and help wherever work is happening.
export function assignJobs(state, random) {
  const workplaces = [];
  for (const p of state.plots) {
    if (!p.built || !p.building) continue;
    const jobs = BUILDINGS[p.building].jobs;
    for (let i = 0; i < jobs; i += 1) workplaces.push(p.building);
  }
  const shuffled = [...state.colonists];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  shuffled.forEach((c, i) => {
    c.work = workplaces[i] ?? null;
    c.job = c.work === 'farm' ? 'Farmer' : c.work === 'lumber' ? 'Lumberjack' : c.work === 'mine' ? 'Miner' : c.work === 'well' ? 'Keeper' : c.work === 'workshop' ? 'Engineer' : 'Builder';
  });
}

export function housingCap(state) {
  let cap = 0;
  for (const p of state.plots) if (p.built && p.building === 'habitat') cap += BUILDINGS.habitat.housing;
  return cap;
}
export function powerBalance(state) {
  let made = 0;
  let used = 0;
  for (const p of state.plots) {
    if (!p.built || !p.building) continue;
    const b = BUILDINGS[p.building];
    if (b.power < 0) made += -b.power;
    else used += b.power;
  }
  return { made, used };
}
export function waterBalance(state) {
  let made = 0;
  let used = 0;
  for (const p of state.plots) {
    if (!p.built || !p.building) continue;
    const b = BUILDINGS[p.building];
    if (p.building === 'well') made += b.produce.water;
    used += b.water;
  }
  return { made, used };
}

export function addLog(state, text) {
  state.log.unshift(`Day ${state.day} — ${text}`);
  if (state.log.length > 7) state.log.length = 7;
}

export function canAfford(state, type) {
  const cost = BUILDINGS[type].cost;
  return state.res.wood >= cost.wood && state.res.stone >= cost.stone && state.res.metal >= cost.metal;
}
export function buildCostText(type) {
  const cost = BUILDINGS[type].cost;
  const parts = [];
  if (cost.wood) parts.push(`${cost.wood} Wood`);
  if (cost.stone) parts.push(`${cost.stone} Stone`);
  if (cost.metal) parts.push(`${cost.metal} Metal`);
  return parts.length ? parts.join(' + ') : 'Free';
}

// Place a building on an empty plot. Returns a message for the player.
export function buildOn(state, random, col, row, type) {
  const p = plotAt(state, col, row);
  if (!p || p.building) return 'That plot is already built on.';
  if (!canAfford(state, type)) return `Not enough resources for a ${BUILDINGS[type].name}.`;
  const cost = BUILDINGS[type].cost;
  state.res.wood -= cost.wood;
  state.res.stone -= cost.stone;
  state.res.metal -= cost.metal;
  p.building = type;
  p.built = true;
  assignJobs(state, random);
  addLog(state, `Built a ${BUILDINGS[type].name} on plot ${col + 1},${row + 1}.`);
  return `Built a ${BUILDINGS[type].name}.`;
}

// One full game day: production, consumption, growth, starvation.
function endOfDay(world) {
  const { state, random } = world;
  const power = powerBalance(state);
  const powered = power.made >= power.used;
  const seasonIndex = Math.floor((state.day - 1) / SEASON_DAYS) % 4;
  const season = SEASONS[seasonIndex];
  let produced = {};
  for (const p of state.plots) {
    if (!p.built || !p.building) continue;
    const b = BUILDINGS[p.building];
    const staff = staffedCount(state, p.building);
    if (b.jobs > 0 && staff === 0) continue;
    if (b.power > 0 && !powered) continue;
    for (const [res, amt] of Object.entries(b.produce)) {
      // One worker runs the building at full rate; extra hands add half each.
      let n = Math.round(amt * (1 + 0.5 * (staff - 1)));
      if (p.building === 'farm' && season === 'Winter') n = Math.ceil(n / 2);
      state.res[res] += n;
      produced[res] = (produced[res] ?? 0) + n;
    }
  }
  const pop = state.colonists.length;
  const foodNeed = pop * 3;
  const waterNeed = pop * 1;
  state.res.food -= foodNeed;
  state.res.water -= waterNeed;
  if (state.res.food < 0) {
    state.starvingDays += 1;
    state.res.food = 0;
    addLog(state, `Hunger! The colony ate through its food (${state.starvingDays} day${state.starvingDays > 1 ? 's' : ''} starving). Build more Farms.`);
  } else {
    state.starvingDays = 0;
  }
  if (state.res.water < 0) {
    state.res.water = 0;
    addLog(state, 'The wells ran dry — colonists went thirsty. Build another Well.');
  }
  // Growth: three fed days in a row and a free bed brings a new settler.
  if (state.res.food > 20 && state.starvingDays === 0) {
    state.surplusDays += 1;
  } else {
    state.surplusDays = 0;
  }
  if (state.surplusDays >= 3 && state.colonists.length < housingCap(state) && state.nextColonist < COLONIST_NAMES.length) {
    const i = state.nextColonist;
    state.nextColonist += 1;
    const home = plotAt(state, 2, 2);
    const c = plotCentre(home.col, home.row);
    state.colonists.push({
      id: i, name: COLONIST_NAMES[i], color: COLONIST_COLORS[i], job: 'Builder',
      x: c.x, y: c.y, tx: c.x, ty: c.y, work: null, workTimer: 0, state: 'walk', speed: 30,
    });
    assignJobs(state, random);
    state.surplusDays = 0;
    addLog(state, `A new settler arrived: ${COLONIST_NAMES[i]} joined the colony.`);
  }
  const producedList = Object.entries(produced).map(([res, n]) => `${n} ${res}`);
  if (producedList.length) addLog(state, `Harvest: ${producedList.join(', ')}.`);
  state.day += 1;
  state.dayTime = 0;
  if (!state.goalMet && state.colonists.length >= GOAL_POP && state.res.food >= GOAL_FOOD) {
    state.goalMet = true;
    addLog(state, 'GOAL REACHED — 12 colonists and 250 Food. Emberfall thrives!');
    return EVENT_GOAL;
  }
  return EVENT_NONE;
}

// Advance the simulation by dt seconds of real time. Returns an event flag.
export function stepWorld(world, dt) {
  const { state } = world;
  if (state.paused || state.speed === 0) return EVENT_NONE;
  const scaled = dt * state.speed;
  state.time += scaled;
  state.dayTime += scaled;
  // Colonists walk: pick a work plot, walk to it, work there a while, wander.
  for (const c of state.colonists) {
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const v = c.speed * scaled;
      c.x += (dx / dist) * Math.min(v, dist);
      c.y += (dy / dist) * Math.min(v, dist);
      c.state = 'walk';
    } else if (c.state === 'walk') {
      c.state = 'work';
      c.workTimer = 2 + world.random() * 4;
    } else {
      c.workTimer -= scaled;
      if (c.workTimer <= 0) {
        // Head for a workplace of their job, or a random plot to look busy.
        const targets = state.plots.filter((p) => p.built && p.building && (p.building === c.work || c.work === null));
        const t = targets.length ? targets[Math.floor(world.random() * targets.length)] : state.plots[Math.floor(world.random() * state.plots.length)];
        const centre = plotCentre(t.col, t.row);
        c.tx = centre.x + (world.random() - 0.5) * 44;
        c.ty = centre.y + (world.random() - 0.5) * 44;
        c.state = 'walk';
      }
    }
  }
  let event = EVENT_NONE;
  if (state.dayTime >= DAY_SECONDS) {
    event = endOfDay(world);
  }
  return event;
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % 4];
}
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
export function plotCentreOf(col, row) {
  return plotCentre(col, row);
}
