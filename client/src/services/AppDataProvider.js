import React, { createContext, useContext, useState } from "react"

const AppContext = createContext();

export const useAppData = () => {
    return useContext(AppContext)
}

export const AppDataProvider = ({ children }) => {

    const [contextValue, setContextValue] = useState({
        widget: {
            reel_playlist: {
                currentPage: 1,
                search: "",
                type: "All",
                display_on: "All",
                status: "All"
            },
            stories: {
                currentPage: 1,
                search: "",
                display_on: "All",
                status: "All"
            },
            reelPop: {
                currentPage: 1,
                search: "",
                display_on: "All",
                status: "All"
            },
        },
        reelLibrary: {
            currentPage: 1,
            search: "",
            status: "All",
            sort_by: "All",
            filter: "all"
        }
    });

    const value = {
        contextValue,
        setContextValue,
    };

    return <AppContext.Provider value={value}>
                {children}
            </AppContext.Provider>
}