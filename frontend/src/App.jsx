// React
import React from "react"

// Shopify Polaris navigation (embedded app nav)
import { NavMenu } from "@shopify/app-bridge-react"

// Polaris components used across pages
import { Frame, Toast } from "@shopify/polaris"

// App CSS
import "./App.css"

// React Router
import { Routes, Route, Navigate } from "react-router-dom"
import { ToastContainer } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"

// Context
import { usePlan } from "./services/PlanContext"

// Pages
import Dashboard from "./pages/Dashboard"
import Analytics from "./pages/Analytics/Analytics"
import Welcome from "./pages/Welcome"
import Pricing from "./pages/Pricing"
import Customize from "./pages/CustomizeDesign/Customize"

// Widgets
import Widgets from "./components/Widgets/Widgets"

// Reels Library
import ReelsLibrary from "./components/ReelsLibrary/ReelsLibrary"
import EditReels from "./components/ReelsLibrary/EditReels"

// Set an Action
import SetAnAction from "./components/SetAnAction/SetAnAction"
import TagProduct from "./components/SetAnAction/TagProduct"
import ButtonLink from "./components/SetAnAction/ButtonLink"
import Quiz from "./components/SetAnAction/Quiz"

// Reel Playlist
import ReelsPlayList from "./components/Widgets/PlayList/ReelPlaylist"
import AddNewPlaylist from "./components/Widgets/PlayList/AddNewPlaylist"

// Stories
import StoriesList from "./components/Widgets/Stories/StoriesList"
import AddStories from "./components/Widgets/Stories/AddStories"

// Product Page
import ProductList from "./components/Widgets/ProductPage/ProductList"
import AddProductReels from "./components/Widgets/ProductPage/AddProductReels"

// Reel Pops
import ReelPopsList from "./components/Widgets/ReelPops/ReelPopsList"
import AddEditReelPops from "./components/Widgets/ReelPops/AddEditReelPops"

// Product Page Stories
import ProductPageStories from "./components/Widgets/ProductPageStories/ProductPageStories"
import AddEditProductPageStories from "./components/Widgets/ProductPageStories/AddEditProductPageStories"

// Demo
import Demo from "./components/Demo"

function App() {
    const { selectedPlans, isWelcome, isLoading, isPlanSelected } = usePlan()

    // Show blank while subscription/plan status loads
    if (isLoading) return <div />

    return (
        <>
            {/*
        NavMenu renders the Shopify admin embedded nav items.
        Links mirror the original sidebar navigation.
      */}
            <NavMenu>
                <a href="/dashboard" rel="home" />
                <a href="/reels_library">Reels Library</a>
                <a href="/widgets">Widgets</a>
                <a href="/customize">Customize Design</a>
                <a href="/pricing">Pricing</a>
                <a href="/analytics">Analytics</a>
            </NavMenu>

            {/* react-toastify for notifications */}
            <ToastContainer
                position="top-center"
                hideProgressBar={true}
                autoClose={3000}
            />

            <Routes>
                {/* Default redirect */}
                <Route path="*" element={<Navigate to="/dashboard" />} />

                {/* Dashboard */}
                <Route
                    path="/dashboard"
                    element={
                        isWelcome
                            ? isPlanSelected
                                ? <Dashboard />
                                : <Navigate to="/pricing" />
                            : <Navigate to="/welcome" />
                    }
                />

                {/* Analytics */}
                <Route
                    path="/analytics"
                    element={
                        isWelcome ? <Analytics /> : <Navigate to="/welcome" />
                    }
                />

                {/* Welcome & Pricing */}
                <Route path="/welcome" element={<Welcome />} />
                <Route
                    path="/pricing"
                    element={isWelcome ? <Pricing /> : <Navigate to="/welcome" />}
                />

                {/* Set an Action */}
                <Route path="/reels_library/tag_product/:id" element={<TagProduct />} />
                <Route path="/reels_library/quiz/:id" element={<Quiz />} />
                <Route path="/reels_library/button_link/:id" element={<ButtonLink />} />

                {/* Widgets */}
                <Route
                    path="/widgets"
                    element={
                        isWelcome
                            ? isPlanSelected
                                ? <Widgets />
                                : <Navigate to="/pricing" />
                            : <Navigate to="/welcome" />
                    }
                />

                {/* Reels Library */}
                <Route
                    path="/reels_library"
                    element={
                        isWelcome
                            ? isPlanSelected
                                ? <ReelsLibrary />
                                : <Navigate to="/pricing" />
                            : <Navigate to="/welcome" />
                    }
                />
                <Route
                    path="/reels_library/editReels/:pagename/:id"
                    element={<EditReels />}
                />
                <Route
                    path="/reels_library/setAnAction/:id"
                    element={<SetAnAction />}
                />

                {/* Reel Playlist */}
                <Route path="/widgets/reel_playlist" element={<ReelsPlayList />} />
                <Route
                    path="/widgets/add_new_playlist"
                    element={
                        selectedPlans?.p_reached
                            ? <Navigate to="/widgets" />
                            : <AddNewPlaylist />
                    }
                />
                <Route
                    path="/widgets/add_new_playlist/:id"
                    element={<AddNewPlaylist />}
                />

                {/* Stories */}
                <Route
                    path="/widgets/stories"
                    element={
                        isPlanSelected ? <StoriesList /> : <Navigate to="/pricing" />
                    }
                />
                <Route
                    path="/widgets/stories/add_newstory"
                    element={
                        selectedPlans?.s_reached
                            ? <Navigate to="/widgets" />
                            : <AddStories />
                    }
                />
                <Route
                    path="/widgets/stories/edit_story/:id"
                    element={<AddStories />}
                />

                {/* Product Page */}
                <Route
                    path="/widgets/productpage"
                    element={
                        isPlanSelected ? <ProductList /> : <Navigate to="/pricing" />
                    }
                />
                <Route
                    path="/widgets/productpage/edit_product/:id"
                    element={
                        isPlanSelected ? <AddProductReels /> : <Navigate to="/pricing" />
                    }
                />

                {/* Reel Pops */}
                <Route
                    path="/widgets/reelpops"
                    element={
                        isPlanSelected ? <ReelPopsList /> : <Navigate to="/pricing" />
                    }
                />
                <Route
                    path="/widgets/reelpops/add_reelpops"
                    element={
                        selectedPlans?.rp_reached
                            ? <Navigate to="/widgets" />
                            : <AddEditReelPops />
                    }
                />
                <Route
                    path="/widgets/reelpops/edit_reelpops/:id"
                    element={
                        isPlanSelected ? <AddEditReelPops /> : <Navigate to="/pricing" />
                    }
                />

                {/* Product Page Stories */}
                <Route
                    path="/widgets/product_stories"
                    element={
                        isPlanSelected
                            ? <ProductPageStories />
                            : <Navigate to="/pricing" />
                    }
                />
                <Route
                    path="/widgets/product_stories/add_stories/:id"
                    element={
                        isPlanSelected
                            ? <AddEditProductPageStories />
                            : <Navigate to="/pricing" />
                    }
                />

                {/* Customize Design */}
                <Route
                    path="/customize"
                    element={
                        isWelcome
                            ? isPlanSelected
                                ? <Customize />
                                : <Navigate to="/pricing" />
                            : <Navigate to="/welcome" />
                    }
                />
                <Route
                    path="/customize/:pageName"
                    element={
                        isPlanSelected ? <Customize /> : <Navigate to="/pricing" />
                    }
                />

                {/* Demo / dev */}
                <Route path="/demo" element={<Demo />} />
            </Routes>
        </>
    )
}

export default App
