import { Router } from "express";
import {
    createReelsPop,
    getReelsPops,
    updateReelsPop,
    deleteReelsPop,
    getReelsPopById,
    duplicateReelsPops,
    updatePopStatus,
    fetchWebSiteReelPop,
    websitePopClickReels
} from "../controllers/reelsPops.controller.js";

const reelPopsRoute = new Router();

reelPopsRoute.post("/create", createReelsPop); // Create a new reel pops
reelPopsRoute.get("/get-reelpops/:shopName", getReelsPops); // Get all reelsPops
reelPopsRoute.get("/get-reelpops-id/:id", getReelsPopById);
reelPopsRoute.put("/update/:id", updateReelsPop);
reelPopsRoute.delete("/delete", deleteReelsPop);
reelPopsRoute.post("/duplicate-reelpops", duplicateReelsPops);
reelPopsRoute.put("/status-update/:id", updatePopStatus); // playlist status update
reelPopsRoute.post("/website-pop", fetchWebSiteReelPop);
reelPopsRoute.post("/website-Pop-click", websitePopClickReels);


export default reelPopsRoute;
