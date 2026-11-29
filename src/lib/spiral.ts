/** espiral de Arquimedes em (0, 0): em t (de 0 a 1), raio = radius * t e ângulo = turns * 2π * t. */

/** arredonda para 2 casas e evita "-0.00" */
function fmt(value: number): string {
  return (Math.round(value * 100) / 100 + 0).toFixed(2);
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** caminho SVG do trecho entre as frações from e to. steps é o total de pontos da espiral inteira. */
export function spiralPath(turns: number, radius: number, from: number, to: number, steps = 600): string {
  const a = clamp01(from);
  const b = clamp01(to);
  if (b <= a) return "";
  const count = Math.max(2, Math.ceil(steps * (b - a)));
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = a + ((b - a) * i) / (count - 1);
    const angle = turns * 2 * Math.PI * t;
    const r = radius * t;
    parts.push(`${i === 0 ? "M" : "L"}${fmt(r * Math.cos(angle))} ${fmt(r * Math.sin(angle))}`);
  }
  return parts.join(" ");
}

/** espiral da logo: um semicírculo por passo, traço e vão do mesmo tamanho (traço 1, vão 1). */
export function coilPath(halfTurns: number): string {
  let d = "M1 0";
  for (let k = 1; k <= halfTurns; k++) d += ` A${k} ${k} 0 0 0 ${k % 2 === 0 ? k + 1 : -k} 0`;
  return d;
}
