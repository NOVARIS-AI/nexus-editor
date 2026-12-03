import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";
import "./editor/workbench-ui.css";

type NexusPublicConfig = {
  configured?: boolean;
  supabaseUrl?: string;
  supabasePublishableKey?: string;
};

async function startNexus() {
  const rootElement = document.getElementById("root");
  if (!rootElement) throw new Error("NEXUS app root is missing.");
  rootElement.textContent = "Preparing your creative space…";

  let publicConfig: NexusPublicConfig | undefined;
  try {
    const response = await fetch("/api/public-config", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      credentials: "same-origin"
    });
    if (response.ok) {
      const payload = await response.json() as NexusPublicConfig;
      if (payload.configured && payload.supabaseUrl && payload.supabasePublishableKey) {
        publicConfig = payload;
      }
    } else {
      console.warn("NEXUS public configuration endpoint returned", response.status);
    }
  } catch (error) {
    console.warn("NEXUS could not load runtime account configuration.", error);
  }

  // AuthGate and its Supabase client are loaded only after runtime config is set.
  (window as Window & { __NEXUS_PUBLIC_CONFIG__?: NexusPublicConfig }).__NEXUS_PUBLIC_CONFIG__ = publicConfig;
  const [{ default: App }, { AuthGate }] = await Promise.all([
    import("./App"),
    import("./lib/AuthGate")
  ]);

  ReactDOM.createRoot(rootElement).render(
    React.createElement(React.StrictMode, null,
      React.createElement(AuthGate, null, React.createElement(App))
    )
  );
}

void startNexus().catch(error => {
  console.error("NEXUS failed to start.", error);
  const root = document.getElementById("root");
  if (root) root.textContent = "NEXUS could not start. Please refresh and try again.";
});

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(error => {
      console.warn("NEXUS offline shell registration was unavailable.", error);
    });
  }, { once: true });
}
