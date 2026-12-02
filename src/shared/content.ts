export type Stage = "rookie" | "explorer" | "pilot" | "master";

export const STAGES: { id: Stage; label: string; desc: string }[] = [
  { id: "rookie", label: "AI ROOKIE", desc: "Every explorer starts somewhere." },
  { id: "explorer", label: "AI EXPLORER", desc: "You chart your first constellations." },
  { id: "pilot", label: "AI PILOT", desc: "You navigate the AI universe with ease." },
  { id: "master", label: "AI MASTER", desc: "You guide others through the cosmos of AI." },
];

export const SILHOUETTES = ["orb", "pod", "drone", "sat", "rover", "astro"] as const;
export type Silhouette = (typeof SILHOUETTES)[number];

export const AVATAR_COLORS = [
  "#6EE7FF", "#8B7CFF", "#FF7A3C", "#7CFC9A",
  "#FF6EC7", "#FFD166", "#F8F9FA", "#5CE1E6",
] as const;

export const ACCESSORIES = ["none", "antenna", "visor", "wings"] as const;
export type Accessory = (typeof ACCESSORIES)[number];

export interface AvatarSpec {
  silhouette: Silhouette;
  color: string;
  accessory: Accessory;
  name: string;
}

export interface Mission {
  id: number;
  code: string;
  title: string;
  objective: string;
}

export interface Question {
  id: number;
  missionId: number;
  text: string;
  options: string[];
  multi?: boolean;
  correct?: number[];
  explanation?: string;
}

export const MISSIONS: Mission[] = [
  { id: 1, code: "MISSION 01", title: "DISCOVER YOUR AI UNIVERSE", objective: "Map the crew's existing AI experience." },
  { id: 2, code: "MISSION 02", title: "UNDERSTAND THE AI ENGINE", objective: "Unlock the AI knowledge portal." },
  { id: 3, code: "MISSION 03", title: "AI IN YOUR SPACE MISSION", objective: "Light the pathways that match the crew's interests." },
  { id: 4, code: "MISSION 04", title: "THE AI REALITY CHECK", objective: "Separate reliable signals from misleading ones." },
  { id: 5, code: "MISSION 05", title: "BECOME AN AI EXPLORER", objective: "Reveal the collective AI profile." },
];

export const QUESTIONS: Question[] = [
  { id: 1, missionId: 1, text: "Have you ever used generative AI?", options: ["Yes, regularly", "Yes, occasionally", "I have tried it once", "Never"] },
  { id: 2, missionId: 1, text: "Which AI tools have you already explored? (select all that apply)", options: ["ChatGPT", "Microsoft Copilot", "Mistral Le Chat", "Other AI tools", "None"], multi: true },
  { id: 3, missionId: 1, text: "How often do you use AI?", options: ["Every day", "Several times per week", "Occasionally", "Never"] },
  { id: 4, missionId: 2, text: "What does LLM stand for?", options: ["Large Language Model", "Learning Logic Machine", "Language Learning Method", "Large Learning Mechanism"], correct: [0], explanation: "LLM = Large Language Model: a model trained on vast text to predict and generate language." },
  { id: 5, missionId: 2, text: "Can an AI assistant generate incorrect information while sounding confident?", options: ["Yes", "No", "I don't know"], correct: [0], explanation: "Yes — AI can hallucinate. Always verify important outputs before relying on them." },
  { id: 6, missionId: 3, text: "What would you most like AI to help you with?", options: ["Writing & summarizing documents", "Research & information discovery", "Data analysis", "Coding & automation", "Brainstorming & creativity", "Exploring scientific information", "Other"] },
  { id: 7, missionId: 4, text: "Can you safely share any ESA internal information with any public AI tool?", options: ["Yes", "No", "It depends on the tool and data classification"], correct: [2], explanation: "It depends. Only use approved tools and follow applicable ESA information-handling requirements." },
  { id: 8, missionId: 4, text: "Should AI-generated outputs be reviewed before being used for important decisions?", options: ["Yes", "No", "Only when the AI expresses uncertainty"], correct: [0], explanation: "Yes. Human review is essential — confidence in tone is not proof of accuracy." },
  { id: 9, missionId: 5, text: "How confident do you feel using AI?", options: ["Not confident yet", "A little confident", "Moderately confident", "Very confident"] },
  { id: 10, missionId: 5, text: "What would you like to explore next?", options: ["Writing better prompts", "Understanding LLMs", "AI tools available at ESA", "Building AI assistants", "AI agents & automation", "Responsible AI", "Mistral & open-weight models"] },
];

export type ProfileId = "curious" | "explorer" | "practitioner" | "navigator";

export const PROFILES: Record<ProfileId, { label: string; blurb: string }> = {
  curious: { label: "AI CURIOUS", blurb: "You are at the start of the journey — full of questions, ready to explore." },
  explorer: { label: "AI EXPLORER", blurb: "You actively chart new territory and learn by doing." },
  practitioner: { label: "AI PRACTITIONER", blurb: "You already put AI to work in your daily missions." },
  navigator: { label: "AI NAVIGATOR", blurb: "You steer confidently and help others find their way." },
};

export function computeProfile(answers: Record<number, number[]>): ProfileId {
  const usage = answers[3]?.[0] ?? 3;
  const confidence = answers[9]?.[0] ?? 0;
  const score = (3 - usage) * 0.5 + confidence * 1.5 + (answers[1]?.length ? 1 : 0);
  if (score <= 2) return "curious";
  if (score <= 4.5) return "explorer";
  if (score <= 6.5) return "practitioner";
  return "navigator";
}

export const PALETTE = {
  space950: "#050B1A",
  space900: "#0A1230",
  space800: "#111C4A",
  space700: "#1B2A6B",
  neonBlue: "#2E4BD7",
  cyan: "#6EE7FF",
  violet: "#8B7CFF",
  coral: "#FF7A3C",
  amber: "#FFB25E",
  pixelGreen: "#7CFC9A",
  pink: "#FF6EC7",
  white: "#F8F9FA",
};
