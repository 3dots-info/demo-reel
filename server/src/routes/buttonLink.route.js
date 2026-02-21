import { Router } from "express";

import { createButtonLink, getButtonLinkByReelId } from "../controllers/buttonLink.controller.js";

const buttonLinkRoute = new Router();

buttonLinkRoute.post("/create-Link/:id",  createButtonLink);
buttonLinkRoute.get("/get-Link/:id", getButtonLinkByReelId);


export default buttonLinkRoute;
