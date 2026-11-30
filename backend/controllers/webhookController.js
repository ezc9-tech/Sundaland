import {Router} from "express";
import {
    listEvents,
    listWebhooks,
    createWebhook,
    updateWebhook,
    deleteWebhook,
    rotateSecret,
    listDeliveries,
    resendDelivery,
} from "../routes/webhookRoutes.js";
import {verifyToken} from "../middleware/auth.js";
import {validateRequest} from "../middleware/validateRequest.js";

const webhookRoutes = Router();

webhookRoutes.get("/events", validateRequest("GET"), verifyToken, listEvents);
webhookRoutes.post("/deliveries/:deliveryId/resend", validateRequest("POST"), verifyToken, resendDelivery);

webhookRoutes.get("/", validateRequest("GET"), verifyToken, listWebhooks);
webhookRoutes.post("/", validateRequest("POST", {jsonBody: true}), verifyToken, createWebhook);
webhookRoutes.patch("/:id", validateRequest("PATCH", {jsonBody: true}), verifyToken, updateWebhook);
webhookRoutes.delete("/:id", validateRequest("DELETE"), verifyToken, deleteWebhook);
webhookRoutes.post("/:id/rotate-secret", validateRequest("POST"), verifyToken, rotateSecret);
webhookRoutes.get("/:id/deliveries", validateRequest("GET"), verifyToken, listDeliveries);

export default webhookRoutes;