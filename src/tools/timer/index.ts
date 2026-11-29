import { lazy } from "react";
import { defineTool } from "../types";

export default defineTool({
  slug: "timer",
  name: "timer",
  description: "contagem regressiva com a espiral se desenrolando.",
  category: "tempo",
  icon: "hourglass",
  keywords: ["temporizador", "contagem regressiva", "countdown", "alarme"],
  component: lazy(() => import("./Timer")),
  isNew: true,
});
