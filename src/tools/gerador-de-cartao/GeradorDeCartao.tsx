import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Segmented } from "@/components/ui/Segmented";
import { BRANDS, MAX_QUANTITY, formatCardNumber, generateCards, type BrandId } from "./logic";

type Choice = BrandId | "any";

const OPTIONS = [{ value: "any", label: "qualquer" }, ...BRANDS.map((b) => ({ value: b.id, label: b.label }))] as const;
const LABELS = Object.fromEntries(BRANDS.map((b) => [b.id, b.label])) as Record<BrandId, string>;

export default function GeradorDeCartao() {
  const [brand, setBrand] = useState<Choice>("any");
  const [quantity, setQuantity] = useState("5");
  const [cards, setCards] = useState(() => generateCards("any", 5));
  const [error, setError] = useState<string>();

  function generate() {
    try {
      setCards(generateCards(brand, Number(quantity)));
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "não foi possível gerar.");
    }
  }

  const all = () => cards.map((c) => `${c.number} ${c.expiry} ${c.cvv}`).join("\n");

  return (
    <>
      <Notice>
        números só para preencher formulários: passam na validação do campo, mas não são contas reais e não funcionam em pagamento, nem em modo de teste de gateway.
      </Notice>

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <Segmented label="bandeira" options={OPTIONS} value={brand} onChange={setBrand} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="sm:w-40">
            <TextField label={`quantidade (até ${MAX_QUANTITY})`} type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} mono
              value={quantity} onChange={(e) => setQuantity(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && generate()} />
          </div>
          <Button variant="primary" onClick={generate}>gerar</Button>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>

      <section className="flex flex-col gap-2" aria-label="cartões gerados">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-sans text-sm font-medium tracking-normal">
            cartões gerados <span className="text-muted">({cards.length})</span>
          </h2>
          {cards.length > 1 && <CopyButton value={all} label="copiar todos" size="sm" />}
        </div>
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface-2">
          {cards.map((c, i) => (
            <li key={`${i}-${c.number}`} className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-mono text-xs uppercase tracking-widest text-muted">{LABELS[c.brand]}</span>
                <span className="font-mono tabular-nums">{formatCardNumber(c.number)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-sm tabular-nums">
                <span className="flex items-center gap-2"><span className="text-muted">número</span><CopyButton value={c.number} size="sm" /></span>
                <span className="flex items-center gap-2"><span className="text-muted">validade {c.expiry}</span><CopyButton value={c.expiry} size="sm" /></span>
                <span className="flex items-center gap-2"><span className="text-muted">cvv {c.cvv}</span><CopyButton value={c.cvv} size="sm" /></span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
