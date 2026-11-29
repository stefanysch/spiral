import { ZERO_CLOCK, isRunning, sanitizeClock, type Clock } from "@/lib/clock";

export type Phase = "focus" | "short" | "long";

export type PomoConfig = { focusMin: number; shortMin: number; longMin: number; tracks: number };

/** phaseMs é a duração com que a fase começou: mudar a configuração só vale a partir da próxima fase. */
export type PomoState = { clock: Clock; phase: Phase; track: number; phaseMs: number };

type PhaseStep = Pick<PomoState, "phase" | "track" | "phaseMs">;
export type Switch = { at: number; phase: Phase };
export type SwitchAlarm = { at: number; message: "▶ foco" | "☕ pausa" };

export const DEFAULT_CONFIG: PomoConfig = { focusMin: 25, shortMin: 5, longMin: 15, tracks: 4 };
export const LIMITS = { minutes: { min: 1, max: 120 }, tracks: { min: 2, max: 8 } } as const;

const MINUTE = 60_000;
const PHASES: readonly Phase[] = ["focus", "short", "long"];

export function phaseMsFor(phase: Phase, config: PomoConfig): number {
  const minutes = phase === "focus" ? config.focusMin : phase === "short" ? config.shortMin : config.longMin;
  return minutes * MINUTE;
}

export function initialState(config: PomoConfig): PomoState {
  return { clock: ZERO_CLOCK, phase: "focus", track: 1, phaseMs: phaseMsFor("focus", config) };
}

export function isIdle(state: PomoState): boolean {
  return state.clock.startedAt === null && state.clock.accumulated === 0 && state.phase === "focus" && state.track === 1;
}

/** se as faixas baixaram abaixo da atual, a atual vira a última. */
export function nextPhase(state: PomoState, config: PomoConfig): PhaseStep {
  const track = Math.min(state.track, config.tracks);
  if (state.phase === "focus") {
    const phase = track >= config.tracks ? "long" : "short";
    return { phase, track, phaseMs: phaseMsFor(phase, config) };
  }
  if (state.phase === "short") {
    return { phase: "focus", track: Math.min(track + 1, config.tracks), phaseMs: phaseMsFor("focus", config) };
  }
  return { phase: "focus", track: 1, phaseMs: phaseMsFor("focus", config) };
}

/** pula a fase atual. rodando, a próxima começa a contar agora; pausado, fica parada no começo. */
export function skipPhase(state: PomoState, config: PomoConfig, now: number): PomoState {
  const clock: Clock = isRunning(state.clock) ? { startedAt: now, accumulated: 0 } : ZERO_CLOCK;
  return { ...nextPhase(state, config), clock };
}

/** avança quantas fases forem necessárias até "now" (site fechado por horas) e devolve cada troca. */
export function advanceTo(state: PomoState, config: PomoConfig, now: number): { state: PomoState; switches: Switch[] } {
  let current = state;
  const switches: Switch[] = [];
  for (;;) {
    const { startedAt, accumulated } = current.clock;
    if (startedAt === null) break;
    const end = startedAt + (current.phaseMs - accumulated);
    if (now < end) break;
    const next = nextPhase(current, config);
    if (!(next.phaseMs > 0)) break;
    current = { ...next, clock: { startedAt: end, accumulated: 0 } };
    switches.push({ at: end, phase: next.phase });
  }
  return { state: current, switches };
}

/** as trocas de fase até o fim da segunda pausa longa: sobra um lado inteiro de folga para quem sai da página. */
export function upcomingSwitches(state: PomoState, config: PomoConfig): SwitchAlarm[] {
  const { startedAt, accumulated } = state.clock;
  if (startedAt === null) return [];
  const out: SwitchAlarm[] = [];
  let current = state;
  let at = startedAt + (state.phaseMs - accumulated);
  let longs = 0;
  for (;;) {
    const next = nextPhase(current, config);
    out.push({ at, message: next.phase === "focus" ? "▶ foco" : "☕ pausa" });
    if (current.phase === "long" && ++longs === 2) break;
    at += next.phaseMs;
    current = { ...current, ...next };
  }
  return out;
}

export function hudRight(state: PomoState, config: PomoConfig): string {
  return state.phase === "long" ? "LADO A COMPLETO" : `FAIXA ${Math.min(state.track, config.tracks)}/${config.tracks}`;
}

export function doneTracks(state: PomoState, config: PomoConfig): number {
  const track = Math.min(state.track, config.tracks);
  return state.phase === "focus" ? track - 1 : track;
}

function bounded(raw: unknown, min: number, max: number, fallback: number): number {
  return typeof raw === "number" && Number.isFinite(raw) ? Math.min(max, Math.max(min, Math.round(raw))) : fallback;
}

export function sanitizeConfig(raw: unknown): PomoConfig {
  const r = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const { minutes, tracks } = LIMITS;
  return {
    focusMin: bounded(r.focusMin, minutes.min, minutes.max, DEFAULT_CONFIG.focusMin),
    shortMin: bounded(r.shortMin, minutes.min, minutes.max, DEFAULT_CONFIG.shortMin),
    longMin: bounded(r.longMin, minutes.min, minutes.max, DEFAULT_CONFIG.longMin),
    tracks: bounded(r.tracks, tracks.min, tracks.max, DEFAULT_CONFIG.tracks),
  };
}

/** texto digitado num campo de configuração: só inteiros dentro da faixa. */
export function parseBounded(text: string, min: number, max: number): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= min && n <= max ? n : null;
}

export function sanitizePomoState(raw: unknown, config: PomoConfig): PomoState {
  if (typeof raw !== "object" || raw === null) return initialState(config);
  const { clock, phase, track, phaseMs } = raw as Record<string, unknown>;
  const valid = PHASES.includes(phase as Phase)
    && typeof track === "number" && Number.isInteger(track) && track >= 1 && track <= 100
    && typeof phaseMs === "number" && Number.isFinite(phaseMs)
    && phaseMs >= 1000 && phaseMs <= LIMITS.minutes.max * MINUTE;
  if (!valid) return initialState(config);
  return { clock: sanitizeClock(clock), phase: phase as Phase, track: track as number, phaseMs: phaseMs as number };
}
