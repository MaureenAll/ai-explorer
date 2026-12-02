import { AvatarSpec, QUESTIONS, Question } from "../../shared/content";
import { Maze, bfsPath } from "./maze";

export interface SimAvatar {
  id: string;
  spec: AvatarSpec;
  tile: { x: number; y: number };
  px: number;
  py: number;
  path: { x: number; y: number }[];
  zone: number;
  stage: number;
  bob: number;
  answered: boolean;
}

const NAMES = ["NOVA", "ORION", "VEGA", "LYRA", "KEPLER", "RIGEL", "ATLAS", "LUNA", "HALLEY", "POLARIS", "ECLIPSE", "COMET", "ZENITH", "ASTRA", "QUARK", "SOL", "Io", "TITAN", "MIRA", "DRACO"];
const SILS = ["orb", "pod", "drone", "sat", "rover", "astro"] as const;
const COLS8 = ["#6EE7FF", "#8B7CFF", "#FF7A3C", "#7CFC9A", "#FF6EC7", "#FFD166", "#F8F9FA", "#5CE1E6"];
const ACCS = ["none", "antenna", "visor", "wings"] as const;

export class Simulation {
  avatars: SimAvatar[] = [];
  questionIndex = 2;
  counts: number[] = [0, 0, 0, 0];
  private maze: Maze;
  private timer = 0;
  private spawnQueue: number;
  private answerQueue: { id: string; zone: number }[] = [];
  private elapsed = 0;
  onCounts?: (c: number[]) => void;
  onQuestion?: (q: Question) => void;

  constructor(maze: Maze, count = 14) {
    this.maze = maze;
    this.spawnQueue = count;
    for (let i = 0; i < count; i++) {
      this.avatars.push(this.makeAvatar(i));
      const a = this.avatars[i];
      a.tile = { ...maze.spawn };
      a.px = a.tile.x; a.py = a.tile.y;
    }
    this.onQuestion?.(QUESTIONS[this.questionIndex]);
  }

  private makeAvatar(i: number): SimAvatar {
    const spec: AvatarSpec = {
      silhouette: SILS[i % SILS.length],
      color: COLS8[i % COLS8.length],
      accessory: ACCS[i % ACCS.length],
      name: NAMES[i % NAMES.length],
    };
    return {
      id: `sim-${i}`,
      spec,
      tile: { x: 0, y: 0 },
      px: 0, py: 0,
      path: [],
      zone: -1,
      stage: 0,
      bob: Math.random() * Math.PI * 2,
      answered: false,
    };
  }

  currentQuestion(): Question {
    return QUESTIONS[this.questionIndex];
  }

  update(dt: number) {
    this.elapsed += dt;
    this.timer += dt;
    if (this.spawnQueue > 0 && this.timer > 0.35) {
      this.timer = 0;
      this.spawnQueue--;
      const a = this.avatars[this.avatars.length - 1 - this.spawnQueue];
      a.px = this.maze.spawn.x; a.py = this.maze.spawn.y;
      a.tile = { ...this.maze.spawn };
    }
    if (this.answerQueue.length && this.timer > 0.22) {
      this.timer = 0;
      const { id, zone } = this.answerQueue.shift()!;
      const a = this.avatars.find((x) => x.id === id);
      if (!a || a.answered) return;
      a.answered = true;
      a.zone = zone;
      const target = this.maze.zones[zone];
      a.path = bfsPath(this.maze.grid, a.tile, target);
      this.counts = [0, 0, 0, 0];
      for (const av of this.avatars) if (av.answered) this.counts[av.zone]++;
      this.onCounts?.(this.counts);
    }
    for (const a of this.avatars) {
      a.bob += dt * 4;
      if (a.path.length > 1) {
        const next = a.path[1];
        const speed = 3.2 * dt;
        const dx = next.x - a.px, dy = next.y - a.py;
        const d = Math.hypot(dx, dy);
        if (d <= speed) {
          a.px = next.x; a.py = next.y;
          a.tile = { ...next };
          a.path.shift();
        } else {
          a.px += (dx / d) * speed;
          a.py += (dy / d) * speed;
        }
      }
    }
    if (this.elapsed > 14 && this.answerQueue.length === 0 && this.avatars.every((a) => a.answered)) {
      this.elapsed = 0;
      this.questionIndex = (this.questionIndex + 1) % QUESTIONS.length;
      for (const a of this.avatars) {
        a.answered = false;
        a.zone = -1;
        a.path = bfsPath(this.maze.grid, a.tile, this.maze.spawn);
      }
      this.counts = [0, 0, 0, 0];
      this.onCounts?.(this.counts);
      this.onQuestion?.(QUESTIONS[this.questionIndex]);
      const q = QUESTIONS[this.questionIndex];
      const n = this.avatars.length;
      for (let i = 0; i < n; i++) {
        const zone = Math.floor(Math.random() * Math.min(q.options.length, 4));
        this.answerQueue.push({ id: this.avatars[i].id, zone });
      }
    }
  }

  kickoff() {
    const q = this.currentQuestion();
    for (const a of this.avatars) {
      a.answered = false;
      a.zone = -1;
      const zone = Math.floor(Math.random() * Math.min(q.options.length, 4));
      this.answerQueue.push({ id: a.id, zone });
    }
  }
}
