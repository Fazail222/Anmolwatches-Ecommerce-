import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { HorologyCursor } from "./components/ui/HorologyCursor.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <HorologyCursor />
    <App />
  </StrictMode>
);
