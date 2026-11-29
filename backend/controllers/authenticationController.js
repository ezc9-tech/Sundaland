import { Router } from "express";
import { login, register } from "../routes/authenticationRoutes.js";
import { validateRequest } from "../middleware/validateRequest.js";

const authRoutes = Router()

authRoutes.post("/register", validateRequest("POST", { jsonBody: true }), register);
authRoutes.post("/login", validateRequest("POST", { jsonBody: true }), login)

export default authRoutes;
