import React, { createContext, useContext, useState } from "react"
import { useLocation } from "react-router-dom"

const ShopContext = createContext()

export const useShop = () => {
    return useContext(ShopContext)
}

export const ShopProvider = ({ children }) => {
    const location = useLocation()
    const params = new URLSearchParams(location?.search)
    const initialShopName = params?.get("shop")

    const [shop] = useState(initialShopName || "quickstart-396d6346.myshopify.com")

    return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>
}
