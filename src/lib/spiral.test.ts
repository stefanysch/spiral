import { describe, expect, it } from "vitest";
import { coilPath, spiralPath } from "./spiral";

function firstPoint(d: string): [number, number] {
  const m = /^M(-?[\d.]+) (-?[\d.]+)/.exec(d);
  if (!m) throw new Error(`caminho inesperado: ${d}`);
  return [Number(m[1]), Number(m[2])];
}

describe("spiralPath", () => {
  it("a espiral inteira sai do centro e termina no raio máximo", () => {
    const d = spiralPath(6, 100, 0, 1);
    expect(d.startsWith("M0.00 0.00")).toBe(true);
    expect(d.endsWith("L100.00 0.00")).toBe(true);
  });

  it("trecho vazio devolve texto vazio", () => {
    expect(spiralPath(6, 100, 0.5, 0.5)).toBe("");
    expect(spiralPath(6, 100, 0.8, 0.2)).toBe("");
  });

  it("from e to fora de 0..1 são limitados", () => {
    expect(spiralPath(6, 100, -1, 2)).toBe(spiralPath(6, 100, 0, 1));
  });

  it("o trecho de 0.5 a 1 começa a meio raio do centro", () => {
    const [x, y] = firstPoint(spiralPath(6, 100, 0.5, 1));
    expect(Math.hypot(x, y)).toBeCloseTo(50, 1);
  });

  it("um trecho pequeno ainda tem pelo menos dois pontos", () => {
    const d = spiralPath(6, 100, 0.5, 0.5001);
    expect(d.split("L").length).toBeGreaterThanOrEqual(2);
  });
});

describe("coilPath", () => {
  it("é a espiral de semicírculos da logo, um semicírculo por passo", () => {
    expect(coilPath(1)).toBe("M1 0 A1 1 0 0 0 -1 0");
    expect(coilPath(4)).toBe("M1 0 A1 1 0 0 0 -1 0 A2 2 0 0 0 3 0 A3 3 0 0 0 -3 0 A4 4 0 0 0 5 0");
  });
});
