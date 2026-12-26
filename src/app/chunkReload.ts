import { canReload } from "@/lib/chunkError";

const KEY = "spiral:recarregou-por-deploy";

/** recarrega a página uma vez. devolve false se já recarregou há pouco (ou se não dá para lembrar disso). */
export function reloadOnceForNewDeploy(): boolean {
  let last: number | null = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    last = raw === null || !Number.isFinite(Number(raw)) ? null : Number(raw);
  } catch {
    return false;
  }
  const now = Date.now();
  if (!canReload(last, now)) return false;
  try {
    sessionStorage.setItem(KEY, String(now));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** o vite avisa com este evento quando o arquivo de uma ferramenta não carrega. */
export function watchChunkErrors(): void {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadOnceForNewDeploy()) event.preventDefault();
  });
}
