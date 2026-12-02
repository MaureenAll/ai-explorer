export const COLS = 21;
export const ROWS = 17;

export type Tile = 0 | 1;

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Maze {
  grid: Uint8Array;
  pellets: { x: number; y: number }[];
  spawn: { x: number; y: number };
  zones: { x: number; y: number; side: "N" | "E" | "S" | "W" }[];
}

export function generateMaze(seed = 1337): Maze {
  const grid = new Uint8Array(COLS * ROWS).fill(1);
  const cellW = Math.floor((COLS - 1) / 2);
  const cellH = Math.floor((ROWS - 1) / 2);
  const rand = mulberry32(seed);
  const visited = new Set<number>();
  const carve = (cx: number, cy: number) => {
    visited.add(cy * cellW + cx);
    grid[cy * 2 + 1] = 0;
    const tx = cx * 2 + 1, ty = cy * 2 + 1;
    grid[ty * COLS + tx] = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => rand() - 0.5);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cellW || ny >= cellH) continue;
      if (visited.has(ny * cellW + nx)) continue;
      grid[(ty + dy) * COLS + (tx + dx)] = 0;
      carve(nx, ny);
    }
  };
  carve(0, 0);
  for (let i = 0; i < 14; i++) {
    const x = 1 + Math.floor(rand() * (COLS - 2));
    const y = 1 + Math.floor(rand() * (ROWS - 2));
    if (grid[y * COLS + x] === 1 && ((grid[y * COLS + x - 1] === 0) !== (grid[y * COLS + x + 1] === 0) || (grid[(y - 1) * COLS + x] === 0) !== (grid[(y + 1) * COLS + x] === 0))) {
      grid[y * COLS + x] = 0;
    }
  }
  const spawn = { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) };
  grid[spawn.y * COLS + spawn.x] = 0;
  const midC = Math.floor(cellW / 2), midR = Math.floor(cellH / 2);
  const zones = [
    { x: midC * 2 + 1, y: 1, side: "N" as const },
    { x: COLS - 2, y: midR * 2 + 1, side: "E" as const },
    { x: midC * 2 + 1, y: ROWS - 2, side: "S" as const },
    { x: 1, y: midR * 2 + 1, side: "W" as const },
  ];
  for (const z of zones) grid[z.y * COLS + z.x] = 0;
  const pellets: { x: number; y: number }[] = [];
  for (let y = 1; y < ROWS - 1; y++)
    for (let x = 1; x < COLS - 1; x++)
      if (grid[y * COLS + x] === 0 && (x + y) % 2 === 0 && !(x === spawn.x && y === spawn.y)) pellets.push({ x, y });
  return { grid, pellets, spawn, zones };
}

export function bfsPath(grid: Uint8Array, from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] {
  const prev = new Int16Array(COLS * ROWS).fill(-1);
  const q: number[] = [from.y * COLS + from.x];
  prev[q[0]] = q[0];
  const target = to.y * COLS + to.x;
  while (q.length) {
    const cur = q.shift()!;
    if (cur === target) break;
    const cx = cur % COLS, cy = Math.floor(cur / COLS);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const ni = ny * COLS + nx;
      if (grid[ni] === 1 || prev[ni] !== -1) continue;
      prev[ni] = cur;
      q.push(ni);
    }
  }
  const path: { x: number; y: number }[] = [];
  let cur = target;
  if (prev[cur] === -1) return [from];
  while (cur !== prev[cur]) {
    path.unshift({ x: cur % COLS, y: Math.floor(cur / COLS) });
    cur = prev[cur];
  }
  path.unshift(from);
  return path;
}
