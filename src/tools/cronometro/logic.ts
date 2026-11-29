import { ZERO_CLOCK, formatDuration, sanitizeClock, type Clock } from "@/lib/clock";

export type Lap = { n: number; lapMs: number; totalMs: number };

export type CronState = { clock: Clock; laps: Lap[] };

const TEN_MINUTES = 600_000;

export function addLap(laps: readonly Lap[], totalMs: number): Lap[] {
  const previousTotal = laps[laps.length - 1]?.totalMs ?? 0;
  return [...laps, { n: laps.length + 1, lapMs: Math.max(0, totalMs - previousTotal), totalMs }];
}

/** só com 2 ou mais voltas; no empate fica a primeira. */
export function lapExtremes(laps: readonly Lap[]): { fastest?: number; slowest?: number } {
  if (laps.length < 2) return {};
  let fastest = laps[0]!;
  let slowest = laps[0]!;
  for (const lap of laps) {
    if (lap.lapMs < fastest.lapMs) fastest = lap;
    if (lap.lapMs > slowest.lapMs) slowest = lap;
  }
  return { fastest: fastest.n, slowest: slowest.n };
}

/** "02  00:03.87  00:07.99", a mais recente primeiro. */
export function formatLaps(laps: readonly Lap[]): string {
  return [...laps]
    .reverse()
    .map((l) => `${String(l.n).padStart(2, "0")}  ${formatDuration(l.lapMs, { centis: true })}  ${formatDuration(l.totalMs, { centis: true })}`)
    .join("\n");
}

/** uma volta completa da espiral a cada 10 minutos, depois recomeça. */
export function windProgress(elapsedMs: number): number {
  return (elapsedMs % TEN_MINUTES) / TEN_MINUTES;
}

export function sulco(elapsedMs: number): string {
  return String(Math.floor(elapsedMs / 60_000) + 1).padStart(2, "0");
}

function isLap(x: unknown): x is Lap {
  if (typeof x !== "object" || x === null) return false;
  const l = x as Record<string, unknown>;
  return [l.n, l.lapMs, l.totalMs].every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
}

export function sanitizeLaps(raw: unknown): Lap[] {
  return Array.isArray(raw) ? raw.filter(isLap) : [];
}

export function sanitizeCronState(raw: unknown): CronState {
  if (typeof raw !== "object" || raw === null) return { clock: ZERO_CLOCK, laps: [] };
  const { clock, laps } = raw as Record<string, unknown>;
  return { clock: sanitizeClock(clock), laps: sanitizeLaps(laps) };
}
