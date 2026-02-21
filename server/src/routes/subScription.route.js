import { Router } from "express";
import {
    plansCreate,
    getPlans,
    chooseSubScriptionPlan,
    planConfirmation,
    planList,
    cancelPlan
} from "../controllers/subScription.controller.js";

const subScriptionRoute = new Router();

subScriptionRoute.get("/plan-list", getPlans); //  get all plans
subScriptionRoute.post("/choose-plan", chooseSubScriptionPlan); // choose plan
subScriptionRoute.get("/plan-confirmation", planConfirmation); // plan confirmation
subScriptionRoute.post("/plans-create", plansCreate);
subScriptionRoute.get("/plan-all", planList);
subScriptionRoute.put("/plan-cancel", cancelPlan); // cancel the plan

export default subScriptionRoute;
