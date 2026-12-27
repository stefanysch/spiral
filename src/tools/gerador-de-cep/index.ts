import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "gerador-de-cep",
  name: "gerador de CEP",
  description: "sorteia CEPs que existem de verdade, com endereço, bairro, cidade e estado.",
  category: "documentos",
  icon: "pin",
  keywords: ["cep", "endereco", "correios", "rua", "bairro", "cidade", "estado", "teste"],
  component: lazy(() => import("./GeradorDeCep")),
  isNew: true,
});
