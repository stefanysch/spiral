import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "gerador-de-lorem-ipsum",
  name: "gerador de lorem ipsum",
  description: "gera texto de preenchimento em latim: parágrafos, frases ou palavras.",
  category: "texto",
  icon: "paragraph",
  keywords: ["lorem", "ipsum", "texto falso", "placeholder", "dummy text", "preenchimento"],
  component: lazy(() => import("./GeradorDeLoremIpsum")),
  isNew: true,
});
