import { useState } from "react";
import { TextField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { ResultBox } from "@/components/ui/Result";
import { calculate, formatResult, parseNumber, type Fraction, type Mode } from "./logic";

const MODES: readonly { value: Mode; label: string; a: string; b: string; aPlaceholder: string; bPlaceholder: string }[] = [
  { value: "de", label: "x% de um valor", a: "porcentagem (%)", b: "valor", aPlaceholder: "15", bPlaceholder: "200" },
  { value: "quantos", label: "quantos % é", a: "parte", b: "total", aPlaceholder: "30", bPlaceholder: "200" },
  { value: "variacao", label: "variação", a: "valor inicial", b: "valor final", aPlaceholder: "100", bPlaceholder: "150" },
  { value: "aumento", label: "aumento", a: "aumento (%)", b: "valor", aPlaceholder: "10", bPlaceholder: "200" },
  { value: "desconto", label: "desconto", a: "desconto (%)", b: "valor", aPlaceholder: "10", bPlaceholder: "200" },
];

const show = (value: Fraction) => formatResult(value).text;

function sentence(mode: Mode, a: Fraction, b: Fraction, result: Fraction): string {
  const r = show(result);
  switch (mode) {
    case "de": return `${show(a)}% de ${show(b)} é ${r}.`;
    case "quantos": return `${show(a)} é ${r}% de ${show(b)}.`;
    case "variacao": {
      if (result.num === 0n) return `de ${show(a)} para ${show(b)} não houve variação.`;
      const kind = result.num > 0n ? "alta" : "queda";
      return `de ${show(a)} para ${show(b)} é uma ${kind} de ${r.replace("-", "")}%.`;
    }
    case "aumento":
    case "desconto": {
      const delta = calculate("de", a, b);
      const amount = delta.ok ? ` (${mode === "aumento" ? "+" : "-"}${show(delta.value).replace("-", "")})` : "";
      return `${show(b)} com ${show(a)}% de ${mode} fica ${r}${amount}.`;
    }
  }
}

export default function CalculadoraDePorcentagem() {
  const [mode, setMode] = useState<Mode>("de");
  const [aText, setAText] = useState("");
  const [bText, setBText] = useState("");
  const current = MODES.find((m) => m.value === mode)!;

  const a = parseNumber(aText);
  const b = parseNumber(bText);
  const aError = aText.trim() !== "" && a === null ? "digite um número como 12,5." : undefined;
  const bError = bText.trim() !== "" && b === null ? "digite um número como 1.234,56." : undefined;

  const outcome = a && b ? calculate(mode, a, b) : null;
  const result = outcome?.ok ? formatResult(outcome.value) : null;
  const isPercent = mode === "quantos" || mode === "variacao";

  return (
    <>
      <Segmented label="o que você quer calcular" options={MODES} value={mode} onChange={setMode} />

      <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
        <TextField label={current.a} mono inputMode="decimal" placeholder={current.aPlaceholder} value={aText}
          error={aError} onChange={(e) => setAText(e.target.value)} />
        <TextField label={current.b} mono inputMode="decimal" placeholder={current.bPlaceholder} value={bText}
          error={bError} onChange={(e) => setBText(e.target.value)} />
      </div>

      <ResultBox label="resultado" large value={result ? result.text : ""}
        placeholder={outcome && !outcome.ok ? outcome.error : "preencha os dois campos."}>
        {result && <>{result.exact ? "" : "≈ "}{result.text}{isPercent ? "%" : ""}</>}
      </ResultBox>

      {outcome?.ok && a && b && (
        <p className="text-sm text-muted">
          {sentence(mode, a, b, outcome.value)}
          {result && !result.exact && " o resultado foi arredondado."}
        </p>
      )}
    </>
  );
}
