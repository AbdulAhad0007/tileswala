export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Cell {
  row: number;
  col: number;
}

export interface RectBounds {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

export interface Clue {
  cell: Cell;
  targetArea: number;
}

export interface PlacedRect {
  bounds: RectBounds;
  clue: Clue;
  colorIndex: number;
}

export interface PuzzleLevel {
  gridSize: number;
  difficulty: Difficulty;
  levelNumber: number;
  clues: Clue[];
  solution: RectBounds[];
  isBoss: boolean;
}

export type GameModeId =
  | 'classic'
  | 'time_attack'
  | 'survival'
  | 'perfect_solve'
  | 'relax'
  | 'daily'
  | 'boss';

export interface GameModeSpec {
  id: GameModeId;
  title: string;
  description: string;
  hasTimer: boolean;
  maxMistakes: number;
  allowHints: boolean;
}

export const GAME_MODES: GameModeSpec[] = [
  { id: 'classic', title: 'Classic', description: '12,000 levels across 4 grid sizes', hasTimer: true, maxMistakes: 3, allowHints: true },
  { id: 'time_attack', title: 'Time Attack', description: 'Beat the clock before time runs out', hasTimer: true, maxMistakes: 3, allowHints: true },
  { id: 'survival', title: 'Survival', description: 'One mistake ends the run — stay sharp', hasTimer: true, maxMistakes: 1, allowHints: false },
  { id: 'perfect_solve', title: 'Perfect Solve', description: 'Zero mistakes, zero hints for 3★ mastery', hasTimer: true, maxMistakes: 1, allowHints: false },
  { id: 'relax', title: 'Relax (No Timer)', description: 'No countdown, no pressure — pure logic', hasTimer: false, maxMistakes: 99, allowHints: true },
  { id: 'daily', title: 'Daily Challenge', description: 'One global seeded puzzle every 24 hours', hasTimer: true, maxMistakes: 3, allowHints: true },
  { id: 'boss', title: 'Boss Levels', description: 'Every 50th level: strict timer, 1 mistake, no hints', hasTimer: true, maxMistakes: 1, allowHints: false },
];

export const SUPPORTED_GRID_SIZES = [3, 4, 6, 10] as const;

export type DragValidation =
  | { type: 'valid'; clue: Clue; area: number }
  | { type: 'incomplete'; currentArea: number; targetArea: number | null }
  | { type: 'invalid'; reason: string };

export function rectWidth(r: RectBounds): number {
  return r.right - r.left + 1;
}

export function rectHeight(r: RectBounds): number {
  return r.bottom - r.top + 1;
}

export function rectArea(r: RectBounds): number {
  return rectWidth(r) * rectHeight(r);
}

export function rectContains(r: RectBounds, c: Cell): boolean {
  return c.row >= r.top && c.row <= r.bottom && c.col >= r.left && c.col <= r.right;
}

export function rectOverlaps(a: RectBounds, b: RectBounds): boolean {
  return a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
}

function rectEquals(a: RectBounds, b: RectBounds): boolean {
  return a.top === b.top && a.left === b.left && a.bottom === b.bottom && a.right === b.right;
}

// Deterministic Mulberry32 PRNG
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, minInclusive: number, maxExclusive: number): number {
  return minInclusive + Math.floor(rng() * (maxExclusive - minInclusive));
}

function partitionRect(
  rect: RectBounds,
  minArea: number,
  maxArea: number,
  difficulty: Difficulty,
  rng: () => number,
  out: RectBounds[]
): void {
  const w = rectWidth(rect);
  const h = rectHeight(rect);
  const area = w * h;
  const canSplitH = h >= 2;
  const canSplitV = w >= 2;
  const mustSplit = area > maxArea;
  const stopChance = difficulty === 'EASY' ? 0.35 : difficulty === 'MEDIUM' ? 0.25 : 0.15;

  if ((!canSplitH && !canSplitV) || (!mustSplit && area <= maxArea && rng() < stopChance)) {
    out.push(rect);
    return;
  }

  const splitHorizontal =
    canSplitH && canSplitV
      ? h > w
        ? true
        : w > h
        ? false
        : rng() < 0.5
      : canSplitH;

  if (splitHorizontal) {
    const validCuts: number[] = [];
    for (let cut = rect.top; cut < rect.bottom; cut++) {
      const topArea = (cut - rect.top + 1) * w;
      const botArea = (rect.bottom - cut) * w;
      if (topArea >= minArea && botArea >= minArea) validCuts.push(cut);
    }
    if (validCuts.length === 0) {
      out.push(rect);
      return;
    }
    const cut = validCuts[nextInt(rng, 0, validCuts.length)];
    partitionRect({ ...rect, bottom: cut }, minArea, maxArea, difficulty, rng, out);
    partitionRect({ ...rect, top: cut + 1 }, minArea, maxArea, difficulty, rng, out);
  } else {
    const validCuts: number[] = [];
    for (let cut = rect.left; cut < rect.right; cut++) {
      const leftArea = h * (cut - rect.left + 1);
      const rightArea = h * (rect.right - cut);
      if (leftArea >= minArea && rightArea >= minArea) validCuts.push(cut);
    }
    if (validCuts.length === 0) {
      out.push(rect);
      return;
    }
    const cut = validCuts[nextInt(rng, 0, validCuts.length)];
    partitionRect({ ...rect, right: cut }, minArea, maxArea, difficulty, rng, out);
    partitionRect({ ...rect, left: cut + 1 }, minArea, maxArea, difficulty, rng, out);
  }
}

export function generateLevel(difficulty: Difficulty, gridSize: number, levelNumber: number): PuzzleLevel {
  const diffOrd = difficulty === 'EASY' ? 0 : difficulty === 'MEDIUM' ? 1 : 2;
  const seed = diffOrd * 1_000_000 + gridSize * 10_000 + levelNumber;
  return generateFromSeed(seed, difficulty, gridSize, levelNumber);
}

export function generateDailyPuzzle(date: Date = new Date()): PuzzleLevel {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const seed = y * 10_000 + m * 100 + d;
  const dow = date.getDay(); // 0=Sun..6=Sat
  const gridSize = dow === 1 || dow === 2 ? 4 : dow === 3 || dow === 4 || dow === 5 ? 6 : 10;
  const difficulty: Difficulty = d % 3 === 0 ? 'HARD' : d % 3 === 1 ? 'EASY' : 'MEDIUM';
  const puzzle = generateFromSeed(seed, difficulty, gridSize, m * 31 + d);
  return { ...puzzle, isBoss: false };
}

export function generateFromSeed(
  seed: number,
  difficulty: Difficulty,
  gridSize: number,
  levelNumber: number
): PuzzleLevel {
  const rng = createRng(seed);
  const maxArea =
    difficulty === 'EASY'
      ? Math.min(gridSize, 4)
      : difficulty === 'MEDIUM'
      ? Math.min(gridSize * 2, 8)
      : Math.min(gridSize * 2, 12);
  const minArea = difficulty === 'HARD' ? 3 : 2;

  const fullBoard: RectBounds = { top: 0, left: 0, bottom: gridSize - 1, right: gridSize - 1 };
  const solutionRects: RectBounds[] = [];
  partitionRect(fullBoard, minArea, maxArea, difficulty, rng, solutionRects);

  const clues: Clue[] = solutionRects.map((rect) => {
    const r =
      difficulty === 'EASY'
        ? Math.floor((rect.top + rect.bottom) / 2)
        : difficulty === 'MEDIUM'
        ? nextInt(rng, rect.top, rect.bottom + 1)
        : rng() < 0.5
        ? rect.top
        : rect.bottom;
    const c =
      difficulty === 'EASY'
        ? Math.floor((rect.left + rect.right) / 2)
        : difficulty === 'MEDIUM'
        ? nextInt(rng, rect.left, rect.right + 1)
        : rng() < 0.5
        ? rect.left
        : rect.right;
    return { cell: { row: r, col: c }, targetArea: rectArea(rect) };
  });

  return {
    gridSize,
    difficulty,
    levelNumber,
    clues,
    solution: solutionRects,
    isBoss: levelNumber > 0 && levelNumber % 50 === 0,
  };
}

export function validateDrag(
  start: Cell,
  end: Cell,
  puzzle: PuzzleLevel,
  placed: PlacedRect[]
): DragValidation {
  const bounds: RectBounds = {
    top: Math.min(start.row, end.row),
    left: Math.min(start.col, end.col),
    bottom: Math.max(start.row, end.row),
    right: Math.max(start.col, end.col),
  };

  if (placed.some((p) => rectOverlaps(p.bounds, bounds))) {
    return { type: 'invalid', reason: 'Overlaps existing rectangle' };
  }

  const enclosed = puzzle.clues.filter((c) => rectContains(bounds, c.cell));
  const area = rectArea(bounds);

  if (enclosed.length === 0) {
    return { type: 'incomplete', currentArea: area, targetArea: null };
  }
  if (enclosed.length > 1) {
    return { type: 'invalid', reason: 'Contains multiple numbers' };
  }

  const clue = enclosed[0];
  if (area === clue.targetArea) {
    return { type: 'valid', clue, area };
  }
  if (area < clue.targetArea) {
    return { type: 'incomplete', currentArea: area, targetArea: clue.targetArea };
  }
  return { type: 'invalid', reason: `Area ${area} exceeds ${clue.targetArea}` };
}

export function isBoardSolved(puzzle: PuzzleLevel, placed: PlacedRect[]): boolean {
  return placed.reduce((acc, p) => acc + rectArea(p.bounds), 0) === puzzle.gridSize * puzzle.gridSize;
}

export function getHintRect(puzzle: PuzzleLevel, placed: PlacedRect[]): RectBounds | null {
  return puzzle.solution.find((sol) => !placed.some((p) => rectEquals(p.bounds, sol))) ?? null;
}

export function getParTimeSeconds(
  gridSize: number,
  difficulty: Difficulty,
  isBoss: boolean,
  modeId: GameModeId
): number {
  const base = gridSize === 3 ? 30 : gridSize === 4 ? 60 : gridSize === 6 ? 150 : 360;
  const diffMult = difficulty === 'EASY' ? 1.0 : difficulty === 'MEDIUM' ? 1.15 : 1.3;
  const modeMult = isBoss ? 0.75 : modeId === 'time_attack' ? 0.8 : 1.0;
  return Math.max(20, Math.floor(base * diffMult * modeMult));
}

export function calculateStars(elapsedSeconds: number, parSeconds: number, mistakes: number, hintsUsed: number): number {
  if (mistakes === 0 && hintsUsed === 0 && elapsedSeconds <= parSeconds) return 3;
  if (mistakes <= 1 && elapsedSeconds <= Math.floor(parSeconds * 1.4)) return 2;
  return 1;
}

export function calculateScore(
  gridSize: number,
  difficulty: Difficulty,
  elapsedSeconds: number,
  parSeconds: number,
  mistakes: number,
  maxCombo: number,
  hintsUsed: number
): number {
  const diffOrd = difficulty === 'EASY' ? 1 : difficulty === 'MEDIUM' ? 2 : 3;
  const base = gridSize * 12 * diffOrd;
  const timeBonus = Math.max(0, Math.floor((parSeconds - elapsedSeconds) * 1.5));
  const comboBonus = maxCombo * 10;
  const penalty = mistakes * 20 + hintsUsed * 15;
  return Math.max(25, base + timeBonus + comboBonus - penalty);
}

export function calculateCoinsEarned(stars: number, isBoss: boolean, isDaily: boolean): number {
  return stars * 10 + (isBoss ? 50 : 0) + (isDaily ? 25 : 0);
}
