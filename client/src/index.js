// React Imports
import React from "react";

// Custom Component
import App from "./App";
import { ShopProvider } from "./services/ShopContext";
import { PlanProvider } from "./services/PlanContext";

// Third Party Imports
import ReactDOM from "react-dom/client";
import reportWebVitals from "./reportWebVitals";
import "@shopify/polaris/build/esm/styles.css";
import { AppProvider } from "@shopify/polaris";
import { BrowserRouter } from "react-router-dom";
import en from "@shopify/polaris/locales/en.json";
import { AppDataProvider } from "./services/AppDataProvider";


const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter>
    <AppProvider i18n={en}>
      <AppDataProvider>
        <ShopProvider>
          <PlanProvider>
            <App />
          </PlanProvider>
        </ShopProvider>
      </AppDataProvider>
    </AppProvider>
  </BrowserRouter>
);

reportWebVitals();
