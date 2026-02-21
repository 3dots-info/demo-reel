import { Router } from "express";
import {
    savePlayList,
    deletePlayList,
    updatePlayList,
    getAllPlayLists,
    fetchWebSitePlaylist,
    updatePlaylistStatus,
    getPlaylistById,
    duplicatePlaylist,
    clickBasePlaylistData
} from "../controllers/playList.contoller.js";

const playListRoute = new Router();

playListRoute.post("/save", savePlayList); // create a new playlist
playListRoute.get("/get-playlist/:shopName", getAllPlayLists); // get all playlist record
playListRoute.delete("/delete", deletePlayList); // delete playlist record
playListRoute.put("/update/:id", updatePlayList); // update playlist
playListRoute.post("/website", fetchWebSitePlaylist); // get website playlist
playListRoute.post("/website-click-reel", clickBasePlaylistData); // get website playlist
playListRoute.put("/status-update/:id", updatePlaylistStatus); // playlist status update
playListRoute.get("/get-playlist-id/:id", getPlaylistById); // get single playlist
playListRoute.post("/duplicate-playlists", duplicatePlaylist); // duplicate playlist

export default playListRoute;
