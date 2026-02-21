import { Router } from "express";
import { createAppReview, getReviewList, setReminder } from "../controllers/reminderPlan.controller.js";

const reminderRoute = new Router();

reminderRoute.post("/set/:shop", setReminder);
reminderRoute.post("/create", createAppReview);
reminderRoute.get("/fetch", getReviewList);

export default reminderRoute;
