import express from "express";

import {
    createOrder,
    getMyOrders
} from "../controllers/orderController.js";

import { isAuthenticated } from "../middleware/auth.js";

const router = express.Router();

// Guest and logged-in checkout
router.post("/", createOrder);

// Login required only for order history
router.get("/my-orders", isAuthenticated, getMyOrders);

export default router;