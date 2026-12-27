import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { SelectField, TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Segmented } from "@/components/ui/Segmented";
import { CEPS } from "./data";
import { MAX_QUANTITY, UFS, availableCount, formatCep, generateCeps, type Address } from "./logic";

type Mask = "com" | "sem";

const STATE_NAMES: Record<string, string> = Object.fromEntries(UFS.map((u) => [u.uf, u.name]));

export default function GeradorDeCep() {
  const [uf, setUf] = useState("any");
  const [quantity, setQuantity] = useState("5");
  const [mask, setMask] = useState<Mask>("com");
  const [list, setList] = useState<Address[]>(() => generateCeps(CEPS, "any", 5));
  const [error, setError] = useState<string>();
  const [limited, setLimited] = useState(false);

  function generate(state = uf) {
    try {
      setList(generateCeps(CEPS, state, Number(quantity)));
      setLimited(Number(quantity) > availableCount(CEPS, state));
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "não foi possível gerar.");
    }
  }

  const shown = (a: Address) => formatCep(a.cep, mask === "com");

  return (
    <>
      <Notice>CEPs reais das capitais, para testar formulários. o número da casa não vem junto.</Notice>

      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="sm:w-56">
          <SelectField label="estado" value={uf}
            onChange={(e) => { setUf(e.target.value); generate(e.target.value); }}>
            <option value="any">qualquer</option>
            {UFS.map((u) => <option key={u.uf} value={u.uf}>{u.name}</option>)}
          </SelectField>
        </div>
        <div className="sm:w-40">
          <TextField label={`quantidade (até ${MAX_QUANTITY})`} type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} mono
            value={quantity} onChange={(e) => setQuantity(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && generate()} />
        </div>
        <Segmented label="formato" value={mask} onChange={setMask}
          options={[{ value: "com", label: "com hífen" }, { value: "sem", label: "só números" }]} />
        <Button variant="primary" onClick={() => generate()}>gerar</Button>
        {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
        {limited && !error && <p role="status" className="w-full text-sm text-muted">a lista tem {list.length} CEPs desse estado.</p>}
      </div>

      <section className="flex flex-col gap-2" aria-label="CEPs gerados">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-sans text-sm font-medium tracking-normal">
            CEPs gerados <span className="text-muted">({list.length})</span>
          </h2>
          {list.length > 1 && <CopyButton value={() => list.map(shown).join("\n")} label="copiar todos" size="sm" />}
        </div>
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface-2">
          {list.map((a) => (
            <li key={a.cep} className="flex flex-col gap-3 px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-lg tabular-nums">{shown(a)}</span>
                <CopyButton value={shown(a)} size="sm" />
              </div>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {([["endereço", a.street], ["bairro", a.neighborhood], ["cidade", a.city], ["estado", STATE_NAMES[a.uf] ?? a.uf]] as const).map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="break-words">{value}</dd>
                    </div>
                    <CopyButton value={value} size="sm" />
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
