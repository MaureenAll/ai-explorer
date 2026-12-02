import { Application, Container, Graphics, Text, Texture } from "pixi.js";
import { COLS, ROWS, Maze, generateMaze } from "./maze";
import { Simulation, SimAvatar } from "./simulation";
import { Question } from "../../shared/content";

const ZONE_COLORS = ["#6EE7FF", "#FF7A3C", "#8B7CFF", "#7CFC9A"];
const ZONE_LETTERS = ["A", "B", "C", "D"];

function radialTexture(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

export class GameWorld {
  app: Application;
  maze: Maze;
  sim: Simulation;
  private root = new Container();
  private bgLayer = new Container();
  private mazeLayer = new Container();
  private pelletLayer = new Container();
  private zoneLayer = new Container();
  private avatarLayer = new Container();
  private fxLayer = new Container();
  private stars: { g: Graphics; phase: number }[] = [];
  private pellets: { g: Graphics; phase: number; x: number; y: number }[] = [];
  private zonePads: { g: Graphics; label: Text; count: Text; x: number; y: number }[] = [];
  private avatarGfx = new Map<string, Graphics>();
  private avatarNames = new Map<string, Text>();
  private particles: { x: number; y: number; vx: number; vy: number; life: number; g: Graphics }[] = [];
  private ts = 24;
  private ox = 0;
  private oy = 0;
  private counts = [0, 0, 0, 0];
  private question: Question | null = null;
  private time = 0;

  constructor() {
    this.app = new Application();
    this.maze = generateMaze(20240613);
    this.sim = new Simulation(this.maze, 14);
  }

  async mount(canvas: HTMLCanvasElement) {
    await this.app.init({ canvas, resizeTo: window, background: 0x050b1a, antialias: true });
    this.app.stage.addChild(this.root);
    this.root.addChild(this.bgLayer, this.mazeLayer, this.pelletLayer, this.zoneLayer, this.avatarLayer, this.fxLayer);
    this.buildBackground();
    this.buildMaze();
    this.buildZones();
    this.app.ticker.add((t) => this.tick(t.deltaMS / 1000));
    this.sim.onCounts = (c) => this.setCounts(c);
    this.sim.onQuestion = (q) => this.setQuestion(q);
    this.sim.kickoff();
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  setQuestion(q: Question) {
    this.question = q;
  }

  setCounts(c: number[]) {
    this.counts = c;
    const total = c.reduce((a, b) => a + b, 0);
    this.zonePads.forEach((z, i) => {
      z.count.text = total > 0 ? `${Math.round((c[i] / total) * 100)}%` : "";
    });
  }

  private resize() {
    const w = this.app.screen.width, h = this.app.screen.height;
    const pad = Math.min(w, h) * 0.06;
    this.ts = Math.min((w - pad * 2) / COLS, (h - pad * 2) / ROWS);
    this.ox = (w - this.ts * COLS) / 2;
    this.oy = (h - this.ts * ROWS) / 2;
    this.buildMaze();
    this.buildZones();
    for (const p of this.pellets) this.placePellet(p);
    this.buildBackground();
    this.setCounts(this.counts);
  }

  private tx(x: number) { return this.ox + (x + 0.5) * this.ts; }
  private ty(y: number) { return this.oy + (y + 0.5) * this.ts; }

  private buildBackground() {
    this.bgLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.stars = [];
    const w = this.app.screen.width, h = this.app.screen.height;
    const neb = new Graphics();
    const nebTex = radialTexture(512, [[0, "rgba(46,75,215,0.35)"], [0.5, "rgba(27,42,107,0.18)"], [1, "rgba(5,11,26,0)"]]);
    const spr = new Graphics().rect(0, 0, w * 0.9, h * 0.9).fill({ texture: nebTex });
    spr.x = w * 0.05; spr.y = h * 0.02;
    const neb2Tex = radialTexture(512, [[0, "rgba(255,122,60,0.16)"], [0.5, "rgba(139,124,255,0.10)"], [1, "rgba(5,11,26,0)"]]);
    const spr2 = new Graphics().rect(0, 0, w * 0.7, h * 0.7).fill({ texture: neb2Tex });
    spr2.x = w * 0.42; spr2.y = h * 0.35;
    this.bgLayer.addChild(spr, spr2);
    const ring = new Graphics();
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.46;
    ring.ellipse(cx, cy, r, r * 0.98).stroke({ width: 2, color: 0x2e4bd7, alpha: 0.5 });
    ring.ellipse(cx, cy, r * 0.82, r * 0.8).stroke({ width: 1.5, color: 0x8b7cff, alpha: 0.3 });
    ring.ellipse(cx, cy, r * 1.12, r * 1.1).stroke({ width: 1, color: 0xff7a3c, alpha: 0.25 });
    this.bgLayer.addChild(ring);
    for (let i = 0; i < 140; i++) {
      const g = new Graphics();
      const s = Math.random() < 0.85 ? 1.5 : 2.6;
      const col = Math.random() < 0.12 ? 0xffb25e : 0xffffff;
      g.circle(0, 0, s).fill({ color: col, alpha: 0.4 + Math.random() * 0.6 });
      g.x = Math.random() * w; g.y = Math.random() * h;
      this.bgLayer.addChild(g);
      this.stars.push({ g, phase: Math.random() * Math.PI * 2 });
    }
  }

  private buildMaze() {
    this.mazeLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.pelletLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.pellets = [];
    const g = new Graphics();
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = this.ox + x * this.ts, py = this.oy + y * this.ts;
        if (this.maze.grid[y * COLS + x] === 1) {
          const nearFloor =
            (x > 0 && this.maze.grid[y * COLS + x - 1] === 0) ||
            (x < COLS - 1 && this.maze.grid[y * COLS + x + 1] === 0) ||
            (y > 0 && this.maze.grid[(y - 1) * COLS + x] === 0) ||
            (y < ROWS - 1 && this.maze.grid[(y + 1) * COLS + x] === 0);
          g.rect(px, py, this.ts, this.ts).fill(0x0d1638);
          if (nearFloor) g.rect(px, py, this.ts, this.ts).stroke({ width: 1.6, color: 0x2e4bd7, alpha: 0.85 });
        } else {
          g.rect(px, py, this.ts, this.ts).fill(0x081026);
          g.rect(px, py, this.ts, this.ts).stroke({ width: 0.6, color: 0x111c4a, alpha: 0.8 });
        }
      }
    }
    this.mazeLayer.addChild(g);
    for (const p of this.maze.pellets) {
      const pg = new Graphics();
      this.pelletLayer.addChild(pg);
      const entry = { g: pg, phase: Math.random() * Math.PI * 2, x: p.x, y: p.y };
      this.pellets.push(entry);
      this.placePellet(entry);
    }
  }

  private placePellet(entry: { g: Graphics; x: number; y: number }) {
    entry.g.clear();
    entry.g.circle(this.tx(entry.x), this.ty(entry.y), this.ts * 0.09).fill(0xffb25e);
  }

  private buildZones() {
    this.zoneLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.zonePads = [];
    this.maze.zones.forEach((z, i) => {
      const g = new Graphics();
      const label = new Text({ text: ZONE_LETTERS[i], style: { fontFamily: "Press Start 2P", fontSize: this.ts * 0.5, fill: ZONE_COLORS[i] } });
      const count = new Text({ text: "", style: { fontFamily: "Press Start 2P", fontSize: this.ts * 0.42, fill: 0xffffff } });
      label.anchor.set(0.5); count.anchor.set(0.5);
      label.x = this.tx(z.x); label.y = this.ty(z.y) - this.ts * 0.62;
      count.x = this.tx(z.x); count.y = this.ty(z.y) + this.ts * 0.28;
      const pad = { g, label, count, x: this.tx(z.x), y: this.ty(z.y) };
      this.zoneLayer.addChild(g, label, count);
      this.zonePads.push(pad);
      this.drawZonePad(pad, i);
    });
  }

  private drawZonePad(pad: { g: Graphics; x: number; y: number }, i: number) {
    const col = ZONE_COLORS[i];
    const c = parseInt(col.slice(1), 16);
    const r = this.ts * 1.15;
    pad.g.clear();
    pad.g.roundRect(pad.x - r, pad.y - r, r * 2, r * 2, this.ts * 0.4)
      .fill({ color: c, alpha: 0.16 })
      .stroke({ width: 2.4, color: c, alpha: 0.95 });
    pad.g.circle(pad.x, pad.y, this.ts * 0.3).fill({ color: c, alpha: 0.35 });
  }

  private drawAvatar(a: SimAvatar) {
    let g = this.avatarGfx.get(a.id);
    if (!g) {
      g = new Graphics();
      this.avatarGfx.set(a.id, g);
      this.avatarLayer.addChild(g);
    }
    let name = this.avatarNames.get(a.id);
    if (!name) {
      name = new Text({ text: a.spec.name, style: { fontFamily: "Space Grotesk", fontSize: Math.max(9, this.ts * 0.34), fill: 0xffffff, fontWeight: "700" } });
      name.anchor.set(0.5, 1);
      this.avatarNames.set(a.id, name);
      this.avatarLayer.addChild(name);
    }
    const c = parseInt(a.spec.color.slice(1), 16);
    const s = this.ts * 0.62;
    const x = this.tx(a.px), y = this.ty(a.py) + Math.sin(a.bob) * this.ts * 0.05;
    g.clear();
    if (a.stage >= 2) {
      g.circle(x, y, s * 0.95).stroke({ width: 2, color: 0xffb25e, alpha: 0.9 });
    }
    if (a.stage >= 3) {
      g.moveTo(x - s * 0.5, y - s * 0.85).lineTo(x - s * 0.25, y - s * 1.15).lineTo(x, y - s * 0.85)
        .lineTo(x + s * 0.25, y - s * 1.15).lineTo(x + s * 0.5, y - s * 0.85)
        .closePath().fill(0xffd166);
    }
    switch (a.spec.silhouette) {
      case "orb":
        g.circle(x, y, s * 0.62).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        break;
      case "pod":
        g.roundRect(x - s * 0.55, y - s * 0.62, s * 1.1, s * 1.24, s * 0.4).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        break;
      case "drone":
        g.roundRect(x - s * 0.6, y - s * 0.35, s * 1.2, s * 0.7, s * 0.2).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        break;
      case "sat":
        g.rect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.8).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        g.rect(x - s * 1.05, y - s * 0.18, s * 0.5, s * 0.36).fill(0x2e4bd7);
        g.rect(x + s * 0.55, y - s * 0.18, s * 0.5, s * 0.36).fill(0x2e4bd7);
        break;
      case "rover":
        g.roundRect(x - s * 0.65, y - s * 0.45, s * 1.3, s * 0.75, s * 0.18).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        g.circle(x - s * 0.4, y + s * 0.42, s * 0.16).fill(0x0a1230);
        g.circle(x + s * 0.4, y + s * 0.42, s * 0.16).fill(0x0a1230);
        break;
      default:
        g.roundRect(x - s * 0.45, y - s * 0.55, s * 0.9, s * 1.1, s * 0.3).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
        g.circle(x, y - s * 0.75, s * 0.35).fill(c).stroke({ width: 2, color: 0xffffff, alpha: 0.5 });
    }
    g.ellipse(x, y + (a.spec.silhouette === "rover" ? s * 0.05 : s * 0.02), s * 0.34, s * 0.18)
      .fill({ color: 0x050b1a, alpha: 0.85 });
    g.circle(x - s * 0.12, y - s * 0.04, s * 0.06).fill(0x6ee7ff);
    g.circle(x + s * 0.12, y - s * 0.04, s * 0.06).fill(0x6ee7ff);
    if (a.spec.accessory === "antenna") {
      g.moveTo(x, y - s * 0.6).lineTo(x, y - s * 1.0).stroke({ width: 2, color: c });
      g.circle(x, y - s * 1.05, s * 0.1).fill(0xff7a3c);
    } else if (a.spec.accessory === "visor") {
      g.roundRect(x - s * 0.42, y - s * 0.28, s * 0.84, s * 0.3, s * 0.12).fill({ color: 0xffb25e, alpha: 0.9 });
    } else if (a.spec.accessory === "wings") {
      g.moveTo(x - s * 0.55, y).lineTo(x - s * 1.1, y - s * 0.35).lineTo(x - s * 0.95, y + s * 0.15).closePath().fill({ color: c, alpha: 0.8 });
      g.moveTo(x + s * 0.55, y).lineTo(x + s * 1.1, y - s * 0.35).lineTo(x + s * 0.95, y + s * 0.15).closePath().fill({ color: c, alpha: 0.8 });
    }
    name.x = x;
    name.y = y - s * 1.35;
    name.style.fontSize = Math.max(9, this.ts * 0.34);
  }

  private burst(x: number, y: number, color: number, n = 8) {
    for (let i = 0; i < n; i++) {
      const g = new Graphics();
      const a = Math.random() * Math.PI * 2;
      const sp = 0.5 + Math.random() * 1.6;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, g });
      g.circle(0, 0, 2).fill(color);
      this.fxLayer.addChild(g);
    }
  }

  private tick(dt: number) {
    this.time += dt;
    this.sim.update(dt);
    for (const s of this.stars) s.g.alpha = 0.35 + Math.abs(Math.sin(this.time * 1.4 + s.phase)) * 0.6;
    for (const p of this.pellets) p.g.alpha = 0.45 + Math.abs(Math.sin(this.time * 2.2 + p.phase)) * 0.55;
    this.zonePads.forEach((pad, i) => {
      const pulse = 0.75 + Math.sin(this.time * 3 + i) * 0.25;
      pad.g.alpha = this.counts[i] > 0 ? 1 : pulse * 0.55;
      const col = parseInt(ZONE_COLORS[i].slice(1), 16);
      pad.g.clear();
      const r = this.ts * (1.15 + (this.counts[i] > 0 ? Math.sin(this.time * 5) * 0.04 : 0));
      pad.g.roundRect(pad.x - r, pad.y - r, r * 2, r * 2, this.ts * 0.4)
        .fill({ color: col, alpha: this.counts[i] > 0 ? 0.28 : 0.14 })
        .stroke({ width: this.counts[i] > 0 ? 3.4 : 2.2, color: col, alpha: this.counts[i] > 0 ? 1 : 0.8 });
      pad.g.circle(pad.x, pad.y, this.ts * 0.3).fill({ color: col, alpha: 0.4 });
    });
    const answeredCount = this.sim.avatars.filter((a) => a.answered).length;
    for (const a of this.sim.avatars) {
      a.stage = Math.min(3, Math.floor(answeredCount / Math.max(1, this.sim.avatars.length / 3.2)));
      const before = a.px;
      this.drawAvatar(a);
      if (Math.abs(a.px - before) > 0.001 || Math.abs(a.py) > 0) {
        if (Math.random() < dt * 6) this.burst(this.tx(a.px), this.ty(a.py) + this.ts * 0.4, parseInt(a.spec.color.slice(1), 16), 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt * 1.6;
      p.x += p.vx * dt * 4; p.y += p.vy * dt * 4;
      p.g.x = this.ox + p.x * this.ts; p.g.y = this.oy + p.y * this.ts;
      p.g.alpha = Math.max(0, p.life);
      if (p.life <= 0) {
        this.fxLayer.removeChild(p.g);
        p.g.destroy();
        this.particles.splice(i, 1);
      }
    }
  }
}
