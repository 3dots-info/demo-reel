import { Router } from "express";

import {
    countReelView,
    addToCartCount,
    analytics,
    videoTime,
    videoTimeList,
    countImpression,
    mainAnalytics,
    analyticSales
} from "../controllers/analytics.controller.js";

const analyticsRoute = new Router();

analyticsRoute.post("/reel-views", countReelView);
analyticsRoute.post("/cartcount", addToCartCount);
analyticsRoute.get("/analytics", analytics);
analyticsRoute.post("/video-time", videoTime);
analyticsRoute.get("/video-timeList", videoTimeList);
analyticsRoute.post("/impression", countImpression);
analyticsRoute.get("/main-analytics", mainAnalytics);
analyticsRoute.get("/analytics-sales", analyticSales);

export default analyticsRoute;
