import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "pomodoro",
  name: "pomodoro",
  description: "ciclos de foco e pausa, contados em faixas.",
  category: "tempo",
  icon: "tomato",
  keywords: ["foco", "estudo", "produtividade", "pausa", "tomate"],
  component: lazy(() => import("./Pomodoro")),
  isNew: true,
});
