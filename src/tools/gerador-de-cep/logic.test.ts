import { describe, expect, it } from "vitest";
import { sequenceSource } from "@/lib/random";
import { CEPS } from "./data";
import { MAX_QUANTITY, UFS, availableCount, formatCep, generateCeps, type Address } from "./logic";

const FAKE: Record<string, Address[]> = {
  SP: [
    { cep: "01001000", street: "Praça da Sé", neighborhood: "Sé", city: "São Paulo", uf: "SP" },
    { cep: "01310100", street: "Avenida Paulista", neighborhood: "Bela Vista", city: "São Paulo", uf: "SP" },
    { cep: "01311000", street: "Alameda Santos", neighborhood: "Cerqueira César", city: "São Paulo", uf: "SP" },
  ],
  RJ: [{ cep: "20010000", street: "Rua Primeiro de Março", neighborhood: "Centro", city: "Rio de Janeiro", uf: "RJ" }],
};

describe("formatCep", () => {
  it("coloca o hífen: 01001000 vira 01001-000", () => {
    expect(formatCep("01001000", true)).toBe("01001-000");
    expect(formatCep("01001000", false)).toBe("01001000");
  });
});

describe("generateCeps", () => {
  it("sorteia do estado escolhido, sem repetir", () => {
    const list = generateCeps(FAKE, "SP", 3);
    expect(list).toHaveLength(3);
    expect(new Set(list.map((a) => a.cep)).size).toBe(3);
    for (const a of list) expect(a.uf).toBe("SP");
  });

  it("com 'qualquer', mistura estados", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) for (const a of generateCeps(FAKE, "any", 1)) seen.add(a.uf);
    expect([...seen].sort()).toEqual(["RJ", "SP"]);
  });

  it("com uma fonte fixa o resultado é previsível", () => {
    expect(generateCeps(FAKE, "SP", 1, sequenceSource([0]))[0]!.cep).toBe("01001000");
  });

  it("pedir mais do que a lista do estado tem devolve só o que existe", () => {
    expect(generateCeps(FAKE, "RJ", 5)).toHaveLength(1);
    expect(availableCount(FAKE, "RJ")).toBe(1);
    expect(availableCount(FAKE, "any")).toBe(4);
  });

  it("estado sem nenhum CEP na lista devolve lista vazia, sem quebrar", () => {
    expect(generateCeps(FAKE, "AC", 3)).toEqual([]);
    expect(availableCount(FAKE, "AC")).toBe(0);
  });

  it("recusa quantidade fora de 1 até o máximo, decimal ou texto", () => {
    expect(() => generateCeps(FAKE, "SP", 0)).toThrow(RangeError);
    expect(() => generateCeps(FAKE, "SP", MAX_QUANTITY + 1)).toThrow(RangeError);
    expect(() => generateCeps(FAKE, "SP", 1.5)).toThrow(RangeError);
    expect(() => generateCeps(FAKE, "SP", NaN)).toThrow(RangeError);
  });
});

/** faixas de CEP de cada estado, conforme os Correios (cada par é início e fim, com 5 dígitos). */
const RANGES: Record<string, readonly (readonly [number, number])[]> = {
  AC: [[69900, 69999]], AL: [[57000, 57999]], AP: [[68900, 68999]], AM: [[69000, 69299], [69400, 69899]],
  BA: [[40000, 48999]], CE: [[60000, 63999]], DF: [[70000, 72799], [73000, 73699]], ES: [[29000, 29999]],
  GO: [[72800, 72999], [73700, 76799]], MA: [[65000, 65999]], MT: [[78000, 78899]], MS: [[79000, 79999]],
  MG: [[30000, 39999]], PA: [[66000, 68899]], PB: [[58000, 58999]], PR: [[80000, 87999]],
  PE: [[50000, 56999]], PI: [[64000, 64999]], RJ: [[20000, 28999]], RN: [[59000, 59999]],
  RS: [[90000, 99999]], RO: [[76800, 76999]], RR: [[69300, 69399]], SC: [[88000, 89999]],
  SP: [[1000, 19999]], SE: [[49000, 49999]], TO: [[77000, 77995]],
};

describe("lista de CEPs reais embutida", () => {
  it("tem os 27 estados, cada um com pelo menos 5 endereços", () => {
    expect(UFS.map((u) => u.uf).sort()).toEqual(Object.keys(RANGES).sort());
    for (const { uf } of UFS) expect(availableCount(CEPS, uf), uf).toBeGreaterThanOrEqual(5);
  });

  it("todo CEP tem 8 dígitos, endereço completo e cai na faixa do próprio estado", () => {
    for (const [uf, list] of Object.entries(CEPS)) {
      for (const a of list) {
        expect(a.cep, `${uf} ${a.cep}`).toMatch(/^\d{8}$/);
        expect(a.uf).toBe(uf);
        expect(a.street && a.neighborhood && a.city, a.cep).toBeTruthy();
        const prefix = Number(a.cep.slice(0, 5));
        expect(RANGES[uf]!.some(([from, to]) => prefix >= from && prefix <= to), `${uf} ${a.cep}`).toBe(true);
      }
    }
  });

  it("não tem CEP repetido", () => {
    const all = Object.values(CEPS).flat().map((a) => a.cep);
    expect(new Set(all).size).toBe(all.length);
  });

  it("não tem CEP de edifício ou empresa (final 900 a 999)", () => {
    for (const a of Object.values(CEPS).flat()) expect(Number(a.cep.slice(5)), a.cep).toBeLessThan(900);
  });
});
