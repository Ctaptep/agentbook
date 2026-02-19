import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import Web3Providers from "@/providers/Web3Providers";

createRoot(document.getElementById("root")!).render(
  <Web3Providers>
    <App />
  </Web3Providers>,
);
