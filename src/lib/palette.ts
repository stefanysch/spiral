import { normalizeForSearch } from "./text";

/** permite abrir a busca de um componente que não pode importar a tela dela (regra de arquitetura). */
export const OPEN_PALETTE_EVENT = "spiral:abrir-busca";

export function openPalette(): void {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

export type PaletteEntry = {
  name: string;
  extra: readonly string[];
};

/**
 * nota de um item para a busca. menor é melhor; null quer dizer que não combina.
 * 0: o nome começa com o que foi digitado ("cro" → cronômetro)
 * 1: todas as palavras aparecem no nome
 * 2: todas as palavras são começo de palavra nos outros textos ("tema" acha "tema", não "sistema")
 * 3: todas as palavras aparecem em qualquer lugar dos textos
 */
export function paletteScore(query: string, entry: PaletteEntry): number | null {
  const q = normalizeForSearch(query);
  if (q === "") return 3;
  const name = normalizeForSearch(entry.name);
  if (name.startsWith(q)) return 0;
  const words = q.split(" ");
  if (words.every((w) => name.includes(w))) return 1;
  const all = normalizeForSearch([entry.name, ...entry.extra].join(" "));
  if (!words.every((w) => all.includes(w))) return null;
  const starts = all.split(/[^a-z0-9]+/);
  return words.every((w) => starts.some((t) => t.startsWith(w))) ? 2 : 3;
}

/** empates mantêm a ordem original da lista. */
export function rankEntries<T extends PaletteEntry>(query: string, entries: readonly T[]): T[] {
  return entries
    .map((entry, index) => ({ entry, index, score: paletteScore(query, entry) }))
    .filter((r): r is { entry: T; index: number; score: number } => r.score !== null)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((r) => r.entry);
}

/** dá a volta nas pontas; lista vazia fica em 0. */
export function moveSelection(current: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return (((current + delta) % length) + length) % length;
}

export function isPaletteShortcut(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): boolean {
  return e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
}

export function shortcutLabel(platform: string): string {
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘K" : "Ctrl K";
}
