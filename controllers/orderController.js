
import Order from "../models/Order.js";
import Product from "../models/product.js";
import Cart from "../models/Cart.js";
import User from "../models/user.js";
import asyncHandler from "../utils/asyncHandler.js";


// ========================================
// RESTORE RESERVED STOCK
// ========================================

const restoreStock = async function (reservedItems) {

    const results = await Promise.allSettled(

        reservedItems.map(function (item) {

            return Product.updateOne(
                { _id: item.productId },
                {
                    $inc: {
                        stock: item.quantity
                    }
                }
            );

        })

    );

    results.forEach(function (result) {

        if (result.status === "rejected") {

            console.error(
                "STOCK RESTORE ERROR:",
                result.reason
            );

        }

    });

};


// ========================================
// CREATE ORDER
// ========================================

export const createOrder = asyncHandler(async (req, res) => {

    const {
        customerName,
        customerPhone,
        customerEmail,
        customerCity,
        customerAddress,
        productId,
        quantity
    } = req.body;


    // ========================================
    // 1. GET REGISTERED USER
    // ========================================

    let registeredUser = null;

    if (req.session.userId) {

        registeredUser = await User.findById(
            req.session.userId
        ).select("name email");

        if (!registeredUser) {

            return res.status(401).json({
                success: false,
                message: "Your session is invalid. Please log in again."
            });

        }

    }


    // ========================================
    // 2. VALIDATE CUSTOMER INFORMATION
    // ========================================

    if (
        typeof customerPhone !== "string" ||
        typeof customerCity !== "string" ||
        typeof customerAddress !== "string" ||
        !customerPhone.trim() ||
        !customerCity.trim() ||
        !customerAddress.trim()
    ) {

        return res.status(400).json({
            success: false,
            message: "Complete all customer details."
        });

    }


    if (!/^03[0-9]{9}$/.test(customerPhone.trim())) {

        return res.status(400).json({
            success: false,
            message: "Enter a valid Pakistani mobile number."
        });

    }


    if (
        !registeredUser &&
        (
            typeof customerName !== "string" ||
            typeof customerEmail !== "string" ||
            !customerName.trim() ||
            !customerEmail.trim()
        )
    ) {

        return res.status(400).json({
            success: false,
            message: "Enter your name and email."
        });

    }


    if (
        !registeredUser &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
    ) {

        return res.status(400).json({
            success: false,
            message: "Enter a valid email address."
        });

    }


    // ========================================
    // 3. CUSTOMER INFORMATION
    // ========================================

    const customer = {

        name: registeredUser
            ? registeredUser.name
            : customerName.trim(),

        phone: customerPhone.trim(),

        email: registeredUser
            ? registeredUser.email
            : customerEmail.trim().toLowerCase(),

        city: customerCity.trim(),

        address: customerAddress.trim()

    };


    // ========================================
    // 4. INITIALIZE ORDER ITEMS
    // ========================================

    const orderItems = [];


    // ========================================
    // 5. BUY NOW CHECKOUT
    // ========================================

    if (productId) {

        if (typeof productId !== "string") {

            return res.status(400).json({
                success: false,
                message: "Invalid product."
            });

        }

        const amount = Number(quantity);

        if (
            !Number.isInteger(amount) ||
            amount < 1 ||
            amount > 4
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid product quantity."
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

        if (product.stock < amount) {

            return res.status(400).json({
                success: false,
                message: "Insufficient product stock."
            });

        }


        orderItems.push({

            productId: product._id,

            name: product.name,

            price: product.price,

            quantity: amount,

            image: product.image

        });

    }


    // ========================================
    // 6. CART CHECKOUT
    // ========================================

    else {

        let cartItems = [];


        // ------------------------------------
        // LOGGED-IN USER CART
        // ------------------------------------

        if (registeredUser) {

            const cart = await Cart.findOne({
                user: registeredUser._id
            }).populate("items.product");


            if (!cart || cart.items.length === 0) {

                return res.status(400).json({
                    success: false,
                    message: "Your cart is empty."
                });

            }

            cartItems = cart.items.map(function (item) {

                return {
                    product: item.product,
                    quantity: item.quantity
                };

            });

        }


        // ------------------------------------
        // GUEST SESSION CART
        // ------------------------------------

        else {

            const guestCart = Array.isArray(req.session.guestCart)
                ? req.session.guestCart
                : [];

            if (guestCart.length === 0) {

                return res.status(400).json({
                    success: false,
                    message: "Your cart is empty."
                });

            }

            if (guestCart.length > 20) {

                return res.status(400).json({
                    success: false,
                    message: "Too many products in cart."
                });

            }


            // Validate session cart entries.

            const seenProducts = new Set();

            for (const item of guestCart) {

                if (
                    !item ||
                    typeof item.productId !== "string" ||
                    !Number.isInteger(Number(item.quantity)) ||
                    Number(item.quantity) < 1 ||
                    Number(item.quantity) > 4 ||
                    seenProducts.has(item.productId)
                ) {

                    return res.status(400).json({
                        success: false,
                        message: "Invalid cart information."
                    });

                }

                seenProducts.add(item.productId);

            }


            // Fetch actual products from MongoDB.

            const products = await Product.find({

                slug: {
                    $in: guestCart.map(function (item) {
                        return item.productId;
                    })
                },

                isActive: true

            });


            if (products.length !== guestCart.length) {

                return res.status(400).json({
                    success: false,
                    message: "One or more products are unavailable."
                });

            }


            // Build cart from database products.

            cartItems = guestCart.map(function (item) {

                const product = products.find(function (product) {

                    return product.slug === item.productId;

                });

                return {
                    product: product,
                    quantity: Number(item.quantity)
                };

            });

        }


        // ------------------------------------
        // BUILD ORDER ITEMS
        // ------------------------------------

        for (const item of cartItems) {

            const product = item.product;

            if (!product || !product.isActive) {

                return res.status(400).json({
                    success: false,
                    message: "A product in your cart is unavailable."
                });

            }

            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 4
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid product quantity."
                });

            }

            if (product.stock < item.quantity) {

                return res.status(400).json({
                    success: false,
                    message: product.name + " has insufficient stock."
                });

            }

            orderItems.push({

                productId: product._id,

                name: product.name,

                price: product.price,

                quantity: item.quantity,

                image: product.image

            });

        }

    }


    // ========================================
    // 7. CHECK ORDER ITEMS
    // ========================================

    if (orderItems.length === 0) {

        return res.status(400).json({
            success: false,
            message: "Your order has no products."
        });

    }


    // ========================================
    // 8. CALCULATE TOTAL
    // ========================================

    const totalAmount = orderItems.reduce(
        function (total, item) {

            return total + item.price * item.quantity;

        },
        0
    );


    // ========================================
    // 9. RESERVE STOCK AND CREATE ORDER
    // ========================================

    const reservedItems = [];

    let order;

    try {

        for (const item of orderItems) {

            const updatedProduct = await Product.findOneAndUpdate(

                {
                    _id: item.productId,
                    isActive: true,
                    stock: {
                        $gte: item.quantity
                    }
                },

                {
                    $inc: {
                        stock: -item.quantity
                    }
                },

                {
                    new: true
                }

            );


            if (!updatedProduct) {

                await restoreStock(reservedItems);

                return res.status(400).json({
                    success: false,
                    message: item.name + " has insufficient stock."
                });

            }


            reservedItems.push({

                productId: item.productId,

                quantity: item.quantity

            });

        }


        // CREATE ORDER

        order = await Order.create({

            user: registeredUser
                ? registeredUser._id
                : null,

            customer: customer,

            items: orderItems,

            totalAmount: totalAmount,

            paymentMethod: "COD",

            paymentStatus: "Pending",

            orderStatus: "Pending"

        });

    } catch (error) {

        await restoreStock(reservedItems);

        throw error;

    }


    // ========================================
    // 10. CLEAR CART AFTER SUCCESS
    // ========================================

    if (!productId) {

        if (registeredUser) {

            // Clear MongoDB cart.

            try {

                await Cart.findOneAndUpdate(

                    {
                        user: registeredUser._id
                    },

                    {
                        $set: {
                            items: []
                        }
                    }

                );

            } catch (error) {

                console.error(
                    "USER CART CLEAR ERROR:",
                    error
                );

            }

        } else {

            // Clear guest session cart.

            req.session.guestCart = [];

            try {

                await new Promise(function (resolve, reject) {

                    req.session.save(function (error) {

                        if (error) {
                            reject(error);
                        } else {
                            resolve();
                        }

                    });

                });

            } catch (error) {

                console.error(
                    "GUEST CART SESSION SAVE ERROR:",
                    error
                );

            }

        }

    }


    // ========================================
    // 11. RESPONSE
    // ========================================

    res.status(201).json({

        success: true,

        message: "Your EVORIN order has been placed.",

        order: {

            id: order._id,

            user: order.user,

            customer: order.customer,

            items: order.items,

            totalAmount: order.totalAmount,

            status: order.orderStatus

        }

    });

});


// ========================================
// CUSTOMER ORDER HISTORY
// ========================================

export const getMyOrders = asyncHandler(async (req, res) => {

    const orders = await Order.find({

        user: req.session.userId

    }).sort({

        createdAt: -1

    });

    res.status(200).json({

        success: true,

        count: orders.length,

        orders

    });

});
