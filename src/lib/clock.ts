/**
 * o tempo decorrido é sempre calculado (agora - início), então não atrasa com a aba
 * em segundo plano e sobrevive a recarregar a página. valores em ms; "now" vem de Date.now().
 */

export type Clock = {
  /** null quando parado */
  startedAt: number | null;
  accumulated: number;
};

export const ZERO_CLOCK: Clock = { startedAt: null, accumulated: 0 };

export function isRunning(clock: Clock): boolean {
  return clock.startedAt !== null;
}

export function startClock(clock: Clock, now: number): Clock {
  return isRunning(clock) ? clock : { startedAt: now, accumulated: clock.accumulated };
}

export function pauseClock(clock: Clock, now: number): Clock {
  if (clock.startedAt === null) return clock;
  return { startedAt: null, accumulated: clock.accumulated + Math.max(0, now - clock.startedAt) };
}

/** tempo decorrido. nunca negativo, mesmo se o relógio do sistema voltar. */
export function elapsed(clock: Clock, now: number): number {
  return clock.accumulated + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

export function sanitizeClock(raw: unknown): Clock {
  if (typeof raw !== "object" || raw === null) return ZERO_CLOCK;
  const { startedAt, accumulated } = raw as Record<string, unknown>;
  const okAccumulated = typeof accumulated === "number" && Number.isFinite(accumulated) && accumulated >= 0;
  const okStarted = startedAt === null || (typeof startedAt === "number" && Number.isFinite(startedAt));
  return okAccumulated && okStarted ? { startedAt: startedAt as number | null, accumulated } : ZERO_CLOCK;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** round "ceil" é para contagem regressiva: com 4,2 s restantes mostra 00:05. */
export function formatDuration(ms: number, opts: { centis?: boolean; round?: "floor" | "ceil" } = {}): string {
  const safe = Math.max(0, ms);
  const totalSeconds = opts.round === "ceil" ? Math.ceil(safe / 1000) : Math.floor(safe / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const base = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  return opts.centis ? `${base}.${pad(Math.floor((safe % 1000) / 10))}` : base;
}
