import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "gerador-de-cartao",
  name: "gerador de cartão de crédito",
  description: "gera números de cartão válidos, com validade e CVV, para preencher formulários.",
  category: "documentos",
  icon: "card",
  keywords: ["cartao", "credito", "visa", "mastercard", "amex", "elo", "hipercard", "luhn", "cvv", "fake", "teste"],
  component: lazy(() => import("./GeradorDeCartao")),
  isNew: true,
});
