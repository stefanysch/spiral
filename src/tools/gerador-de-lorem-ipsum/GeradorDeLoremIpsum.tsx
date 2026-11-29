import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { ResultBox } from "@/components/ui/Result";
import { Segmented } from "@/components/ui/Segmented";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { LIMITS, clampCount, countText, generate, sanitizeLoremOptions, type Unit } from "./logic";

const UNITS = [
  { value: "paragraphs", label: "parágrafos" },
  { value: "sentences", label: "frases" },
  { value: "words", label: "palavras" },
] as const;

const format = (n: number) => n.toLocaleString("pt-BR");

export default function GeradorDeLoremIpsum() {
  const [saved, setSaved] = useLocalStorage<unknown>("lorem-ipsum", null);
  const options = sanitizeLoremOptions(saved);
  const { unit, classic, html } = options;
  const [text, setText] = useState(() => String(options.counts[unit]));
  const [nonce, setNonce] = useState(0);

  const count = clampCount(unit, text);
  const adjusted = text.trim() !== "" && String(count) !== text.trim();
  const result = useMemo(() => generate({ unit, count, classic, html }), [unit, count, classic, html, nonce]);
  const stats = countText(result);

  const changeUnit = (next: Unit) => {
    setSaved({ ...options, unit: next });
    setText(String(options.counts[next]));
  };
  const changeCount = (value: string) => {
    setText(value);
    setSaved({ ...options, counts: { ...options.counts, [unit]: clampCount(unit, value) } });
  };

  return (
    <>
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <Segmented label="gerar" options={UNITS} value={unit} onChange={changeUnit} />
        <div className="sm:w-48">
          <TextField label="quantos" mono inputMode="numeric" value={text}
            hint={`de ${LIMITS[unit].min} a ${LIMITS[unit].max}`}
            onChange={(e) => changeCount(e.target.value)} />
        </div>
        {adjusted && <Notice tone="info">ajustei para {count}.</Notice>}
        <div className="flex flex-col gap-2">
          <Checkbox label="começar com “Lorem ipsum dolor sit amet...”" checked={classic}
            onChange={(e) => setSaved({ ...options, classic: e.target.checked })} />
          <Checkbox label="com <p>" checked={html}
            onChange={(e) => setSaved({ ...options, html: e.target.checked })} />
        </div>
        <div>
          <Button variant="primary" onClick={() => setNonce((n) => n + 1)}>gerar de novo</Button>
        </div>
      </div>

      <ResultBox label="texto" value={result} mono={false}>
        <span className="block whitespace-pre-wrap">{result}</span>
      </ResultBox>
      <p className="font-mono text-xs text-muted">
        {format(stats.chars)} caracteres · {format(stats.charsNoSpaces)} sem espaços · {format(stats.words)} palavras
      </p>
    </>
  );
}
