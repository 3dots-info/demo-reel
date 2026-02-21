import { Router } from "express";
import {
    addReel,
    editReel,
    getAllReels,
    getReelById,
    deleteReels,
    setAnAction,
    duplicateReels,
    attachReelList,
    shopifyContentFiles,
    instaUserData,
    instaUrlData
} from "../controllers/reel.controller.js";
import { multiUpload, thumbnailUpload } from "../middlewares/multer.middleware.js";

const reelRoute = new Router();

reelRoute.post("/reel", multiUpload, addReel); // add reel
reelRoute.get("/reels/:path", getAllReels); // get all reel
reelRoute.get("/reel/:id", getReelById); // get reel by id
reelRoute.put("/edit-reel/:id", thumbnailUpload, editReel); // edit reel
reelRoute.delete("/delete", deleteReels); // delete shopify file and database record
reelRoute.post("/duplicate-reels", duplicateReels); //duplicate multiple reels
reelRoute.post("/set-action", setAnAction);
reelRoute.get("/attach-reels-list", attachReelList);
reelRoute.get("/content-files", shopifyContentFiles);
reelRoute.get("/ig/:username/reels", instaUserData);
reelRoute.get("/byurl/ig/reels", instaUrlData);

export default reelRoute;
