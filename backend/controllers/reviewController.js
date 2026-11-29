import {Router} from "express";
import {
    getReviews,
    getReviewSummary,
    createReview,
    flagReview,
    unflagReview,
} from "../routes/reviewRoutes.js";
import {verifyToken} from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";

const reviewRoutes = Router();
reviewRoutes.get("/summary", validateRequest("GET"), getReviewSummary);
reviewRoutes.get("/product/:id", validateRequest("GET"), verifyToken, getReviews);
reviewRoutes.post("/", validateRequest("POST", { jsonBody: true }), verifyToken, createReview);
reviewRoutes.patch("/:id/flag", validateRequest("PATCH"), verifyToken, flagReview);
reviewRoutes.patch("/:id/unflag", validateRequest("PATCH"), verifyToken, unflagReview);

export default reviewRoutes;