/**
 * as contas usam frações de inteiros (bigint) e só arredondam na hora de mostrar,
 * para 0,1% de 0,3 não virar 0,00030000000000000003.
 */

export type Fraction = { num: bigint; den: bigint };

export type Mode = "de" | "quantos" | "variacao" | "aumento" | "desconto";

export const MAX_DIGITS = 15;
export const DECIMAL_PLACES = 2;

/**
 * jeito brasileiro: "12,5", "1.234,56", "-3", "15%", "R$ 10".
 * ponto só é decimal quando não forma grupos de milhar ("12.5" sim, "1.234" é mil duzentos e trinta e quatro).
 */
export function parseNumber(input: string): Fraction | null {
  let text = input.replace(/\s+/g, "").replace(/^R\$/i, "").replace(/%$/, "");
  const negative = text.startsWith("-");
  if (negative) text = text.slice(1);

  let whole: string, frac = "";
  if (text.includes(",")) {
    const parts = text.split(",");
    if (parts.length !== 2) return null;
    const [w, f] = parts as [string, string];
    if (w !== "" && !/^\d+$/.test(w) && !/^\d{1,3}(\.\d{3})+$/.test(w)) return null;
    whole = w.replaceAll(".", "");
    frac = f;
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    whole = text.replaceAll(".", "");
  } else if (/^\d*\.\d+$/.test(text)) {
    [whole = "", frac = ""] = text.split(".");
  } else if (/^\d+$/.test(text)) {
    whole = text;
  } else {
    return null;
  }

  if (!/^\d*$/.test(frac) || (whole === "" && frac === "")) return null;
  const digits = (whole + frac).replace(/^0+/, "");
  if (digits.length > MAX_DIGITS) return null;

  const num = BigInt((whole || "0") + frac);
  return reduce({ num: negative ? -num : num, den: 10n ** BigInt(frac.length) });
}

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

function gcd(a: bigint, b: bigint): bigint {
  a = abs(a); b = abs(b);
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

function reduce({ num, den }: Fraction): Fraction {
  if (den < 0n) { num = -num; den = -den; }
  const g = gcd(num, den) || 1n;
  return { num: num / g, den: den / g };
}

const mul = (a: Fraction, b: Fraction) => reduce({ num: a.num * b.num, den: a.den * b.den });
const div = (a: Fraction, b: Fraction) => reduce({ num: a.num * b.den, den: a.den * b.num });
const sub = (a: Fraction, b: Fraction) => reduce({ num: a.num * b.den - b.num * a.den, den: a.den * b.den });
const add = (a: Fraction, b: Fraction) => reduce({ num: a.num * b.den + b.num * a.den, den: a.den * b.den });
const HUNDRED: Fraction = { num: 100n, den: 1n };
const ONE: Fraction = { num: 1n, den: 1n };

export type Outcome =
  | { ok: true; value: Fraction }
  | { ok: false; error: string };

/**
 * a e b seguem a ordem dos campos de cada modo:
 * - de: a% de b
 * - quantos: a é quantos % de b
 * - variacao: de a para b
 * - aumento e desconto: b com a% a mais ou a menos
 */
export function calculate(mode: Mode, a: Fraction, b: Fraction): Outcome {
  switch (mode) {
    case "de":
      return { ok: true, value: div(mul(a, b), HUNDRED) };
    case "quantos":
      if (b.num === 0n) return { ok: false, error: "não dá para calcular porcentagem de zero." };
      return { ok: true, value: mul(div(a, b), HUNDRED) };
    case "variacao":
      if (a.num === 0n) return { ok: false, error: "partindo de zero, a variação em % não existe." };
      // divide pelo valor absoluto: de -100 para -50 é uma alta de 50%, não uma queda
      return { ok: true, value: mul(div(sub(b, a), { num: abs(a.num), den: a.den }), HUNDRED) };
    case "aumento":
      return { ok: true, value: mul(b, add(ONE, div(a, HUNDRED))) };
    case "desconto":
      return { ok: true, value: mul(b, sub(ONE, div(a, HUNDRED))) };
  }
}

/** arredonda com metade se afastando do zero, como na escola: 0,125 → 0,13 e -0,125 → -0,13. */
export function formatNumber(value: Fraction, places = DECIMAL_PLACES): { text: string; exact: boolean } {
  const scale = 10n ** BigInt(places);
  const scaled = abs(value.num) * scale;
  let units = scaled / value.den;
  const rest = scaled % value.den;
  if (rest * 2n >= value.den) units += 1n;

  const intPart = (units / scale).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fracPart = (units % scale).toString().padStart(places, "0").replace(/0+$/, "");
  const negative = value.num < 0n && units !== 0n;
  return {
    text: `${negative ? "-" : ""}${intPart}${fracPart ? `,${fracPart}` : ""}`,
    exact: rest === 0n,
  };
}

/** 2 casas, ou até 6 quando 2 casas apagariam um resultado pequeno (0,05% de 1 = 0,0005). */
export function formatResult(value: Fraction): { text: string; exact: boolean } {
  const short = formatNumber(value);
  if (value.num === 0n || /[1-9]/.test(short.text)) return short;
  return formatNumber(value, 6);
}
