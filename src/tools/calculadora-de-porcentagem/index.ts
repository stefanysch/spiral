import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "calculadora-de-porcentagem",
  name: "calculadora de porcentagem",
  description: "quanto é x% de um valor, quantos % uma parte representa, variação entre dois valores, aumento e desconto.",
  category: "calculo",
  icon: "percent",
  keywords: ["porcentagem", "percentual", "por cento", "%", "desconto", "aumento", "acrescimo", "variacao", "juros", "regra de tres", "proporcao"],
  component: lazy(() => import("./CalculadoraDePorcentagem")),
  isNew: true,
});
