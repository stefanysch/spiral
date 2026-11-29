import { describe, expect, it } from "vitest";
import { ZERO_CLOCK, elapsed, formatDuration, isRunning, pauseClock, sanitizeClock, startClock } from "./clock";

describe("startClock e pauseClock", () => {
  it("iniciar define startedAt e iniciar de novo não muda nada", () => {
    const c = startClock(ZERO_CLOCK, 1000);
    expect(c).toEqual({ startedAt: 1000, accumulated: 0 });
    expect(startClock(c, 5000)).toBe(c);
    expect(isRunning(c)).toBe(true);
  });

  it("pausar soma o trecho e zera startedAt; pausar parado não muda nada", () => {
    const c = pauseClock(startClock(ZERO_CLOCK, 1000), 4000);
    expect(c).toEqual({ startedAt: null, accumulated: 3000 });
    expect(pauseClock(c, 9000)).toBe(c);
    expect(isRunning(c)).toBe(false);
  });
});

describe("elapsed", () => {
  it("conta o trecho em andamento", () => {
    expect(elapsed(startClock(ZERO_CLOCK, 1000), 4500)).toBe(3500);
  });

  it("soma os trechos de antes e depois de uma pausa", () => {
    const paused = pauseClock(startClock(ZERO_CLOCK, 0), 2000);
    expect(elapsed(startClock(paused, 10_000), 10_500)).toBe(2500);
  });

  it("relógio do sistema para trás nunca dá tempo negativo", () => {
    expect(elapsed({ startedAt: 5000, accumulated: 200 }, 1000)).toBe(200);
    const c = pauseClock({ startedAt: 5000, accumulated: 200 }, 1000);
    expect(c.accumulated).toBe(200);
  });
});

describe("sanitizeClock", () => {
  it("devolve o relógio zerado para qualquer lixo", () => {
    for (const raw of [null, 42, "x", {}, { startedAt: "1", accumulated: 5 }, { startedAt: null, accumulated: -5 }, { accumulated: NaN }]) {
      expect(sanitizeClock(raw)).toEqual(ZERO_CLOCK);
    }
  });

  it("mantém um relógio válido", () => {
    expect(sanitizeClock({ startedAt: 1000, accumulated: 50 })).toEqual({ startedAt: 1000, accumulated: 50 });
    expect(sanitizeClock({ startedAt: null, accumulated: 7 })).toEqual({ startedAt: null, accumulated: 7 });
  });
});

describe("formatDuration", () => {
  it("formata mm:ss abaixo de 1 hora e h:mm:ss a partir de 1 hora", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(59_999)).toBe("00:59");
    expect(formatDuration(3_600_000)).toBe("1:00:00");
    expect(formatDuration(3_661_000)).toBe("1:01:01");
  });

  it("arredonda para cima quando pedido", () => {
    expect(formatDuration(4200, { round: "ceil" })).toBe("00:05");
  });

  it("mostra centésimos truncados", () => {
    expect(formatDuration(61_230, { centis: true })).toBe("01:01.23");
    expect(formatDuration(3_661_230, { centis: true })).toBe("1:01:01.23");
  });

  it("valor negativo vira zero", () => {
    expect(formatDuration(-500)).toBe("00:00");
  });
});
