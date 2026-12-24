import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyDevicePerfTier, startAdaptivePreload } from "./lib/adaptivePreloader";
import "./index.css";

applyDevicePerfTier();

const boot = document.getElementById("boot");
if (boot) {
  boot.style.opacity = "0";
  window.setTimeout(() => boot.remove(), 400);
}

const container = document.getElementById("root");
if (container) {
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  window.requestAnimationFrame(() => {
    startAdaptivePreload();
  });
}
