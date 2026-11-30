import express from "express";
import authRoutes from "./controllers/authenticationController.js";
import cors from 'cors';
import adminRoutes from "./controllers/adminController.js";
import productRoutes from "./controllers/productController.js";
import orderRoutes from "./controllers/orderController.js";
import reviewRoutes from "./controllers/reviewController.js";
import webhookRoutes from "./controllers/webhookController.js";
import { validateRequest } from "./middleware/validateRequest.js";

const app = express();

//Middleware
app.use(cors())

//Routes
app.get("/health", validateRequest("GET"), (_req, res) => res.sendStatus(200));
app.use('/api', authRoutes)
app.use('/api/admin', adminRoutes)
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/webhooks", webhookRoutes);

export default app;