import { describe, expect, it } from "vitest";
import { sequenceSource } from "@/lib/random";
import {
  BRANDS, MAX_QUANTITY, formatCardNumber, generateCard, generateCards, isValidLuhn, luhnCheckDigit, type BrandId,
} from "./logic";

const NOW = new Date(2026, 11, 24);
const IDS = BRANDS.map((b) => b.id);

describe("luhn", () => {
  it("reconhece números de teste públicos como válidos", () => {
    for (const n of ["4111111111111111", "5555555555554444", "378282246310005", "4242424242424242"]) {
      expect(isValidLuhn(n), n).toBe(true);
    }
  });

  it("recusa um dígito trocado, texto e tamanhos absurdos", () => {
    for (const n of ["4111111111111112", "", "abc", "1", "4111 1111 1111 111x"]) {
      expect(isValidLuhn(n), n).toBe(false);
    }
  });

  it("aceita espaços e hífens no meio", () => {
    expect(isValidLuhn("4111 1111 1111 1111")).toBe(true);
    expect(isValidLuhn("4111-1111-1111-1111")).toBe(true);
  });

  it("calcula o dígito verificador", () => {
    expect(luhnCheckDigit("411111111111111")).toBe(1);
    expect(luhnCheckDigit("37828224631000")).toBe(5);
  });
});

describe("generateCard", () => {
  it("com uma fonte fixa o resultado é previsível", () => {
    const card = generateCard("visa", sequenceSource([0]), NOW);
    expect(card.number).toBe("4000000000000002");
  });

  it("todo cartão gerado passa no luhn, tem o tamanho e o prefixo da bandeira", () => {
    const prefix: Record<BrandId, RegExp> = {
      visa: /^4/,
      mastercard: /^(5[1-5]|2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720))/,
      amex: /^3[47]/,
      elo: /^(636368|438935|504175|451416|636297|401178)/,
      hipercard: /^(606282|384100|384140|384160)/,
    };
    for (const id of IDS) {
      const length = BRANDS.find((b) => b.id === id)!.length;
      for (let i = 0; i < 300; i++) {
        const { number } = generateCard(id, undefined, NOW);
        expect(number, `${id} ${number}`).toMatch(prefix[id]);
        expect(number).toHaveLength(length);
        expect(isValidLuhn(number), `${id} ${number}`).toBe(true);
      }
    }
  });

  it("amex tem 15 dígitos e cvv de 4; as outras têm cvv de 3", () => {
    expect(generateCard("amex", undefined, NOW).cvv).toMatch(/^\d{4}$/);
    for (const id of IDS.filter((x) => x !== "amex")) expect(generateCard(id, undefined, NOW).cvv, id).toMatch(/^\d{3}$/);
  });

  it("a validade é MM/AA, sempre no futuro e no máximo 5 anos à frente", () => {
    for (let i = 0; i < 300; i++) {
      const { expiry } = generateCard("visa", undefined, NOW);
      expect(expiry).toMatch(/^(0[1-9]|1[0-2])\/\d{2}$/);
      const [mm, yy] = expiry.split("/").map(Number);
      const year = 2000 + yy!;
      expect(year).toBeGreaterThanOrEqual(2027);
      expect(year).toBeLessThanOrEqual(2031);
      expect(new Date(year, mm! - 1, 1).getTime()).toBeGreaterThan(NOW.getTime());
    }
  });

  it("virada de ano: em dezembro a validade nunca cai no mesmo mês", () => {
    const { expiry } = generateCard("visa", sequenceSource([0]), new Date(2026, 11, 31));
    expect(expiry).toBe("01/27");
  });
});

describe("generateCards", () => {
  it("gera a quantidade pedida", () => {
    expect(generateCards("visa", 7, undefined, NOW)).toHaveLength(7);
  });

  it("'qualquer' sorteia bandeiras e todos continuam válidos", () => {
    const cards = Array.from({ length: 4 }, () => generateCards("any", MAX_QUANTITY, undefined, NOW)).flat();
    expect(new Set(cards.map((c) => c.brand)).size).toBeGreaterThan(1);
    for (const c of cards) expect(isValidLuhn(c.number)).toBe(true);
  });

  it("recusa quantidade fora de 1 até o máximo, decimal ou texto", () => {
    expect(() => generateCards("visa", 0)).toThrow(RangeError);
    expect(() => generateCards("visa", MAX_QUANTITY + 1)).toThrow(RangeError);
    expect(() => generateCards("visa", 2.5)).toThrow(RangeError);
    expect(() => generateCards("visa", NaN)).toThrow(RangeError);
  });
});

describe("formatCardNumber", () => {
  it("agrupa de 4 em 4, e a amex em 4-6-5", () => {
    expect(formatCardNumber("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
  });
});
