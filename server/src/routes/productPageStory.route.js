import { Router } from "express";
import {
    getAllProductStories,
    updateOrAddProductPage,
    deleteProductPage,
    getProductById,
    websiteProductStory
} from "../controllers/productPageStory.controller.js";
import { clickBaseFetchStoryRecord } from "../controllers/storyplaylist.controller.js";

const productPageStoryRoute = new Router();

productPageStoryRoute.get("/get-story", getAllProductStories);
productPageStoryRoute.put("/update-story/:id", updateOrAddProductPage);
productPageStoryRoute.delete("/delete-story/:id", deleteProductPage);
productPageStoryRoute.get("/get-story-id/:id", getProductById);
productPageStoryRoute.post("/website-product-story", websiteProductStory);
productPageStoryRoute.post("/website-click-record", clickBaseFetchStoryRecord);

export default productPageStoryRoute;
