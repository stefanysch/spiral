import { cryptoSource, pick, randomInt, type RandomSource } from "@/lib/random";

export type Unit = "paragraphs" | "sentences" | "words";

export type GenerateOptions = { unit: Unit; count: number; classic: boolean; html: boolean };

export type LoremOptions = { unit: Unit; counts: Record<Unit, number>; classic: boolean; html: boolean };

export const LIMITS: Record<Unit, { min: number; max: number; default: number }> = {
  paragraphs: { min: 1, max: 50, default: 3 },
  sentences: { min: 1, max: 100, default: 5 },
  words: { min: 1, max: 1000, default: 50 },
};

export const CLASSIC_SENTENCE = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";
const CLASSIC_WORDS = ["lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit"];

export const WORDS: readonly string[] = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit", "sed", "do", "eiusmod", "tempor",
  "incididunt", "ut", "labore", "et", "dolore", "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis", "nostrud",
  "exercitation", "ullamco", "laboris", "nisi", "aliquip", "ex", "ea", "commodo", "consequat", "duis", "aute", "irure",
  "in", "reprehenderit", "voluptate", "velit", "esse", "cillum", "fugiat", "nulla", "pariatur", "excepteur", "sint",
  "occaecat", "cupidatat", "non", "proident", "sunt", "culpa", "qui", "officia", "deserunt", "mollit", "anim", "id",
  "est", "laborum", "at", "vero", "eos", "accusamus", "iusto", "odio", "dignissimos", "ducimus", "blanditiis",
  "praesentium", "voluptatum", "deleniti", "atque", "corrupti", "quos", "dolores", "quas", "molestias", "excepturi",
  "occaecati", "cupiditate", "provident", "similique", "mollitia", "animi", "perspiciatis", "unde", "omnis", "iste",
  "natus", "error", "voluptatem", "accusantium", "doloremque", "laudantium", "totam", "rem", "aperiam", "eaque",
  "ipsa", "quae", "ab", "illo", "inventore", "veritatis", "quasi", "architecto", "beatae", "vitae", "dicta",
  "explicabo", "nemo", "ipsam", "quia", "voluptas", "aspernatur", "aut", "odit", "fugit", "consequuntur", "magni",
  "ratione", "sequi", "nesciunt", "neque", "porro", "quisquam", "dolorem", "adipisci", "numquam", "eius", "modi",
  "tempora", "incidunt", "magnam", "quaerat", "minima", "nostrum", "exercitationem", "ullam", "corporis", "suscipit",
  "laboriosam", "aliquid", "commodi", "consequatur", "autem", "vel", "eum", "iure", "quam", "nihil", "molestiae",
  "illum", "quo", "voluptatibus", "asperiores", "repellat", "temporibus", "officiis", "debitis", "rerum",
  "necessitatibus", "saepe", "eveniet", "voluptates", "repudiandae", "recusandae", "itaque", "earum", "hic", "tenetur",
  "sapiente", "delectus", "reiciendis", "maiores", "alias", "perferendis", "doloribus",
];

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** vazio, NaN ou texto viram o padrão da unidade; decimais arredondam para baixo; o resto é limitado à faixa. */
export function clampCount(unit: Unit, raw: string | number): number {
  const { min, max, default: fallback } = LIMITS[unit];
  const n = typeof raw === "string" ? (raw.trim() === "" ? NaN : Number(raw)) : raw;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
}

function randomSentence(source: RandomSource): string {
  const length = 6 + randomInt(10, source);
  const words = Array.from({ length }, () => pick(WORDS, source));
  if (length >= 8 && randomInt(3, source) === 0) {
    const at = 2 + randomInt(length - 4, source);
    words[at] += ",";
  }
  return `${capitalize(words.join(" "))}.`;
}

function randomWords(count: number, classic: boolean, source: RandomSource): string {
  const words = classic ? CLASSIC_WORDS.slice(0, count) : [];
  while (words.length < count) words.push(pick(WORDS, source));
  return `${capitalize(words.join(" "))}.`;
}

export function generate(options: GenerateOptions, source: RandomSource = cryptoSource): string {
  const { unit, classic, html } = options;
  const count = clampCount(unit, options.count);
  let blocks: string[];

  if (unit === "words") {
    blocks = [randomWords(count, classic, source)];
  } else if (unit === "sentences") {
    const sentences = Array.from({ length: count }, () => randomSentence(source));
    if (classic) sentences[0] = CLASSIC_SENTENCE;
    blocks = [sentences.join(" ")];
  } else {
    blocks = Array.from({ length: count }, (_, i) => {
      const sentences = Array.from({ length: 4 + randomInt(4, source) }, () => randomSentence(source));
      if (classic && i === 0) sentences[0] = CLASSIC_SENTENCE;
      return sentences.join(" ");
    });
  }

  return (html ? blocks.map((b) => `<p>${b}</p>`) : blocks).join("\n\n");
}

/** conta o texto exatamente como será copiado, tags incluídas. */
export function countText(text: string): { chars: number; charsNoSpaces: number; words: number } {
  const trimmed = text.trim();
  return {
    chars: [...text].length,
    charsNoSpaces: [...text.replace(/\s/g, "")].length,
    words: trimmed === "" ? 0 : trimmed.split(/\s+/).length,
  };
}

const UNITS: readonly Unit[] = ["paragraphs", "sentences", "words"];

export function sanitizeLoremOptions(raw: unknown): LoremOptions {
  const r = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const counts = typeof r.counts === "object" && r.counts !== null ? (r.counts as Record<string, unknown>) : {};
  const count = (unit: Unit) => clampCount(unit, typeof counts[unit] === "number" ? (counts[unit] as number) : NaN);
  return {
    unit: UNITS.includes(r.unit as Unit) ? (r.unit as Unit) : "paragraphs",
    counts: { paragraphs: count("paragraphs"), sentences: count("sentences"), words: count("words") },
    classic: typeof r.classic === "boolean" ? r.classic : true,
    html: typeof r.html === "boolean" ? r.html : false,
  };
}
