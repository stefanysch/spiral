import { describe, expect, it } from "vitest";
import { RELOAD_GUARD_MS, canReload, isChunkLoadError } from "./chunkError";

describe("isChunkLoadError", () => {
  it("reconhece a mensagem do chrome e do edge (a do erro real do site)", () => {
    const real = "error loading dynamically imported module: https://sspiral.vercel.app/assets/Cronometro-BbTj8aFl.js";
    expect(isChunkLoadError(new TypeError(real))).toBe(true);
    expect(isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: https://x/assets/a.js"))).toBe(true);
  });

  it("reconhece a mensagem do safari e a do firefox", () => {
    expect(isChunkLoadError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isChunkLoadError(new TypeError("error loading dynamically imported module"))).toBe(true);
  });

  it("aceita texto puro e ignora maiúsculas", () => {
    expect(isChunkLoadError("ERROR LOADING DYNAMICALLY IMPORTED MODULE: x")).toBe(true);
  });

  it("não confunde outros erros com falha de carregamento", () => {
    for (const e of [new Error("x is not a function"), new RangeError("quantidade inválida"), "", null, undefined, 42, {}, { status: 404 }]) {
      expect(isChunkLoadError(e), String(e)).toBe(false);
    }
  });
});

describe("canReload", () => {
  const NOW = 1_000_000;

  it("a primeira vez pode recarregar", () => {
    expect(canReload(null, NOW)).toBe(true);
  });

  it("não recarrega de novo logo depois de já ter recarregado, para não entrar em laço", () => {
    expect(canReload(NOW - 1000, NOW)).toBe(false);
    expect(canReload(NOW - (RELOAD_GUARD_MS - 1), NOW)).toBe(false);
  });

  it("passada a janela de segurança, pode recarregar outra vez", () => {
    expect(canReload(NOW - RELOAD_GUARD_MS, NOW)).toBe(true);
    expect(canReload(NOW - 10 * RELOAD_GUARD_MS, NOW)).toBe(true);
  });

  it("relógio do sistema voltando para trás também bloqueia, em vez de recarregar sem parar", () => {
    expect(canReload(NOW + 1000, NOW)).toBe(false);
  });
});
