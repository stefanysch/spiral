import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { TOOLS } from "@/tools/registry";
import { getCategory } from "@/tools/categories";
import { useTheme } from "@/hooks/useTheme";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { OPEN_PALETTE_EVENT, isPaletteShortcut, moveSelection, rankEntries } from "@/lib/palette";

type Entry = {
  id: string;
  name: string;
  hint: string;
  icon: IconName;
  extra: readonly string[];
  run: () => void;
};

/** fica em app/ porque conhece a lista de ferramentas; os botões de fora abrem pelo OPEN_PALETTE_EVENT. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const listId = useId();

  const entries = useMemo<Entry[]>(() => [
    ...TOOLS.map((tool) => {
      const category = getCategory(tool.category);
      return {
        id: tool.slug,
        name: tool.name,
        hint: category.label,
        icon: tool.icon,
        extra: [tool.description, category.label, ...tool.keywords],
        run: () => navigate(`/${tool.slug}`),
      };
    }),
    { id: "inicio", name: "página inicial", hint: "site", icon: "arrowLeft", extra: ["inicio", "home", "voltar"], run: () => navigate("/") },
    {
      id: "tema", name: `mudar para o modo ${theme === "escuro" ? "claro" : "escuro"}`, hint: "site",
      icon: theme === "escuro" ? "sun" : "moon", extra: ["tema", "claro", "escuro", "dark", "light", "cores"], run: toggleTheme,
    },
  ], [navigate, theme, toggleTheme]);

  const results = useMemo(() => rankEntries(query, entries), [query, entries]);

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setQuery("");
      setSelected(0);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!isPaletteShortcut(e)) return;
      e.preventDefault(); // o navegador usa Ctrl+K para pesquisar na barra de endereço
      if (open) setOpen(false);
      else show();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      return;
    }
    returnFocus.current?.focus();
    returnFocus.current = null;
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  if (!open) return null;

  const choose = (entry: Entry | undefined) => {
    if (!entry) return;
    returnFocus.current = null; // trocou de página: o foco fica com a página nova
    setOpen(false);
    entry.run();
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((i) => moveSelection(i, e.key === "ArrowDown" ? 1 : -1, results.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[selected]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      e.preventDefault(); // o foco fica preso no campo enquanto a busca está aberta
    }
  };

  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="busca rápida"
        className="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-neon">
        <label className="relative flex items-center border-b border-border">
          <span className="sr-only">buscar ferramenta</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 text-muted" />
          <input ref={inputRef} type="text" value={query} autoComplete="off" spellCheck={false}
            role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={results.length > 0 ? optionId(selected) : undefined}
            onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
            onKeyDown={onInputKey}
            placeholder="para onde vamos?"
            className="min-h-14 w-full bg-transparent pl-11 pr-16 text-base text-fg outline-none placeholder:text-muted/70" />
          <kbd className="pointer-events-none absolute right-4 rounded border border-border px-1.5 font-mono text-xs text-muted">esc</kbd>
        </label>

        <ul ref={listRef} id={listId} role="listbox" aria-label="resultados" className="overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted">nada encontrado para "{query}".</li>
          )}
          {results.map((entry, index) => (
            <li key={entry.id} id={optionId(index)} data-index={index} role="option" aria-selected={index === selected}
              onMouseMove={() => setSelected(index)}
              onClick={() => choose(entry)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-l-2 px-3 text-sm transition-colors",
                index === selected ? "border-accent bg-surface-2 text-fg" : "border-transparent text-muted",
              )}>
              <Icon name={entry.icon} size={18} className={cn("shrink-0", index === selected && "text-accent")} />
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
              <span className="shrink-0 text-xs text-muted">{entry.hint}</span>
            </li>
          ))}
        </ul>

        <p className="hidden gap-4 border-t border-border px-4 py-2 text-xs text-muted sm:flex">
          <span><kbd className="font-mono">↑ ↓</kbd> escolher</span>
          <span><kbd className="font-mono">enter</kbd> abrir</span>
          <span><kbd className="font-mono">esc</kbd> fechar</span>
        </p>
      </div>
    </div>
  );
}
