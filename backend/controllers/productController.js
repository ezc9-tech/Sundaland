import { Router } from "express";
import { verifyToken } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
    getProducts,
    getProductById,
    getProductTags,
    createProduct,
    getMyProducts,
    getMyProduct,
    updateProduct,
    deleteProduct
} from "../routes/productRoutes.js";

const productRoutes = Router()

productRoutes.get("/", validateRequest("GET"), getProducts);
productRoutes.get("/tags", validateRequest("GET"), getProductTags);

productRoutes.post("/", validateRequest("POST", { jsonBody: true }), verifyToken, createProduct);

productRoutes.get("/mine", validateRequest("GET"), verifyToken, getMyProducts);
productRoutes.get("/mine/:id", validateRequest("GET"), verifyToken, getMyProduct);

productRoutes.get("/:id", validateRequest("GET"), getProductById);

productRoutes.patch("/:id", validateRequest("PATCH", { jsonBody: true }), verifyToken, updateProduct);
productRoutes.delete("/:id", validateRequest("DELETE"), verifyToken, deleteProduct);

export default productRoutes;