import { Router } from "express";
import { approveProduct, approveUser, denyProduct, denyUser, getUnapprovedProducts, getUnapprovedUsers, getApprovedUsers, getApprovedProducts, getAllProducts, getProductAuditHistory, getRecentProductAuditHistory, getRecentActivity, setProductActiveStatus, setUserActiveStatus, removeReview } from "../routes/adminRoutes.js";
import { isAdmin, verifyToken } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";

const adminRoutes = Router()

const adminOnly = [verifyToken, isAdmin];

adminRoutes.patch("/approve-user/:id", validateRequest("PATCH"), ...adminOnly, approveUser);
adminRoutes.delete("/deny/:id", validateRequest("DELETE"), ...adminOnly, denyUser);
adminRoutes.delete("/deny-product/:id", validateRequest("DELETE"), ...adminOnly, denyProduct);
adminRoutes.get("/unapproved-users", validateRequest("GET"), ...adminOnly, getUnapprovedUsers);
adminRoutes.get("/unapproved-products", validateRequest("GET"), ...adminOnly, getUnapprovedProducts);
adminRoutes.get("/approved-users", validateRequest("GET"), ...adminOnly, getApprovedUsers);
adminRoutes.get("/approved-products", validateRequest("GET"), ...adminOnly, getApprovedProducts);
adminRoutes.get("/products", validateRequest("GET"), ...adminOnly, getAllProducts);
adminRoutes.get("/product-audit", validateRequest("GET"), ...adminOnly, getRecentProductAuditHistory);
adminRoutes.get("/activity", validateRequest("GET"), ...adminOnly, getRecentActivity);
adminRoutes.get("/products/:id/audit", validateRequest("GET"), ...adminOnly, getProductAuditHistory);
adminRoutes.patch("/users/:id/status", validateRequest("PATCH", { jsonBody: true }), ...adminOnly, setUserActiveStatus);
adminRoutes.patch("/products/:id/status", validateRequest("PATCH", { jsonBody: true }), ...adminOnly, setProductActiveStatus);
adminRoutes.patch("/approve-product/:id", validateRequest("PATCH"), ...adminOnly, approveProduct);
adminRoutes.delete("/reviews/:id", validateRequest("DELETE"), ...adminOnly, removeReview);

export default adminRoutes;