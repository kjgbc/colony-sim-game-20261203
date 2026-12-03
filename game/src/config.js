// Emberfall Colony — configuration: canvas, map, buildings, colonists.
// An original colony sim on a volcanic ash plain. All art is drawn in code;
// no images, fonts or sounds are loaded from anywhere.
export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = 52;
export const BOTTOM_BAR = 44;
export const PANEL_X = 884;
export const MAP = { x: 16, y: TOP_BAR + 12, cols: 10, rows: 6, cell: 84, gap: 4 };
export const DAY_SECONDS = 30; // one game day at 1x speed
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 5;

// Building types: id, name, glyph, colour, cost, what it produces each day,
// power use, water use, housing, jobs. Costs are in Wood/Stone/Metal.
export const BUILDINGS = {
  habitat: { name: 'Habitat', glyph: '⌂', color: '#e8a34c', cost: { wood: 10, stone: 0, metal: 0 }, power: 1, water: 1, housing: 3, jobs: 0, produce: {} },
  farm: { name: 'Farm', glyph: '✿', color: '#7fb069', cost: { wood: 8, stone: 4, metal: 0 }, power: 0, water: 2, housing: 0, jobs: 2, produce: { food: 8 } },
  lumber: { name: 'Lumber Camp', glyph: '♣', color: '#8a6b46', cost: { wood: 6, stone: 0, metal: 0 }, power: 0, water: 0, housing: 0, jobs: 2, produce: { wood: 10 } },
  mine: { name: 'Mine', glyph: '⛏', color: '#9aa5b1', cost: { wood: 0, stone: 10, metal: 0 }, power: 2, water: 0, housing: 0, jobs: 2, produce: { stone: 8, metal: 4 } },
  well: { name: 'Well', glyph: '≈', color: '#5aa9e6', cost: { wood: 0, stone: 6, metal: 0 }, power: 0, water: 0, housing: 0, jobs: 0, produce: { water: 12 } },
  solar: { name: 'Solar Array', glyph: '☀', color: '#f2c14e', cost: { wood: 4, stone: 4, metal: 2 }, power: -6, water: 0, housing: 0, jobs: 0, produce: {} },
  workshop: { name: 'Workshop', glyph: '⚒', color: '#c77dff', cost: { wood: 12, stone: 8, metal: 0 }, power: 2, water: 0, housing: 0, jobs: 2, produce: { metal: 6 } },
};
export const BUILD_ORDER = ['habitat', 'farm', 'lumber', 'mine', 'well', 'solar', 'workshop'];

export const COLONIST_NAMES = ['Mara', 'Ilya', 'Sef', 'Dara', 'Okon', 'Lian', 'Tove', 'Rin', 'Bram', 'Noor', 'Kito', 'Asha', 'Fen', 'Yara'];
export const COLONIST_COLORS = ['#e07a5f', '#81b29a', '#f2cc8f', '#6d9dc5', '#c08497', '#90be6d', '#f28482', '#84a59d', '#e9c46a', '#b5838d', '#8ecae6', '#ffb703', '#a3b18a', '#f4a261'];
export const JOBS = ['Farmer', 'Lumberjack', 'Miner', 'Engineer', 'Keeper', 'Builder'];

// Objective: reach this many colonists and this much stored food.
export const GOAL_POP = 12;
export const GOAL_FOOD = 250;
