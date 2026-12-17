import { describe, expect, it } from "vitest";
import { ZERO_CLOCK, startClock } from "@/lib/clock";
import { MAX_MS, addMinute, extendTimer, parseDuration, pauseAtEnd, remaining, sanitizeTimerState, timerStatus, unwindProgress } from "./logic";

describe("parseDuration", () => {
  it("aceita mm:ss, h:mm:ss e um número sozinho como minutos", () => {
    expect(parseDuration("05:00")).toBe(300_000);
    expect(parseDuration("90:00")).toBe(5_400_000);
    expect(parseDuration("1:30:15")).toBe(5_415_000);
    expect(parseDuration("5")).toBe(300_000);
    expect(parseDuration(" 10 ")).toBe(600_000);
    expect(parseDuration("23:59:59")).toBe(86_399_000);
  });

  it("texto inválido, zero ou acima do máximo devolve null", () => {
    for (const text of ["", "abc", "0", "0:00", "00:00:00", "1:60", "1:00:60", "-5", "1.5", "24:00:00", "99:99:99", "1:2:3:4"]) {
      expect(parseDuration(text), `"${text}"`).toBeNull();
    }
  });
});

describe("addMinute", () => {
  it("soma 1 minuto e para no máximo sem erro", () => {
    expect(addMinute(60_000)).toBe(120_000);
    expect(addMinute(86_380_000)).toBe(MAX_MS);
  });
});

describe("remaining, timerStatus e unwindProgress", () => {
  const D = 10_000;
  const running = startClock(ZERO_CLOCK, 1000);

  it("o restante nunca fica negativo", () => {
    expect(remaining(running, D, 4000)).toBe(7000);
    expect(remaining(running, D, 99_999)).toBe(0);
  });

  it("cobre os quatro estados", () => {
    expect(timerStatus(ZERO_CLOCK, D, 5000)).toBe("idle");
    expect(timerStatus(running, D, 4000)).toBe("running");
    expect(timerStatus({ startedAt: null, accumulated: 3000 }, D, 5000)).toBe("paused");
    expect(timerStatus(running, D, 11_000)).toBe("done");
    expect(timerStatus({ startedAt: null, accumulated: D }, D, 99_999)).toBe("done");
  });

  it("a espiral vale 1 no começo, 0,5 na metade e 0 no fim e depois do fim", () => {
    expect(unwindProgress(ZERO_CLOCK, D, 5000)).toBe(1);
    expect(unwindProgress(running, D, 6000)).toBe(0.5);
    expect(unwindProgress(running, D, 11_000)).toBe(0);
    expect(unwindProgress(running, D, 99_999)).toBe(0);
  });
});

describe("sanitizeTimerState", () => {
  it("lixo volta para 5 minutos com o relógio zerado", () => {
    for (const raw of [null, "x", 42, { clock: {}, durationMs: -5 }, { clock: ZERO_CLOCK, durationMs: 999_999_999 }, { clock: ZERO_CLOCK, durationMs: 500 }]) {
      expect(sanitizeTimerState(raw)).toEqual({ clock: ZERO_CLOCK, durationMs: 300_000 });
    }
  });

  it("mantém um estado válido", () => {
    const state = { clock: { startedAt: 1000, accumulated: 20 }, durationMs: 600_000 };
    expect(sanitizeTimerState(state)).toEqual(state);
  });
});

describe("pauseAtEnd", () => {
  it("pausa normalmente antes do fim", () => {
    expect(pauseAtEnd({ startedAt: 0, accumulated: 0 }, 600_000, 100_000)).toEqual({ startedAt: null, accumulated: 100_000 });
  });

  it("depois do fim, não deixa o tempo acumulado passar da duração", () => {
    expect(pauseAtEnd({ startedAt: 0, accumulated: 0 }, 600_000, 1_300_000)).toEqual({ startedAt: null, accumulated: 600_000 });
  });
});

describe("extendTimer (+1 min)", () => {
  const D = 10_000;

  it("rodando ou pausado, só soma o minuto e não mexe no relógio", () => {
    const run = { clock: { startedAt: 1000, accumulated: 0 }, durationMs: D };
    expect(extendTimer(run, 4000)).toEqual({ clock: run.clock, durationMs: 70_000 });
    const paused = { clock: { startedAt: null, accumulated: 3000 }, durationMs: D };
    expect(extendTimer(paused, 4000)).toEqual({ clock: paused.clock, durationMs: 70_000 });
  });

  it("parado no zero não começa a contar", () => {
    expect(extendTimer({ clock: ZERO_CLOCK, durationMs: D }, 4000)).toEqual({ clock: ZERO_CLOCK, durationMs: 70_000 });
  });

  it("depois de acabar, acrescenta 1 minuto e volta a contar a partir de agora", () => {
    const overshoot = { clock: { startedAt: null, accumulated: 700_000 }, durationMs: 600_000 };
    const next = extendTimer(overshoot, 5000);
    expect(next).toEqual({ clock: { startedAt: 5000, accumulated: 600_000 }, durationMs: 660_000 });
    expect(remaining(next.clock, next.durationMs, 5000)).toBe(60_000);
    expect(timerStatus(next.clock, next.durationMs, 5000)).toBe("running");
  });

  it("acabou com o relógio ainda rodando: fecha no fim e recomeça", () => {
    const stillRunning = { clock: { startedAt: 0, accumulated: 0 }, durationMs: D };
    expect(extendTimer(stillRunning, 50_000)).toEqual({ clock: { startedAt: 50_000, accumulated: D }, durationMs: 70_000 });
  });

  it("no máximo, não muda nada", () => {
    const atMax = { clock: { startedAt: 1000, accumulated: 0 }, durationMs: MAX_MS };
    expect(extendTimer(atMax, 4000)).toEqual(atMax);
  });
});
