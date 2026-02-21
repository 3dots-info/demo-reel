import { Router } from "express";
import {
    getProducts,
    getSingleProduct,
    getCollections,
    productsList,
} from "../controllers/product.controller.js";

const productRoute = new Router();

productRoute.get("/get-products", getProducts);
productRoute.post("/get-single-products", getSingleProduct);
productRoute.get("/collections", getCollections);
productRoute.get("/all-products", productsList);

export default productRoute;
