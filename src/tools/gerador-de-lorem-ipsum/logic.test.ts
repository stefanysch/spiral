import { describe, expect, it } from "vitest";
import { sequenceSource } from "@/lib/random";
import { CLASSIC_SENTENCE, WORDS, clampCount, countText, generate, sanitizeLoremOptions, type Unit } from "./logic";

const base = { classic: false, html: false };
const sentencesOf = (text: string) => (text.match(/\./g) ?? []).length;
const wordsOf = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];

describe("WORDS", () => {
  it("é um vocabulário latino de 150 a 250 palavras, minúsculas e sem repetição", () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(150);
    expect(WORDS.length).toBeLessThanOrEqual(250);
    expect(new Set(WORDS).size).toBe(WORDS.length);
    for (const w of WORDS) expect(w).toMatch(/^[a-z]+$/);
  });
});

describe("generate", () => {
  it("com a opção clássica, começa exatamente com a frase de sempre", () => {
    for (const unit of ["paragraphs", "sentences"] as const) {
      expect(generate({ unit, count: 2, classic: true, html: false }).startsWith(CLASSIC_SENTENCE)).toBe(true);
    }
    expect(CLASSIC_SENTENCE).toBe("Lorem ipsum dolor sit amet, consectetur adipiscing elit.");
  });

  it("palavras com a opção clássica cortam a frase na quantidade pedida", () => {
    expect(generate({ unit: "words", count: 5, classic: true, html: false })).toBe("Lorem ipsum dolor sit amet.");
    const twelve = generate({ unit: "words", count: 12, classic: true, html: false });
    expect(twelve.startsWith("Lorem ipsum dolor sit amet consectetur adipiscing elit ")).toBe(true);
    expect(twelve.split(" ")).toHaveLength(12);
    expect(twelve.endsWith(".")).toBe(true);
  });

  it("palavras saem num parágrafo só, sem vírgulas", () => {
    const text = generate({ unit: "words", count: 40, ...base });
    expect(text.split(" ")).toHaveLength(40);
    expect(text).not.toContain(",");
    expect(text).not.toContain("\n");
  });

  it("frases saem num parágrafo só, na quantidade pedida", () => {
    const text = generate({ unit: "sentences", count: 4, ...base });
    expect(text).not.toContain("\n");
    expect(sentencesOf(text)).toBe(4);
  });

  it("parágrafos saem separados por linha em branco, com 4 a 7 frases cada", () => {
    const blocks = generate({ unit: "paragraphs", count: 3, ...base }).split("\n\n");
    expect(blocks).toHaveLength(3);
    for (const b of blocks) {
      expect(sentencesOf(b)).toBeGreaterThanOrEqual(4);
      expect(sentencesOf(b)).toBeLessThanOrEqual(7);
    }
  });

  it("cada frase tem de 6 a 15 palavras, com maiúscula inicial e ponto final", () => {
    const text = generate({ unit: "sentences", count: 100, ...base });
    for (const s of text.split(". ")) {
      const clean = s.replace(/\.$/, "");
      expect(clean.split(" ").length, clean).toBeGreaterThanOrEqual(6);
      expect(clean.split(" ").length, clean).toBeLessThanOrEqual(15);
      expect(clean[0]).toBe(clean[0]!.toUpperCase());
    }
  });

  it("sem a opção clássica só sai palavra do vocabulário", () => {
    const text = generate({ unit: "paragraphs", count: 5, ...base });
    for (const w of wordsOf(text)) expect(WORDS, w).toContain(w);
  });

  it("com <p>, cada parágrafo é envolvido; frases e palavras saem com um só", () => {
    const two = generate({ unit: "paragraphs", count: 2, classic: false, html: true });
    expect(two.match(/<p>/g)).toHaveLength(2);
    for (const b of two.split("\n\n")) {
      expect(b.startsWith("<p>")).toBe(true);
      expect(b.endsWith("</p>")).toBe(true);
    }
    expect(generate({ unit: "sentences", count: 4, classic: false, html: true }).match(/<p>/g)).toHaveLength(1);
    expect(generate({ unit: "words", count: 4, classic: false, html: true }).match(/<p>/g)).toHaveLength(1);
  });

  it("com uma fonte fixa o resultado é sempre o mesmo", () => {
    const opts = { unit: "sentences", count: 3, ...base } as const;
    expect(generate(opts, sequenceSource([7]))).toBe(generate(opts, sequenceSource([7])));
  });
});

describe("quantidade vazia, zero ou fora da faixa", () => {
  it("clampCount ajusta ao limite ou ao padrão da unidade", () => {
    expect(clampCount("paragraphs", "")).toBe(3);
    expect(clampCount("paragraphs", "0")).toBe(1);
    expect(clampCount("paragraphs", "-3")).toBe(1);
    expect(clampCount("paragraphs", "2000")).toBe(50);
    expect(clampCount("sentences", "")).toBe(5);
    expect(clampCount("words", "2.5")).toBe(2);
    expect(clampCount("words", "abc")).toBe(50);
    expect(clampCount("words", NaN)).toBe(50);
    expect(clampCount("words", 5000)).toBe(1000);
  });

  it("generate nunca devolve texto vazio nem passa do limite", () => {
    for (const unit of ["paragraphs", "sentences", "words"] as const satisfies readonly Unit[]) {
      for (const count of [0, -3, NaN, 2.5, 99_999]) {
        const text = generate({ unit, count, ...base });
        expect(text.length, `${unit} ${count}`).toBeGreaterThan(0);
      }
    }
    expect(generate({ unit: "words", count: 99_999, ...base }).split(" ")).toHaveLength(1000);
  });
});

describe("countText", () => {
  it("conta caracteres com e sem espaços e palavras", () => {
    expect(countText("Um dois")).toEqual({ chars: 7, charsNoSpaces: 6, words: 2 });
    expect(countText("")).toEqual({ chars: 0, charsNoSpaces: 0, words: 0 });
  });

  it("conta o texto exatamente como será copiado, com as tags", () => {
    expect(countText("<p>Um</p>").chars).toBe(9);
  });
});

describe("sanitizeLoremOptions", () => {
  it("lixo volta ao padrão", () => {
    const defaults = { unit: "paragraphs", counts: { paragraphs: 3, sentences: 5, words: 50 }, classic: true, html: false };
    for (const raw of [null, 5, "x", {}, { unit: "x", counts: 7, classic: "sim" }]) {
      expect(sanitizeLoremOptions(raw)).toEqual(defaults);
    }
  });

  it("mantém valores válidos e ajusta quantidades fora da faixa", () => {
    const raw = { unit: "words", counts: { paragraphs: 9, sentences: 0, words: 5000 }, classic: false, html: true };
    expect(sanitizeLoremOptions(raw)).toEqual({ unit: "words", counts: { paragraphs: 9, sentences: 1, words: 1000 }, classic: false, html: true });
  });
});
