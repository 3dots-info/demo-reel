import { Router } from "express";
import {
  handleAuthCallback,
  initiateAuth,
} from "../controllers/auth.controller.js";

const authRoute = new Router();

authRoute.get("/auth", initiateAuth);
authRoute.post("/auth", initiateAuth);
authRoute.get("/auth/callback", handleAuthCallback);

export default authRoute;
