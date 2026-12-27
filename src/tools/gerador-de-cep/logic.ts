import { cryptoSource, randomInt, type RandomSource } from "@/lib/random";

export const MAX_QUANTITY = 20;

export type Address = { cep: string; street: string; neighborhood: string; city: string; uf: string };

export const UFS = [
  { uf: "AC", name: "Acre" }, { uf: "AL", name: "Alagoas" }, { uf: "AP", name: "Amapá" }, { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" }, { uf: "CE", name: "Ceará" }, { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" }, { uf: "GO", name: "Goiás" }, { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" }, { uf: "MS", name: "Mato Grosso do Sul" }, { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" }, { uf: "PB", name: "Paraíba" }, { uf: "PR", name: "Paraná" }, { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" }, { uf: "RJ", name: "Rio de Janeiro" }, { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" }, { uf: "RO", name: "Rondônia" }, { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" }, { uf: "SP", name: "São Paulo" }, { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
] as const;

function poolFor(db: Readonly<Record<string, readonly Address[]>>, uf: string): readonly Address[] {
  return uf === "any" ? Object.values(db).flat() : db[uf] ?? [];
}

/** quantos CEPs a lista tem para o estado escolhido ("any" soma todos). */
export function availableCount(db: Readonly<Record<string, readonly Address[]>>, uf: string): number {
  return poolFor(db, uf).length;
}

/** sorteia endereços reais da lista, sem repetir. se pedir mais do que existe, devolve só o que existe. */
export function generateCeps(
  db: Readonly<Record<string, readonly Address[]>>, uf: string, quantity: number, source: RandomSource = cryptoSource,
): Address[] {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new RangeError(`Escolha uma quantidade entre 1 e ${MAX_QUANTITY}.`);
  }
  const pool = [...poolFor(db, uf)];
  const count = Math.min(quantity, pool.length);
  for (let i = 0; i < count; i++) {
    const j = i + randomInt(pool.length - i, source);
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, count);
}

/** "01001000" vira "01001-000". */
export function formatCep(cep: string, mask: boolean): string {
  return mask ? cep.replace(/^(\d{5})(\d{3})$/, "$1-$2") : cep;
}
