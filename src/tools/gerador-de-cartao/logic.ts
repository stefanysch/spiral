/**
 * números para preencher formulários: passam na validação do campo (algoritmo de Luhn),
 * mas não são contas reais e não funcionam em gateway de pagamento, nem em modo de teste.
 */
import { cryptoSource, randomInt, type RandomSource } from "@/lib/random";

export const MAX_QUANTITY = 50;

export type BrandId = "visa" | "mastercard" | "amex" | "elo" | "hipercard";

type Brand = {
  id: BrandId;
  label: string;
  length: number;
  cvvLength: number;
  /** faixas de prefixo (inclusivas), cada ponta com o mesmo número de dígitos */
  prefixes: readonly (readonly [string, string])[];
};

export const BRANDS: readonly Brand[] = [
  { id: "visa", label: "Visa", length: 16, cvvLength: 3, prefixes: [["4", "4"]] },
  { id: "mastercard", label: "Mastercard", length: 16, cvvLength: 3, prefixes: [["51", "55"], ["2221", "2720"]] },
  { id: "amex", label: "American Express", length: 15, cvvLength: 4, prefixes: [["34", "34"], ["37", "37"]] },
  {
    id: "elo", label: "Elo", length: 16, cvvLength: 3,
    prefixes: [["636368", "636368"], ["438935", "438935"], ["504175", "504175"], ["451416", "451416"], ["636297", "636297"], ["401178", "401178"]],
  },
  {
    id: "hipercard", label: "Hipercard", length: 16, cvvLength: 3,
    prefixes: [["606282", "606282"], ["384100", "384100"], ["384140", "384140"], ["384160", "384160"]],
  },
];

export type Card = { brand: BrandId; number: string; expiry: string; cvv: string };

function luhnSum(digits: string, doubleFirstFromRight: boolean): number {
  let sum = 0;
  for (let i = digits.length - 1, double = doubleFirstFromRight; i >= 0; i--, double = !double) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum;
}

/** dígito que fecha a conta de Luhn para os dígitos que vêm antes dele. */
export function luhnCheckDigit(payload: string): number {
  return (10 - (luhnSum(payload, true) % 10)) % 10;
}

/** confere um número de cartão (aceita espaços e hífens). */
export function isValidLuhn(input: string): boolean {
  const digits = input.replace(/[\s-]/g, "");
  return /^\d{12,19}$/.test(digits) && luhnSum(digits, false) % 10 === 0;
}

function randomDigits(count: number, source: RandomSource): string {
  return Array.from({ length: count }, () => randomInt(10, source)).join("");
}

function randomPrefix(brand: Brand, source: RandomSource): string {
  const [min, max] = brand.prefixes[randomInt(brand.prefixes.length, source)]!;
  const value = Number(min) + randomInt(Number(max) - Number(min) + 1, source);
  return String(value).padStart(min.length, "0");
}

/** sempre no futuro: de 1 a 5 anos à frente do ano de "now". */
function randomExpiry(source: RandomSource, now: Date): string {
  const year = now.getFullYear() + 1 + randomInt(5, source);
  const month = 1 + randomInt(12, source);
  return `${String(month).padStart(2, "0")}/${String(year % 100).padStart(2, "0")}`;
}

export function generateCard(brandId: BrandId, source: RandomSource = cryptoSource, now: Date = new Date()): Card {
  const brand = BRANDS.find((b) => b.id === brandId)!;
  const prefix = randomPrefix(brand, source);
  const payload = prefix + randomDigits(brand.length - prefix.length - 1, source);
  return {
    brand: brand.id,
    number: payload + luhnCheckDigit(payload),
    expiry: randomExpiry(source, now),
    cvv: randomDigits(brand.cvvLength, source),
  };
}

/** "any" sorteia a bandeira de cada cartão. */
export function generateCards(
  brand: BrandId | "any", quantity: number, source: RandomSource = cryptoSource, now: Date = new Date(),
): Card[] {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new RangeError(`Escolha uma quantidade entre 1 e ${MAX_QUANTITY}.`);
  }
  return Array.from({ length: quantity }, () =>
    generateCard(brand === "any" ? BRANDS[randomInt(BRANDS.length, source)]!.id : brand, source, now));
}

/** "4111111111111111" vira "4111 1111 1111 1111"; a amex agrupa em 4-6-5. */
export function formatCardNumber(number: string): string {
  return number.length === 15
    ? number.replace(/^(\d{4})(\d{6})(\d{5})$/, "$1 $2 $3")
    : number.replace(/(\d{4})(?=\d)/g, "$1 ");
}
