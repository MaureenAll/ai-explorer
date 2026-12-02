import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ACCESSORIES, AVATAR_COLORS, AvatarSpec, PROFILES, QUESTIONS, SILHOUETTES,
  computeProfile, STAGES,
} from "../shared/content";

type Step = "welcome" | "name" | "avatar" | "waiting" | "question" | "confirm" | "done";

function drawAvatar(canvas: HTMLCanvasElement, spec: AvatarSpec, size = 160) {
  const ctx = canvas.getContext("2d")!;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, size, size);
  const c = spec.color;
  const x = size / 2, y = size / 2, s = size * 0.31;
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  ctx.fillStyle = c;
  switch (spec.silhouette) {
    case "orb":
      ctx.beginPath(); ctx.arc(x, y, s * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); break;
    case "pod":
      ctx.beginPath(); ctx.roundRect(x - s * 0.55, y - s * 0.62, s * 1.1, s * 1.24, s * 0.4); ctx.fill(); ctx.stroke(); break;
    case "drone":
      ctx.beginPath(); ctx.roundRect(x - s * 0.6, y - s * 0.35, s * 1.2, s * 0.7, s * 0.2); ctx.fill(); ctx.stroke(); break;
    case "sat":
      ctx.fillRect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.8); ctx.strokeRect(x - s * 0.4, y - s * 0.4, s * 0.8, s * 0.8);
      ctx.fillStyle = "#2E4BD7";
      ctx.fillRect(x - s * 1.05, y - s * 0.18, s * 0.5, s * 0.36);
      ctx.fillRect(x + s * 0.55, y - s * 0.18, s * 0.5, s * 0.36);
      break;
    case "rover":
      ctx.beginPath(); ctx.roundRect(x - s * 0.65, y - s * 0.45, s * 1.3, s * 0.75, s * 0.18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0A1230";
      ctx.beginPath(); ctx.arc(x - s * 0.4, y + s * 0.42, s * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + s * 0.4, y + s * 0.42, s * 0.16, 0, Math.PI * 2); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.roundRect(x - s * 0.45, y - s * 0.55, s * 0.9, s * 1.1, s * 0.3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - s * 0.75, s * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = "rgba(5,11,26,0.85)";
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.34, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6EE7FF";
  ctx.beginPath(); ctx.arc(x - s * 0.12, y - s * 0.04, s * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.12, y - s * 0.04, s * 0.06, 0, Math.PI * 2); ctx.fill();
  if (spec.accessory === "antenna") {
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x, y - s * 1.0); ctx.stroke();
    ctx.fillStyle = "#FF7A3C"; ctx.beginPath(); ctx.arc(x, y - s * 1.05, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (spec.accessory === "visor") {
    ctx.fillStyle = "#FFB25E";
    ctx.beginPath(); ctx.roundRect(x - s * 0.42, y - s * 0.28, s * 0.84, s * 0.3, s * 0.12); ctx.fill();
  } else if (spec.accessory === "wings") {
    ctx.fillStyle = c; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.moveTo(x - s * 0.55, y); ctx.lineTo(x - s * 1.1, y - s * 0.35); ctx.lineTo(x - s * 0.95, y + s * 0.15); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + s * 0.55, y); ctx.lineTo(x + s * 1.1, y - s * 0.35); ctx.lineTo(x + s * 0.95, y + s * 0.15); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function Starfield() {
  const stars = React.useMemo(
    () => Array.from({ length: 60 }, () => ({ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, size: Math.random() < 0.8 ? 2 : 3, delay: Math.random() * 3 })),
    [],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {stars.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: s.left, top: s.top, width: s.size, height: s.size,
            animation: `twinkle ${2 + s.delay}s ease-in-out ${s.delay}s infinite`,
            opacity: 0.7,
          }}
        />
      ))}
      <style>{`@keyframes twinkle { 0%,100% { opacity: 0.25; transform: scale(0.8);} 50% { opacity: 1; transform: scale(1.2);} }`}</style>
    </div>
  );
}

export default function ParticipantScreen() {
  const [step, setStep] = React.useState<Step>("welcome");
  const [spec, setSpec] = React.useState<AvatarSpec>({ silhouette: "orb", color: "#6EE7FF", accessory: "antenna", name: "" });
  const [qIndex, setQIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<number, number[]>>({});
  const [selected, setSelected] = React.useState<number[]>([]);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (canvasRef.current && (step === "avatar" || step === "waiting" || step === "done")) {
      drawAvatar(canvasRef.current, spec);
    }
  }, [spec, step]);

  const question = QUESTIONS[qIndex];
  const profile = computeProfile(answers);
  const stage = STAGES[Math.min(3, Math.floor((Object.keys(answers).length / QUESTIONS.length) * 4))];

  const submit = () => {
    if (selected.length === 0) return;
    setAnswers((a) => ({ ...a, [question.id]: selected }));
    setStep("confirm");
  };

  const next = () => {
    setSelected([]);
    if (qIndex + 1 >= QUESTIONS.length) setStep("done");
    else {
      setQIndex(qIndex + 1);
      setStep("question");
    }
  };

  return (
    <div className="scanlines relative mx-auto flex h-full max-w-md flex-col overflow-hidden bg-space-950 px-5 py-6">
      <Starfield />
      <div className="relative z-10 flex items-center justify-between">
        <div className="pixel-text text-[9px] text-amberx">ESA AI QUEST</div>
        {step !== "welcome" && step !== "name" && (
          <div className="text-[11px] font-semibold tracking-widest text-white/70">
            {Object.keys(answers).length}/{QUESTIONS.length} MISSIONS
          </div>
        )}
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {step === "welcome" && (
            <motion.div key="welcome" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} className="w-full text-center">
              <div className="pixel-text text-sm leading-loose text-pixel sm:text-base">ESA AI QUEST</div>
              <div className="mt-3 text-sm tracking-[0.3em] text-cyanx">EXPLORE · LEARN · EVOLVE</div>
              <p className="mx-auto mt-6 max-w-xs text-sm leading-relaxed text-white/70">
                A collective arcade journey through the AI universe. No account needed — just scan, play, explore.
              </p>
              <button
                onClick={() => setStep("name")}
                className="pixel-text mt-8 rounded-xl bg-pixel px-6 py-4 text-[10px] text-space-950 shadow-[0_0_30px_rgba(124,252,154,0.45)] transition-transform active:scale-95"
              >
                PRESS START
              </button>
            </motion.div>
          )}

          {step === "name" && (
            <motion.div key="name" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="w-full">
              <div className="pixel-text text-[10px] leading-relaxed text-cyanx">CALLSIGN</div>
              <input
                value={spec.name}
                onChange={(e) => setSpec({ ...spec, name: e.target.value.slice(0, 12).toUpperCase() })}
                placeholder="YOUR NAME OR PSEUDO (OPTIONAL)"
                className="mt-4 w-full rounded-xl border border-neon/60 bg-space-900/80 px-4 py-4 text-center text-sm font-semibold tracking-widest text-white placeholder:text-white/30 focus:outline-none"
              />
              <button
                onClick={() => setStep("avatar")}
                className="pixel-text mt-6 w-full rounded-xl bg-coral px-6 py-4 text-[10px] text-space-950 shadow-[0_0_30px_rgba(255,122,60,0.4)] transition-transform active:scale-95"
              >
                CONTINUE
              </button>
            </motion.div>
          )}

          {step === "avatar" && (
            <motion.div key="avatar" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="w-full">
              <div className="pixel-text text-center text-[10px] leading-relaxed text-amberx">CHOOSE YOUR EXPLORER</div>
              <div className="mx-auto mt-4 flex h-40 w-40 items-center justify-center rounded-2xl border border-neon/50 bg-space-900/70 shadow-[0_0_40px_rgba(46,75,215,0.3)]">
                <canvas ref={canvasRef} style={{ width: 140, height: 140 }} />
              </div>
              <Panel label="SILHOUETTE">
                {SILHOUETTES.map((s) => (
                  <Opt key={s} active={spec.silhouette === s} onClick={() => setSpec({ ...spec, silhouette: s })}>{s}</Opt>
                ))}
              </Panel>
              <Panel label="COLOR">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSpec({ ...spec, color: c })}
                    className="h-8 w-8 rounded-full border-2 transition-transform active:scale-90"
                    style={{ background: c, borderColor: spec.color === c ? "#FFB25E" : "rgba(255,255,255,0.25)" }}
                  />
                ))}
              </Panel>
              <Panel label="ACCESSORY">
                {ACCESSORIES.map((a) => (
                  <Opt key={a} active={spec.accessory === a} onClick={() => setSpec({ ...spec, accessory: a })}>{a}</Opt>
                ))}
              </Panel>
              <button
                onClick={() => setStep("waiting")}
                className="pixel-text mt-5 w-full rounded-xl bg-pixel px-6 py-4 text-[10px] text-space-950 shadow-[0_0_30px_rgba(124,252,154,0.45)] transition-transform active:scale-95"
              >
                JOIN THE MISSION
              </button>
            </motion.div>
          )}

          {step === "waiting" && (
            <motion.div key="waiting" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center">
              <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl border border-cyanx/50 bg-space-900/70">
                <canvas ref={canvasRef} style={{ width: 120, height: 120 }} />
              </div>
              <div className="pixel-text mt-5 text-[9px] leading-relaxed text-amberx">
                MISSION CONTROL WILL LAUNCH THE GAME ON THE BIG SCREEN
              </div>
              <p className="mt-3 text-sm text-white/70">Your explorer is already in the maze. Keep this page open.</p>
              <button
                onClick={() => setStep("question")}
                className="mt-6 text-xs font-semibold text-cyanx underline underline-offset-4"
              >
                (prototype: skip to question)
              </button>
            </motion.div>
          )}

          {step === "question" && (
            <motion.div key={`q${question.id}`} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} className="w-full">
              <div className="text-center text-[11px] font-semibold tracking-[0.25em] text-cyanx">QUESTION {question.id}/10</div>
              <div className="pixel-text mt-4 text-center text-[11px] leading-loose text-white">{question.text}</div>
              <div className="mt-6 flex flex-col gap-3">
                {question.options.map((opt, i) => (
                  <OptionButton
                    key={opt}
                    letter={OPTION_LETTERS[i]}
                    color={OPTION_COLORS[i]}
                    active={selected.includes(i)}
                    onClick={() =>
                      setSelected(question.multi ? (selected.includes(i) ? selected.filter((s) => s !== i) : [...selected, i]) : [i])
                    }
                  >
                    {opt}
                  </OptionButton>
                ))}
              </div>
              <button
                onClick={submit}
                disabled={selected.length === 0}
                className="pixel-text mt-6 w-full rounded-xl bg-pixel px-6 py-4 text-[10px] text-space-950 shadow-[0_0_30px_rgba(124,252,154,0.45)] transition-transform active:scale-95 disabled:opacity-40"
              >
                CONFIRM
              </button>
            </motion.div>
          )}

          {step === "confirm" && (
            <motion.div key="confirm" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center">
              <motion.div
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 12 }}
                className="pixel-text text-sm text-pixel"
              >
                ANSWER RECEIVED!
              </motion.div>
              <p className="mt-4 text-sm text-white/70">Watch the big screen — your explorer is moving to its zone.</p>
              <button
                onClick={next}
                className="pixel-text mt-8 rounded-xl bg-coral px-6 py-4 text-[10px] text-space-950 shadow-[0_0_30px_rgba(255,122,60,0.4)] transition-transform active:scale-95"
              >
                {qIndex + 1 >= QUESTIONS.length ? "SEE MY PROFILE" : "NEXT QUESTION"}
              </button>
            </motion.div>
          )}

          {step === "done" && (
            <motion.div key="done" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full text-center">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-2xl border border-amberx/60 bg-space-900/80 shadow-[0_0_50px_rgba(255,178,94,0.35)]">
                <canvas ref={canvasRef} style={{ width: 110, height: 110 }} />
              </div>
              <div className="mt-4 text-xs font-semibold tracking-[0.25em] text-white/60">{spec.name || "EXPLORER"} · {stage.label}</div>
              <div className="pixel-text mt-3 text-sm leading-loose text-coral">{PROFILES[profile].label}</div>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/70">{PROFILES[profile].blurb}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {STAGES.map((s, i) => (
                  <span
                    key={s.id}
                    className="rounded-full border px-3 py-1 text-[10px] font-semibold"
                    style={{ borderColor: i <= STAGES.indexOf(stage) ? "#7CFC9A" : "rgba(255,255,255,0.2)", color: i <= STAGES.indexOf(stage) ? "#7CFC9A" : "rgba(255,255,255,0.4)" }}
                  >
                    {s.label}
                  </span>
                ))}
              </div>
              <div className="pixel-text mt-6 text-[8px] text-white/40">LEARNING PROFILE — NOT A PERFORMANCE EVALUATION</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F", "G"];
const OPTION_COLORS = ["#6EE7FF", "#FF7A3C", "#8B7CFF", "#7CFC9A", "#FF6EC7", "#FFD166", "#F8F9FA"];

function OptionButton({ letter, color, active, onClick, children }: { letter: string; color: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="rounded-xl border px-4 py-4 text-left text-sm font-semibold transition-all active:scale-[0.98]"
      style={{
        borderColor: active ? "#FF7A3C" : "rgba(46,75,215,0.6)",
        background: active ? "rgba(255,122,60,0.18)" : "rgba(10,18,48,0.8)",
      }}
    >
      <span className="pixel-text mr-3 text-[9px]" style={{ color }}>
        {letter}
      </span>
      {children}
    </button>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="text-[10px] font-semibold tracking-[0.25em] text-white/50">{label}</div>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Opt({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider transition-all active:scale-95"
      style={{ borderColor: active ? "#FFB25E" : "rgba(46,75,215,0.6)", background: active ? "rgba(255,178,94,0.15)" : "rgba(10,18,48,0.8)", color: active ? "#FFB25E" : "#F8F9FA" }}
    >
      {children}
    </button>
  );
}
