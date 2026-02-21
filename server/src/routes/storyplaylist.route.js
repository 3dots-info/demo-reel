import express from "express";
import {
    createStoryPlaylist,
    getAllStoryPlaylists,
    getStoryPlaylistById,
    updateStoryPlaylist,
    deleteStoryPlaylist,
    duplicateStoryPlaylists,
    updateStoryStatus,
    attachStoryList,
    websiteStory,
    clickBaseFetchStoryRecord
} from "../controllers/storyplaylist.controller.js";
import { uploadStoryPlaylistFiles } from "../middlewares/multer.middleware.js";

const storyPlaylistRoute = express.Router();

storyPlaylistRoute.post("/create", uploadStoryPlaylistFiles, createStoryPlaylist);
storyPlaylistRoute.get("/get-playlist/:shopName", getAllStoryPlaylists);
storyPlaylistRoute.get("/get-playlist-id/:id", getStoryPlaylistById);
storyPlaylistRoute.put("/update/:id", uploadStoryPlaylistFiles, updateStoryPlaylist);
storyPlaylistRoute.delete("/delete", deleteStoryPlaylist);
storyPlaylistRoute.post("/dublicate-story", duplicateStoryPlaylists);
storyPlaylistRoute.put("/status-update/:id", updateStoryStatus); // playlist status update
storyPlaylistRoute.get("/attach-story/:shopName", attachStoryList);
storyPlaylistRoute.post("/website-story", websiteStory);
storyPlaylistRoute.post("/website-story/click-record", clickBaseFetchStoryRecord);

export default storyPlaylistRoute;
