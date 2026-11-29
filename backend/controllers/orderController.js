import {Router} from "express";
import {
    createOrder,
    getOrders,
    requestRefund,
    getRefundRequests,
    approveRefund,
    denyRefund,
    getSales,
} from "../routes/orderRoutes.js";
import {verifyToken} from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";

const orderRoutes = Router();

orderRoutes.post("/", validateRequest("POST", { jsonBody: true }), verifyToken, createOrder);
orderRoutes.get("/", validateRequest("GET"), verifyToken, getOrders);
orderRoutes.get("/refunds", validateRequest("GET"), verifyToken, getRefundRequests);
orderRoutes.get("/sales", validateRequest("GET"), verifyToken, getSales);
orderRoutes.patch("/:id/refund", validateRequest("PATCH", { jsonBody: true }), verifyToken, requestRefund);
orderRoutes.patch("/:id/refund/approve", validateRequest("PATCH"), verifyToken, approveRefund);
orderRoutes.patch("/:id/refund/deny", validateRequest("PATCH"), verifyToken, denyRefund);
export default orderRoutes;