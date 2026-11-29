import { RouterProvider } from "react-router/dom";
import { ThemeProvider } from "./ThemeProvider";
import { router } from "./routes";
import { AlarmWatcher } from "./AlarmWatcher";

export function App() {
  return (
    <ThemeProvider>
      <AlarmWatcher />
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}
