import { Router } from "express";
import {
    updateOrAddProductPage,
    deleteProductPage,
    getProductById,
    getAllProductReels,
    websiteProductShow,
    websiteProductClickReels
} from "../controllers/productPage.controller.js";

const productPageRoute = new Router();

productPageRoute.get("/get-reels", getAllProductReels);
productPageRoute.patch("/update-reels/:id", updateOrAddProductPage);
productPageRoute.delete("/delete-reels/:id", deleteProductPage);
productPageRoute.get("/get-reel-id/:id", getProductById);
productPageRoute.post("/website-reels", websiteProductShow);
productPageRoute.post("/website-reels-click", websiteProductClickReels);

export default productPageRoute;
