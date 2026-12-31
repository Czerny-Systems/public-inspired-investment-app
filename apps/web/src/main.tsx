// Purpose: web entry point. Style order: tokens -> glass material ->
// base -> components -> layout, so later layers can refine earlier ones.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/tokens.css";
import "./styles/glass.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/layout.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode><App /></StrictMode>,
);
