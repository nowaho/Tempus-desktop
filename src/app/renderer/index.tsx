import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "@/app/router";
import { SyncProviders } from "@/app/providers/sync";
import { TimerWindow } from "@/pages/TimerWindow/TimerWindow";

import "@/app/styles/index.css";

import { Provider } from "react-redux";
import { store } from "@/app/store";
import { QueryProvider } from "@/app/queryClient-provider";

const isTimerWindow =
  new URLSearchParams(window.location.search).get("window") === "timer";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryProvider>
      <Provider store={store}>
        <SyncProviders />
        <ThemeProvider>
          {isTimerWindow ? <TimerWindow /> : <RouterProvider router={router} />}
        </ThemeProvider>
      </Provider>
    </QueryProvider>
  </StrictMode>,
);
