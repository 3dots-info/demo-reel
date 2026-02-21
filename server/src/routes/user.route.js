import Router from "express";
import { createUser, getUser } from "../controllers/user.controller.js";

const userRoutes = new Router();

// POST route for creating a user
userRoutes.post("/create", createUser);
userRoutes.get("/get/:id", getUser);

export default userRoutes;
