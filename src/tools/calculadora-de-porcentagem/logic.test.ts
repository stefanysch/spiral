import { describe, expect, it } from "vitest";
import { calculate, formatNumber, formatResult, parseNumber, type Fraction, type Mode } from "./logic";

const n = (text: string): Fraction => {
  const value = parseNumber(text);
  if (!value) throw new Error(`não entendeu ${text}`);
  return value;
};

const run = (mode: Mode, a: string, b: string) => {
  const result = calculate(mode, n(a), n(b));
  return result.ok ? formatNumber(result.value).text : result.error;
};

describe("parseNumber", () => {
  it("entende o jeito brasileiro", () => {
    expect(parseNumber("15")).toEqual({ num: 15n, den: 1n });
    expect(parseNumber("12,5")).toEqual({ num: 25n, den: 2n });
    expect(parseNumber("1.234,56")).toEqual({ num: 30864n, den: 25n });
    expect(parseNumber("1.234")).toEqual({ num: 1234n, den: 1n });
    expect(parseNumber("12.5")).toEqual({ num: 25n, den: 2n });
    expect(parseNumber(",5")).toEqual({ num: 1n, den: 2n });
  });
  it("aceita sinal, % e R$", () => {
    expect(parseNumber("-3")).toEqual({ num: -3n, den: 1n });
    expect(parseNumber("15%")).toEqual({ num: 15n, den: 1n });
    expect(parseNumber("R$ 10,00")).toEqual({ num: 10n, den: 1n });
  });
  it("recusa o que não é número", () => {
    for (const bad of ["", " ", ",", "-", "abc", "1,2,3", "1..2", "1e3", "--1", "1.2.3,4", "%"]) {
      expect(parseNumber(bad), bad).toBeNull();
    }
  });
  it("recusa números grandes demais", () => {
    expect(parseNumber("1234567890123456")).toBeNull();
    expect(parseNumber("123456789012345")).not.toBeNull();
  });
});

describe("calculate", () => {
  it("a% de b", () => {
    expect(run("de", "15", "200")).toBe("30");
    expect(run("de", "12,5", "80")).toBe("10");
    expect(run("de", "0,1", "0,3")).toBe("0");
    expect(run("de", "33", "1.000")).toBe("330");
  });
  it("a é quantos % de b", () => {
    expect(run("quantos", "30", "200")).toBe("15");
    expect(run("quantos", "1", "3")).toBe("33,33");
    expect(run("quantos", "5", "0")).toBe("não dá para calcular porcentagem de zero.");
  });
  it("variação de a para b", () => {
    expect(run("variacao", "100", "150")).toBe("50");
    expect(run("variacao", "200", "150")).toBe("-25");
    expect(run("variacao", "-100", "-50")).toBe("50");
    expect(run("variacao", "0", "10")).toBe("partindo de zero, a variação em % não existe.");
  });
  it("aumento e desconto", () => {
    expect(run("aumento", "10", "200")).toBe("220");
    expect(run("desconto", "10", "200")).toBe("180");
    expect(run("desconto", "100", "50")).toBe("0");
    expect(run("aumento", "7,5", "19,90")).toBe("21,39");
  });
});

describe("formatNumber", () => {
  it("separa milhares e tira zeros sobrando", () => {
    expect(formatNumber(n("1234567,5")).text).toBe("1.234.567,5");
    expect(formatNumber(n("10,00")).text).toBe("10");
  });
  it("arredonda com metade se afastando do zero e avisa quando não é exato", () => {
    expect(formatNumber(n("0,125"))).toEqual({ text: "0,13", exact: false });
    expect(formatNumber(n("-0,125"))).toEqual({ text: "-0,13", exact: false });
    expect(formatNumber(n("0,12"))).toEqual({ text: "0,12", exact: true });
  });
  it("não mostra -0", () => {
    expect(formatNumber(n("-0,001")).text).toBe("0");
  });
});

describe("formatResult", () => {
  it("usa 2 casas normalmente", () => {
    expect(formatResult(n("33,3333")).text).toBe("33,33");
  });
  it("usa mais casas para não apagar um resultado pequeno", () => {
    expect(formatResult(n("0,0005"))).toEqual({ text: "0,0005", exact: true });
    expect(formatResult(n("0,0000001")).text).toBe("0");
  });
});
