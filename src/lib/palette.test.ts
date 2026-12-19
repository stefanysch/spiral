import { describe, expect, it } from "vitest";
import { isPaletteShortcut, moveSelection, paletteScore, rankEntries, shortcutLabel } from "./palette";

const tools = [
  { name: "gerador de CPF", extra: ["documentos", "cadastro pessoa física"] },
  { name: "cronômetro", extra: ["tempo", "stopwatch"] },
  { name: "calculadora de horas", extra: ["tempo", "somar horários"] },
  { name: "timer", extra: ["tempo", "contagem regressiva", "cronometro"] },
];

describe("paletteScore", () => {
  it("dá nota melhor para nome que começa com a busca", () => {
    expect(paletteScore("cro", tools[1]!)).toBe(0);
  });
  it("acha palavras soltas no nome, sem acento", () => {
    expect(paletteScore("horas calc", tools[2]!)).toBe(1);
  });
  it("procura também nos outros textos", () => {
    expect(paletteScore("regressiva", tools[3]!)).toBe(2);
  });
  it("começo de palavra vale mais que pedaço no meio", () => {
    expect(paletteScore("tema", { name: "trocar o modo", extra: ["tema"] })).toBe(2);
    expect(paletteScore("tema", { name: "gerador", extra: ["sistema"] })).toBe(3);
  });
  it("devolve null quando não combina", () => {
    expect(paletteScore("cnpj", tools[0]!)).toBeNull();
  });
  it("busca vazia combina com tudo", () => {
    expect(paletteScore("  ", tools[0]!)).toBe(3);
  });
});

describe("rankEntries", () => {
  it("põe o nome que começa com a busca antes de quem só cita a palavra", () => {
    expect(rankEntries("cronometro", tools).map((t) => t.name)).toEqual(["cronômetro", "timer"]);
  });
  it("mantém a ordem original nos empates", () => {
    expect(rankEntries("tempo", tools).map((t) => t.name)).toEqual(["cronômetro", "calculadora de horas", "timer"]);
  });
  it("busca vazia devolve a lista inteira na mesma ordem", () => {
    expect(rankEntries("", tools)).toEqual(tools);
  });
});

describe("moveSelection", () => {
  it("anda para baixo e para cima", () => {
    expect(moveSelection(0, 1, 3)).toBe(1);
    expect(moveSelection(2, -1, 3)).toBe(1);
  });
  it("dá a volta nas pontas", () => {
    expect(moveSelection(2, 1, 3)).toBe(0);
    expect(moveSelection(0, -1, 3)).toBe(2);
  });
  it("lista vazia fica em 0", () => {
    expect(moveSelection(0, 1, 0)).toBe(0);
  });
});

describe("isPaletteShortcut", () => {
  const key = (k: string, mods: Partial<Record<"ctrlKey" | "metaKey" | "altKey" | "shiftKey", boolean>> = {}) =>
    ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods });
  it("aceita Ctrl+K e Cmd+K", () => {
    expect(isPaletteShortcut(key("k", { ctrlKey: true }))).toBe(true);
    expect(isPaletteShortcut(key("K", { metaKey: true }))).toBe(true);
  });
  it("ignora K sozinho e combinações com Alt ou Shift", () => {
    expect(isPaletteShortcut(key("k"))).toBe(false);
    expect(isPaletteShortcut(key("k", { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isPaletteShortcut(key("k", { ctrlKey: true, altKey: true }))).toBe(false);
  });
});

describe("shortcutLabel", () => {
  it("mostra ⌘K no Mac e Ctrl K no resto", () => {
    expect(shortcutLabel("MacIntel")).toBe("⌘K");
    expect(shortcutLabel("Win32")).toBe("Ctrl K");
  });
});
