import { Router } from "express";
import { contactUs } from "../controllers/contactUs.controller.js";

const contactUsRoute = new Router();

contactUsRoute.post("/get-query", contactUs);

export default contactUsRoute;
