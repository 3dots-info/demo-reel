import { Router } from "express";
import { configureData, configureList } from "../controllers/customize.controller.js";

const customizeRoute = new Router();

customizeRoute.put("/configure", configureData);
customizeRoute.get("/configure-list", configureList);

export default customizeRoute;
