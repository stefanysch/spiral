import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { HomePage } from "@/pages/HomePage";
import { ToolPage } from "@/pages/ToolPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { CommandPalette } from "./CommandPalette";

export const router = createBrowserRouter([
  {
    element: (
      <>
        <AppLayout />
        <CommandPalette />
      </>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: ":slug", element: <ToolPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
