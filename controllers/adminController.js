
import User from "../models/user.js";
import Product from "../models/product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";

// ========================================
// 1. DASHBOARD STATISTICS
// ========================================

export const getDashboard = asyncHandler(async (req, res) => {

    const [customers, products, orders, revenue] = await Promise.all([

        User.countDocuments({ role: "customer" }),

        Product.countDocuments({ isActive: true }),

        Order.countDocuments(),

        Order.aggregate([
            {
                $match: {
                    orderStatus: { $ne: "Cancelled" }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$totalAmount" }
                }
            }
        ])

    ]);

    res.status(200).json({
        success: true,

        dashboard: {
            customers,
            products,
            orders,
            revenue: revenue[0]?.total || 0
        }
    });

});


// ========================================
// 2. GET PRODUCTS
// ========================================

export const getAdminProducts = asyncHandler(async (req, res) => {

    const products = await Product.find()
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        count: products.length,
        products
    });

});


// ========================================
// 3. CREATE PRODUCT
// ========================================

export const createProduct = asyncHandler(async (req, res) => {

    const {
        slug,
        name,
        description,
        notes,
        price,
        image,
        category,
        stock
    } = req.body;

    if (
        !slug ||
        !name ||
        !description ||
        price === undefined ||
        !image
    ) {

        return res.status(400).json({
            success: false,
            message: "Required product information is missing."
        });

    }

    const product = await Product.create({

        slug: slug.trim().toLowerCase(),

        name: name.trim(),

        description,

        notes,

        price: Number(price),

        image,

        category: category || "Perfume",

        stock: stock === undefined ? 100 : Number(stock)

    });

    res.status(201).json({
        success: true,
        message: "Product created successfully.",
        product
    });

});


// ========================================
// 4. UPDATE PRODUCT
// ========================================

export const updateProduct = asyncHandler(async (req, res) => {

    const allowedFields = [
        "name",
        "description",
        "notes",
        "price",
        "image",
        "category",
        "stock",
        "isActive"
    ];

    const updates = {};

    for (const field of allowedFields) {

        if (req.body[field] !== undefined) {

            updates[field] = req.body[field];

        }

    }

    if (updates.name !== undefined) {
        updates.name = updates.name.trim();
    }

    if (updates.price !== undefined) {
        updates.price = Number(updates.price);
    }

    if (updates.stock !== undefined) {
        updates.stock = Number(updates.stock);
    }

    if (
        updates.price !== undefined &&
        (!Number.isFinite(updates.price) || updates.price < 0)
    ) {

        return res.status(400).json({
            success: false,
            message: "Invalid product price."
        });

    }

    if (
        updates.stock !== undefined &&
        (!Number.isInteger(updates.stock) || updates.stock < 0)
    ) {

        return res.status(400).json({
            success: false,
            message: "Invalid product stock."
        });

    }

    const product = await Product.findByIdAndUpdate(
        req.params.productId,
        updates,
        {
            new: true,
            runValidators: true
        }
    );

    if (!product) {

        return res.status(404).json({
            success: false,
            message: "Product not found."
        });

    }

    res.status(200).json({
        success: true,
        message: "Product updated successfully.",
        product
    });

});


// ========================================
// 5. DEACTIVATE PRODUCT
// ========================================

export const deactivateProduct = asyncHandler(async (req, res) => {

    const product = await Product.findByIdAndUpdate(
        req.params.productId,
        {
            isActive: false
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!product) {

        return res.status(404).json({
            success: false,
            message: "Product not found."
        });

    }

    res.status(200).json({
        success: true,
        message: "Product deactivated successfully.",
        product
    });

});


// ========================================
// 6. GET ALL ORDERS
// ========================================

export const getAllOrders = asyncHandler(async (req, res) => {

    const orders = await Order.find()

        // Populate registered account information
        .populate({
            path: "user",
            select: "name email"
        })

        .sort({
            createdAt: -1
        })

        .lean();

    res.status(200).json({

        success: true,

        count: orders.length,

        orders

    });

});


// ========================================
// 7. UPDATE ORDER STATUS
// ========================================

export const updateOrderStatus = asyncHandler(async (req, res) => {

    const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    const orderStatus =
        req.body.orderStatus || req.body.status;

    if (!allowedStatuses.includes(orderStatus)) {

        return res.status(400).json({
            success: false,
            message: "Invalid order status."
        });

    }

    const order = await Order.findByIdAndUpdate(

        req.params.orderId,

        {
            orderStatus: orderStatus
        },

        {
            new: true,
            runValidators: true
        }

    )

        .populate({
            path: "user",
            select: "name email"
        })

        .lean();

    if (!order) {

        return res.status(404).json({
            success: false,
            message: "Order not found."
        });

    }

    res.status(200).json({

        success: true,

        message: "Order status updated successfully.",

        order

    });

});


// ========================================
// 8. GET CUSTOMERS
// ========================================

export const getCustomers = asyncHandler(async (req, res) => {

    const customers = await User.find({

        role: "customer"

    })

        .select("name email createdAt")

        .sort({
            createdAt: -1
        });

    res.status(200).json({

        success: true,

        count: customers.length,

        customers

    });

});
