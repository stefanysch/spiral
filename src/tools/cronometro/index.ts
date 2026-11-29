import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "cronometro",
  name: "cronômetro",
  description: "conta o tempo para cima, com voltas.",
  category: "tempo",
  icon: "stopwatch",
  keywords: ["cronometro", "stopwatch", "voltas", "lap", "contar tempo"],
  component: lazy(() => import("./Cronometro")),
  isNew: true,
});
