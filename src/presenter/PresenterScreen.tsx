import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { GameWorld } from "./game/world";
import { MISSIONS, QUESTIONS, Question } from "../shared/content";

const ZONE_COLORS = ["#6EE7FF", "#FF7A3C", "#8B7CFF", "#7CFC9A"];
const ZONE_LETTERS = ["A", "B", "C", "D"];

function PseudoQR() {
  const cells = React.useMemo(() => {
    const n = 21;
    const grid: boolean[][] = [];
    let seed = 42;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648 > 0.5;
    };
    for (let y = 0; y < n; y++) {
      grid.push(Array.from({ length: n }, () => rnd()));
    }
    const finder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++)
          grid[oy + y][ox + x] = x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
    };
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    return grid;
  }, []);
  return (
    <svg viewBox="0 0 21 21" className="h-full w-full" shapeRendering="crispEdges">
      {cells.map((row, y) =>
        row.map((v, x) =>
          v ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#F8F9FA" /> : null,
        ),
      )}
    </svg>
  );
}

export default function PresenterScreen() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const worldRef = React.useRef<GameWorld | null>(null);
  const [question, setQuestion] = React.useState<Question>(QUESTIONS[2]);
  const [counts, setCounts] = React.useState<number[]>([0, 0, 0, 0]);
  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    const world = new GameWorld();
    worldRef.current = world;
    if (canvasRef.current) {
      world.mount(canvasRef.current).then(() => {
        world.sim.onQuestion = (q) => setQuestion(q);
        world.sim.onCounts = (c) => setCounts(c);
      });
    }
    const t0 = Date.now();
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => {
      clearInterval(iv);
      try {
        world.app.destroy(true);
      } catch {
        /* app may not have finished init */
      }
    };
  }, []);

  const mission = MISSIONS.find((m) => m.id === question.missionId)!;
  const total = counts.reduce((a, b) => a + b, 0);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="scanlines relative h-full w-full overflow-hidden bg-space-950">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 sm:p-6">
        <div>
          <div className="pixel-text text-[10px] text-amberx sm:text-xs">ESA AI QUEST</div>
          <div className="mt-2 text-[11px] font-semibold tracking-[0.25em] text-cyanx sm:text-sm">
            {mission.code} · {mission.title}
          </div>
        </div>
        <div className="text-right">
          <div className="pixel-text text-[10px] text-pixel sm:text-xs">{mm}:{ss}</div>
          <div className="mt-2 text-[11px] font-semibold tracking-widest text-white/80 sm:text-sm">
            Q{question.id}/10 · {total} ANSWERS
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[7%] w-[min(92vw,900px)] -translate-x-1/2 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="inline-block rounded-2xl border border-neon/60 bg-space-900/80 px-6 py-4 shadow-[0_0_40px_rgba(46,75,215,0.35)] backdrop-blur-sm"
          >
            <div className="pixel-text text-[10px] leading-relaxed text-cyanx sm:text-sm">{question.text}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="pointer-events-none absolute bottom-[7%] left-1/2 flex w-[min(92vw,980px)] -translate-x-1/2 justify-center gap-2 sm:gap-4">
        {question.options.slice(0, 4).map((opt, i) => {
          const pct = total > 0 ? Math.round((counts[i] / total) * 100) : 0;
          return (
            <div
              key={opt}
              className="flex-1 rounded-xl border px-2 py-2 text-center backdrop-blur-sm sm:px-4 sm:py-3"
              style={{
                borderColor: `${ZONE_COLORS[i]}88`,
                background: `linear-gradient(180deg, ${ZONE_COLORS[i]}26, ${ZONE_COLORS[i]}0d)`,
              }}
            >
              <div className="pixel-text text-[9px] sm:text-xs" style={{ color: ZONE_COLORS[i] }}>
                {ZONE_LETTERS[i]}
              </div>
              <div className="mt-1 truncate text-[10px] font-semibold text-white/90 sm:text-xs">{opt}</div>
              <motion.div
                className="pixel-text mt-1 text-[10px] sm:text-sm"
                style={{ color: ZONE_COLORS[i] }}
                key={pct}
                initial={{ scale: 1.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                {total > 0 ? `${pct}%` : "—"}
              </motion.div>
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-4 left-4 rounded-xl border border-pixel/50 bg-space-900/85 p-3 backdrop-blur-sm sm:bottom-6 sm:left-6">
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 rounded-md border border-white/20 bg-space-950 p-1 sm:h-20 sm:w-20">
            <PseudoQR />
          </div>
          <div>
            <div className="pixel-text text-[8px] text-pixel sm:text-[10px]">SCAN TO JOIN</div>
            <div className="mt-1 text-[10px] text-white/70 sm:text-xs">esa-ai-quest · session #AX-4172</div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 rounded-xl border border-coral/60 bg-coral/10 px-3 py-2 backdrop-blur-sm sm:bottom-6 sm:right-6">
        <div className="pixel-text text-[8px] text-coral sm:text-[10px]">SIMULATION MODE</div>
        <div className="mt-1 text-[10px] text-white/70 sm:text-xs">14 simulated explorers · prototype</div>
      </div>
    </div>
  );
}
