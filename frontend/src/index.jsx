import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

// Polaris CSS (required)
import "@shopify/polaris/build/esm/styles.css"
import { AppProvider } from "@shopify/polaris"
import en from "@shopify/polaris/locales/en.json"

// App Bridge
import { Provider as AppBridgeProvider } from "@shopify/app-bridge-react"

// App root + context providers
import App from "./App"
import { ShopProvider } from "./services/ShopContext"
import { PlanProvider } from "./services/PlanContext"
import { AppDataProvider } from "./services/AppDataProvider"

// Get Shopify API key from Vite env (defined in vite.config.js)
// Falls back to process.env for CRA compatibility shim
const apiKey =
    import.meta.env.VITE_SHOPIFY_API_KEY ||
    process.env.REACT_APP_SHOPIFY_API_KEY ||
    ""

// Get the shop host param from the URL (Shopify embeds pass this)
const urlParams = new URLSearchParams(window.location.search)
const host = urlParams.get("host") || ""

const appBridgeConfig = {
    apiKey,
    host,
    forceRedirect: true,
}

const root = ReactDOM.createRoot(document.getElementById("root"))

root.render(
    <BrowserRouter>
        {/*
      AppProvider: wraps the whole app with Shopify Polaris theming and i18n
      AppBridgeProvider: connects the embedded app to the Shopify admin
    */}
        <AppProvider i18n={en}>
            <AppBridgeProvider config={appBridgeConfig}>
                <AppDataProvider>
                    <ShopProvider>
                        <PlanProvider>
                            <App />
                        </PlanProvider>
                    </ShopProvider>
                </AppDataProvider>
            </AppBridgeProvider>
        </AppProvider>
    </BrowserRouter>
)
