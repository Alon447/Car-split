import "@fontsource-variable/inter";
import "@fontsource-variable/heebo";
import "./styles/app.css";
import "./i18n";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { THEME_CHANGE_EVENT } from "./components/application/theme/theme-toggle";
import { Providers } from "./app/Providers";
import { router } from "./app/router";
import { reloadOnStaleChunk } from "./lib/staleChunks";

reloadOnStaleChunk();

// Match the phone's status bar to the page color when the theme changes.
window.addEventListener(THEME_CHANGE_EVENT, (e) => {
  const dark = (e as CustomEvent<string>).detail === "dark";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121212" : "#f7f7f7");
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
