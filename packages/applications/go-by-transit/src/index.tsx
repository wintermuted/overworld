import "@wintermuted/ui-theme/index.css";
import { defineAppSwitcher } from "@wintermuted/ui-app-switcher";
import { initTheme } from "@wintermuted/ui-react/theme";
import "font-awesome/css/font-awesome.css";
import "@overworld/ui/directional-icons.css";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./i18n/config";
import "./index.css";

defineAppSwitcher();
initTheme();
const root = document.getElementById("root");
if (!root) {
  throw new Error("The app root element is missing.");
}
createRoot(root).render(<App />);
