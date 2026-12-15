import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/product.js";
import asyncHandler from "../utils/asyncHandler.js";

// HELPER: GET GUEST CART
function getGuestCart(req) {
    if (!req.session.guestCart) {
        req.session.guestCart = [];
    }

    return req.session.guestCart;
}

// HELPER: FORMAT GUEST CART
async function formatGuestCart(req) {
    const guestCart = getGuestCart(req);

    const formattedItems = [];

    for (const item of guestCart) {
        const product = await Product.findOne({
            slug: item.productId,
            isActive: true
        });

        if (!product) {
            continue;
        }

        formattedItems.push({
            _id: item.itemId,
            product: product,
            quantity: item.quantity
        });
    }

    return {
        items: formattedItems
    };
}


// GET CART
export const getCart = asyncHandler(async (req, res) => {

    // GUEST CART
    if (!req.session.userId) {
        const cart = await formatGuestCart(req);

        return res.json({
            success: true,
            cart
        });
    }

    // LOGGED-IN CART
    let cart = await Cart.findOne({
        user: req.session.userId
    }).populate("items.product");

    if (!cart) {
        cart = await Cart.create({
            user: req.session.userId,
            items: []
        });
    }

    res.json({
        success: true,
        cart
    });
});


// ADD TO CART
export const addToCart = asyncHandler(async (req, res) => {

    const { productId, quantity = 1 } = req.body;
    const amount = Number(quantity);

    if (
        !productId ||
        !Number.isInteger(amount) ||
        amount < 1 ||
        amount > 4
    ) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be between 1 and 4."
        });
    }

    const product = await Product.findOne({
        slug: productId,
        isActive: true
    });

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found."
        });
    }

    if (product.stock < 1) {
        return res.status(400).json({
            success: false,
            message: "This product is out of stock."
        });
    }

    // GUEST CART
    if (!req.session.userId) {

        const guestCart = getGuestCart(req);

        const existingItem = guestCart.find(function (item) {
            return item.productId === productId;
        });

        const currentQuantity = existingItem
            ? existingItem.quantity
            : 0;

        if (currentQuantity + amount > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} item(s) available.`
            });
        }

        if (currentQuantity + amount > 4) {
            return res.status(400).json({
                success: false,
                message: "Maximum quantity per product is 4."
            });
        }

        if (existingItem) {
            existingItem.quantity += amount;
        } else {
            guestCart.push({
                itemId: new mongoose.Types.ObjectId().toString(),
                productId: productId,
                quantity: amount
            });
        }

        return res.json({
            success: true,
            message: "Product added to cart."
        });
    }

    // LOGGED-IN CART
    let cart = await Cart.findOne({
        user: req.session.userId
    });

    if (!cart) {
        cart = await Cart.create({
            user: req.session.userId,
            items: []
        });
    }

    const existingItem = cart.items.find(function (item) {
        return item.product.toString() === product._id.toString();
    });

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (currentQuantity + amount > product.stock) {
        return res.status(400).json({
            success: false,
            message: `Only ${product.stock} item(s) available.`
        });
    }

    if (currentQuantity + amount > 4) {
        return res.status(400).json({
            success: false,
            message: "Maximum quantity per product is 4."
        });
    }

    if (existingItem) {
        existingItem.quantity += amount;
    } else {
        cart.items.push({
            product: product._id,
            quantity: amount
        });
    }

    await cart.save();

    res.json({
        success: true,
        message: "Product added to cart."
    });
});


// UPDATE CART ITEM
export const updateCartItem = asyncHandler(async (req, res) => {

    const amount = Number(req.body.quantity);

    if (
        !Number.isInteger(amount) ||
        amount < 1 ||
        amount > 4
    ) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be between 1 and 4."
        });
    }

    // GUEST CART
    if (!req.session.userId) {

        const guestCart = getGuestCart(req);

        const item = guestCart.find(function (cartItem) {
            return cartItem.itemId === req.params.itemId;
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        const product = await Product.findOne({
            slug: item.productId,
            isActive: true
        });

        if (!product) {
            return res.status(400).json({
                success: false,
                message: "This product is no longer available."
            });
        }

        if (amount > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} item(s) available.`
            });
        }

        item.quantity = amount;

        return res.json({
            success: true,
            message: "Cart updated."
        });
    }

    // LOGGED-IN CART
    const cart = await Cart.findOne({
        user: req.session.userId
    });

    if (!cart) {
        return res.status(404).json({
            success: false,
            message: "Cart not found."
        });
    }

    const item = cart.items.id(req.params.itemId);

    if (!item) {
        return res.status(404).json({
            success: false,
            message: "Cart item not found."
        });
    }

    const product = await Product.findOne({
        _id: item.product,
        isActive: true
    });

    if (!product) {
        return res.status(400).json({
            success: false,
            message: "This product is no longer available."
        });
    }

    if (amount > product.stock) {
        return res.status(400).json({
            success: false,
            message: `Only ${product.stock} item(s) available.`
        });
    }

    item.quantity = amount;

    await cart.save();

    res.json({
        success: true,
        message: "Cart updated."
    });
});


// REMOVE CART ITEM
export const removeCartItem = asyncHandler(async (req, res) => {

    // GUEST CART
    if (!req.session.userId) {

        const guestCart = getGuestCart(req);

        const index = guestCart.findIndex(function (item) {
            return item.itemId === req.params.itemId;
        });

        if (index === -1) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        guestCart.splice(index, 1);

        return res.json({
            success: true,
            message: "Product removed."
        });
    }

    // LOGGED-IN CART
    const cart = await Cart.findOne({
        user: req.session.userId
    });

    if (!cart) {
        return res.status(404).json({
            success: false,
            message: "Cart not found."
        });
    }

    const item = cart.items.id(req.params.itemId);

    if (!item) {
        return res.status(404).json({
            success: false,
            message: "Cart item not found."
        });
    }

    item.deleteOne();

    await cart.save();

    res.json({
        success: true,
        message: "Product removed."
    });
});


// CLEAR CART
export const clearCart = asyncHandler(async (req, res) => {

    // GUEST CART
    if (!req.session.userId) {
        req.session.guestCart = [];

        return res.json({
            success: true,
            message: "Cart cleared."
        });
    }

    // LOGGED-IN CART
    const cart = await Cart.findOne({
        user: req.session.userId
    });

    if (cart) {
        cart.items = [];
        await cart.save();
    }

    res.json({
        success: true,
        message: "Cart cleared."
    });
});