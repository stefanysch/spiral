import { describe, expect, it } from "vitest";
import { ZERO_CLOCK } from "@/lib/clock";
import {
  DEFAULT_CONFIG, advanceTo, doneTracks, hudRight, initialState, isIdle, nextPhase, parseBounded,
  sanitizeConfig, sanitizePomoState, skipPhase, upcomingSwitches, type PomoConfig, type PomoState,
} from "./logic";

const M = 60_000;
const running = (phase: PomoState["phase"], track: number, phaseMs: number, startedAt = 0): PomoState => ({
  clock: { startedAt, accumulated: 0 }, phase, track, phaseMs,
});

describe("nextPhase", () => {
  it("percorre foco, pausa curta, ..., pausa longa e volta à faixa 1", () => {
    let s: PomoState = initialState(DEFAULT_CONFIG);
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      const n = nextPhase(s, DEFAULT_CONFIG);
      seen.push(`${n.phase}${n.track}`);
      s = { ...s, ...n };
    }
    expect(seen).toEqual(["short1", "focus2", "short2", "focus3", "short3", "focus4", "long4", "focus1"]);
  });

  it("usa a duração de cada fase", () => {
    expect(nextPhase(initialState(DEFAULT_CONFIG), DEFAULT_CONFIG).phaseMs).toBe(5 * M);
    expect(nextPhase(running("focus", 4, 25 * M), DEFAULT_CONFIG).phaseMs).toBe(15 * M);
  });

  it("se as faixas baixaram abaixo da atual, a atual vira a última e leva à pausa longa", () => {
    const cfg: PomoConfig = { ...DEFAULT_CONFIG, tracks: 2 };
    expect(nextPhase(running("focus", 3, 25 * M), cfg).phase).toBe("long");
    expect(hudRight(running("focus", 3, 25 * M), cfg)).toBe("FAIXA 2/2");
  });
});

describe("skipPhase", () => {
  it("rodando, a próxima fase começa a contar agora", () => {
    const next = skipPhase(running("focus", 1, 25 * M, 1000), DEFAULT_CONFIG, 5000);
    expect(next).toEqual({ clock: { startedAt: 5000, accumulated: 0 }, phase: "short", track: 1, phaseMs: 5 * M });
  });

  it("pausado, a próxima fase fica parada no começo", () => {
    const paused: PomoState = { clock: { startedAt: null, accumulated: 3000 }, phase: "focus", track: 2, phaseMs: 25 * M };
    expect(skipPhase(paused, DEFAULT_CONFIG, 9000).clock).toEqual(ZERO_CLOCK);
  });

  it("pular um foco conta a faixa como concluída", () => {
    const next = skipPhase(running("focus", 1, 25 * M), DEFAULT_CONFIG, 1000);
    expect(doneTracks(next, DEFAULT_CONFIG)).toBe(1);
  });
});

describe("mudar a configuração no meio da sessão", () => {
  it("a fase atual termina com a duração com que começou e a próxima usa a nova", () => {
    const cfg: PomoConfig = { ...DEFAULT_CONFIG, focusMin: 50 };
    const s = running("focus", 1, 25 * M);
    expect(advanceTo(s, cfg, 24 * M).switches).toEqual([]);
    const afterFocus = advanceTo(s, cfg, 25 * M);
    expect(afterFocus.state.phase).toBe("short");
    expect(afterFocus.state.phaseMs).toBe(5 * M);
    const afterShort = advanceTo(s, cfg, 30 * M);
    expect(afterShort.state.phase).toBe("focus");
    expect(afterShort.state.track).toBe(2);
    expect(afterShort.state.phaseMs).toBe(50 * M);
  });
});

describe("advanceTo", () => {
  it("parado ou antes do fim não muda nada", () => {
    const paused: PomoState = { clock: { startedAt: null, accumulated: 1000 }, phase: "focus", track: 1, phaseMs: 25 * M };
    expect(advanceTo(paused, DEFAULT_CONFIG, 99 * M)).toEqual({ state: paused, switches: [] });
    const s = running("focus", 1, 25 * M);
    expect(advanceTo(s, DEFAULT_CONFIG, 10 * M)).toEqual({ state: s, switches: [] });
  });

  it("depois de 3 horas fechado cai na fase certa e devolve todas as trocas", () => {
    const { state, switches } = advanceTo(running("focus", 1, 25 * M), DEFAULT_CONFIG, 180 * M);
    expect(state.phase).toBe("focus");
    expect(state.track).toBe(2);
    expect(state.clock).toEqual({ startedAt: 160 * M, accumulated: 0 });
    expect(switches).toHaveLength(10);
    expect(switches[switches.length - 1]).toEqual({ at: 160 * M, phase: "focus" });
  });
});

describe("upcomingSwitches", () => {
  it("cobre o lado atual e mais um lado inteiro, passando da pausa longa", () => {
    const list = upcomingSwitches(running("focus", 1, 25 * M), DEFAULT_CONFIG);
    expect(list).toHaveLength(16);
    expect(list[0]).toEqual({ at: 25 * M, message: "☕ pausa" });
    expect(list[1]).toEqual({ at: 30 * M, message: "▶ foco" });
    expect(list[6]).toEqual({ at: 115 * M, message: "☕ pausa" });
    expect(list[7]).toEqual({ at: 130 * M, message: "▶ foco" });
    expect(list[15]).toEqual({ at: 260 * M, message: "▶ foco" });
  });

  it("na pausa longa cobre a volta ao foco e o lado seguinte inteiro; parado não agenda nada", () => {
    const list = upcomingSwitches(running("long", 4, 15 * M), DEFAULT_CONFIG);
    expect(list).toHaveLength(9);
    expect(list[0]).toEqual({ at: 15 * M, message: "▶ foco" });
    expect(list[8]).toEqual({ at: 145 * M, message: "▶ foco" });
    expect(upcomingSwitches(initialState(DEFAULT_CONFIG), DEFAULT_CONFIG)).toEqual([]);
  });
});

describe("hudRight e doneTracks", () => {
  it("mostra a faixa e troca por LADO A COMPLETO na pausa longa", () => {
    expect(hudRight(running("focus", 3, 25 * M), DEFAULT_CONFIG)).toBe("FAIXA 3/4");
    expect(hudRight(running("long", 4, 15 * M), DEFAULT_CONFIG)).toBe("LADO A COMPLETO");
  });

  it("conta as faixas concluídas", () => {
    expect(doneTracks(running("focus", 3, 1), DEFAULT_CONFIG)).toBe(2);
    expect(doneTracks(running("short", 3, 1), DEFAULT_CONFIG)).toBe(3);
    expect(doneTracks(running("long", 4, 1), DEFAULT_CONFIG)).toBe(4);
  });
});

describe("isIdle", () => {
  it("só o estado inicial parado é ocioso", () => {
    expect(isIdle(initialState(DEFAULT_CONFIG))).toBe(true);
    expect(isIdle(running("focus", 1, 25 * M))).toBe(false);
    expect(isIdle({ clock: ZERO_CLOCK, phase: "short", track: 1, phaseMs: 5 * M })).toBe(false);
  });
});

describe("configuração salva e digitada", () => {
  it("sanitizeConfig usa o padrão para lixo e limita ao permitido", () => {
    expect(sanitizeConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(sanitizeConfig("x")).toEqual(DEFAULT_CONFIG);
    expect(sanitizeConfig({ focusMin: 0, tracks: 99 })).toEqual({ ...DEFAULT_CONFIG, focusMin: 1, tracks: 8 });
    expect(sanitizeConfig({ shortMin: "5", longMin: NaN, focusMin: 200 })).toEqual({ ...DEFAULT_CONFIG, focusMin: 120 });
  });

  it("parseBounded só aceita inteiros dentro da faixa", () => {
    expect(parseBounded("25", 1, 120)).toBe(25);
    expect(parseBounded(" 7 ", 1, 120)).toBe(7);
    for (const text of ["", "0", "121", "2.5", "abc", "-3"]) expect(parseBounded(text, 1, 120), `"${text}"`).toBeNull();
  });

  it("sanitizePomoState volta ao estado inicial para lixo", () => {
    const initial = initialState(DEFAULT_CONFIG);
    for (const raw of [null, 5, {}, { clock: ZERO_CLOCK, phase: "x", track: 1, phaseMs: 1500000 }, { clock: ZERO_CLOCK, phase: "focus", track: 0, phaseMs: 1500000 }, { clock: ZERO_CLOCK, phase: "focus", track: 1, phaseMs: 5 }]) {
      expect(sanitizePomoState(raw, DEFAULT_CONFIG)).toEqual(initial);
    }
    const valid = running("short", 2, 5 * M, 1000);
    expect(sanitizePomoState(valid, DEFAULT_CONFIG)).toEqual(valid);
  });
});
