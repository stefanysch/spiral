import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { HomePage } from "@/pages/HomePage";
import { ToolPage } from "@/pages/ToolPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { CommandPalette } from "./CommandPalette";
import { RouteError } from "./RouteError";

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    element: (
      <>
        <AppLayout />
        <CommandPalette />
      </>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: ":slug", element: <ToolPage />, errorElement: <RouteError /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
