import { describe, expect, it } from "vitest";
import { ZERO_CLOCK } from "@/lib/clock";
import { addLap, formatLaps, lapExtremes, sanitizeCronState, sanitizeLaps, sulco, windProgress, type Lap } from "./logic";

describe("addLap", () => {
  it("a primeira volta usa o tempo total e as seguintes a diferença", () => {
    const one = addLap([], 4120);
    expect(one).toEqual([{ n: 1, lapMs: 4120, totalMs: 4120 }]);
    expect(addLap(one, 7990)[1]).toEqual({ n: 2, lapMs: 3870, totalMs: 7990 });
  });

  it("duas voltas no mesmo instante dão volta de 0 sem erro", () => {
    expect(addLap(addLap([], 5000), 5000)[1]?.lapMs).toBe(0);
  });
});

describe("lapExtremes", () => {
  it("com menos de 2 voltas não marca nada", () => {
    expect(lapExtremes([])).toEqual({});
    expect(lapExtremes(addLap([], 4000))).toEqual({});
  });

  it("marca a mais rápida e a mais lenta pelo número", () => {
    let laps: Lap[] = [];
    laps = addLap(laps, 4120);
    laps = addLap(laps, 7990);
    laps = addLap(laps, 12_990);
    expect(lapExtremes(laps)).toEqual({ fastest: 2, slowest: 3 });
  });
});

describe("formatLaps", () => {
  it("uma linha por volta, a mais recente primeiro, com centésimos", () => {
    const laps = addLap(addLap([], 4120), 7990);
    expect(formatLaps(laps)).toBe("02  00:03.87  00:07.99\n01  00:04.12  00:04.12");
  });
});

describe("windProgress", () => {
  it("dá uma volta completa a cada 10 minutos e recomeça", () => {
    expect(windProgress(0)).toBe(0);
    expect(windProgress(300_000)).toBe(0.5);
    expect(windProgress(600_000)).toBe(0);
    expect(windProgress(900_000)).toBe(0.5);
  });
});

describe("sulco", () => {
  it("é o minuto atual mais 1, com dois dígitos", () => {
    expect(sulco(0)).toBe("01");
    expect(sulco(59_999)).toBe("01");
    expect(sulco(60_000)).toBe("02");
    expect(sulco(660_000)).toBe("12");
  });
});

describe("dados salvos com lixo", () => {
  it("sanitizeCronState volta ao zero para qualquer coisa estranha", () => {
    for (const raw of [null, 42, {}, { clock: "x", laps: 5 }]) {
      expect(sanitizeCronState(raw)).toEqual({ clock: ZERO_CLOCK, laps: [] });
    }
  });

  it("sanitizeLaps mantém só as voltas válidas", () => {
    expect(sanitizeLaps([{ n: 1 }, { n: 1, lapMs: 5, totalMs: 5 }])).toEqual([{ n: 1, lapMs: 5, totalMs: 5 }]);
    expect(sanitizeLaps("x")).toEqual([]);
  });

  it("sanitizeCronState mantém dados válidos", () => {
    const state = { clock: { startedAt: 1000, accumulated: 50 }, laps: [{ n: 1, lapMs: 5, totalMs: 5 }] };
    expect(sanitizeCronState(state)).toEqual(state);
  });
});
