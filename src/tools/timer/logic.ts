import { ZERO_CLOCK, elapsed, isRunning, pauseClock, sanitizeClock, startClock, type Clock } from "@/lib/clock";

/** 23:59:59 */
export const MAX_MS = 86_399_000;
export const PRESETS_MIN = [1, 5, 10, 15, 25] as const;
const DEFAULT_MS = 300_000;

export type TimerStatus = "idle" | "running" | "paused" | "done";
export type TimerState = { clock: Clock; durationMs: number };

/** aceita "mm:ss", "h:mm:ss" ou um número sozinho (minutos). null se vazio, inválido, zero ou acima do máximo. */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(":");
  if (parts.length > 3 || !parts.every((p) => /^\d+$/.test(p))) return null;
  const n = parts.map(Number);
  let seconds: number;
  if (n.length === 1) {
    seconds = n[0]! * 60;
  } else if (n.length === 2) {
    if (n[1]! > 59) return null;
    seconds = n[0]! * 60 + n[1]!;
  } else {
    if (n[1]! > 59 || n[2]! > 59) return null;
    seconds = n[0]! * 3600 + n[1]! * 60 + n[2]!;
  }
  const ms = seconds * 1000;
  return ms > 0 && ms <= MAX_MS ? ms : null;
}

export function addMinute(durationMs: number): number {
  return Math.min(MAX_MS, durationMs + 60_000);
}

export function remaining(clock: Clock, durationMs: number, now: number): number {
  return Math.max(0, durationMs - elapsed(clock, now));
}

export function timerStatus(clock: Clock, durationMs: number, now: number): TimerStatus {
  const used = isRunning(clock) || clock.accumulated > 0;
  if (!used) return "idle";
  if (remaining(clock, durationMs, now) === 0) return "done";
  return isRunning(clock) ? "running" : "paused";
}

export function unwindProgress(clock: Clock, durationMs: number, now: number): number {
  return remaining(clock, durationMs, now) / durationMs;
}

export function sanitizeTimerState(raw: unknown): TimerState {
  if (typeof raw !== "object" || raw === null) return { clock: ZERO_CLOCK, durationMs: DEFAULT_MS };
  const { clock, durationMs } = raw as Record<string, unknown>;
  const ok = typeof durationMs === "number" && Number.isFinite(durationMs) && durationMs >= 1000 && durationMs <= MAX_MS;
  return { clock: sanitizeClock(clock), durationMs: ok ? durationMs : DEFAULT_MS };
}

/** pausa e não deixa o tempo acumulado passar da duração. */
export function pauseAtEnd(clock: Clock, durationMs: number, now: number): Clock {
  const paused = pauseClock(clock, now);
  return { ...paused, accumulated: Math.min(paused.accumulated, durationMs) };
}

/** "+1 min". se o timer já tinha acabado, ele volta a contar a partir de agora. */
export function extendTimer(state: TimerState, now: number): TimerState {
  const durationMs = addMinute(state.durationMs);
  if (durationMs === state.durationMs) return state;
  if (timerStatus(state.clock, state.durationMs, now) !== "done") return { clock: state.clock, durationMs };
  return { clock: startClock(pauseAtEnd(state.clock, state.durationMs, now), now), durationMs };
}
