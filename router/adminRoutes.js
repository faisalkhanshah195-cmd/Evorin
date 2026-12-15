import express from "express";

import {
    getDashboard,
    getAdminProducts,
    createProduct,
    updateProduct,
    deactivateProduct,
    getAllOrders,
    updateOrderStatus,
    getCustomers
} from "../controllers/adminController.js";

import {
    isAuthenticated,
    isAdmin
} from "../middleware/auth.js";

const router = express.Router();

router.use(isAuthenticated, isAdmin);

router.get("/dashboard", getDashboard);

router.get("/products", getAdminProducts);
router.post("/products", createProduct);
router.patch("/products/:productId", updateProduct);
router.delete("/products/:productId", deactivateProduct);

router.get("/orders", getAllOrders);
router.patch("/orders/:orderId/status", updateOrderStatus);

router.get("/customers", getCustomers);

export default router;