import express from "express";

import {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
} from "../controllers/cartController.js";

const router = express.Router();

// GET CART
router.get("/", getCart);

// ADD TO CART
router.post("/", addToCart);

// UPDATE QUANTITY
router.patch("/:itemId", updateCartItem);

// REMOVE ITEM
router.delete("/:itemId", removeCartItem);

// CLEAR CART
router.delete("/", clearCart);

export default router;