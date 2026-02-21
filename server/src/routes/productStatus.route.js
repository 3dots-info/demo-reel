import express from "express";
import {
    changeStatus,
    countRecords,
    getShopifyPages
} from "../controllers/productStaus.controller.js";

const productStatusRoute = express.Router();

productStatusRoute.patch("/status", changeStatus);
productStatusRoute.get("/total-records", countRecords);
productStatusRoute.get("/shopify-pages", getShopifyPages);

export default productStatusRoute;
