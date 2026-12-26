/** janela em que um segundo recarregamento é recusado, para um erro que não some não virar laço infinito. */
export const RELOAD_GUARD_MS = 10_000;

const PATTERNS = [
  /dynamically imported module/i,
  /importing a module script failed/i,
  /loading (css )?chunk [\w-]+ failed/i,
];

/** o erro de uma ferramenta que não carregou porque o arquivo dela mudou num deploy novo. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return PATTERNS.some((pattern) => pattern.test(message));
}

export function canReload(lastReloadAt: number | null, now: number): boolean {
  return lastReloadAt === null || Math.abs(now - lastReloadAt) >= RELOAD_GUARD_MS;
}
