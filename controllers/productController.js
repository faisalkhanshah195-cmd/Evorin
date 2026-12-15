
import Product from "../models/product.js";
import asyncHandler from "../utils/asyncHandler.js";

// GET ALL AVAILABLE PRODUCTS
export const getProducts = asyncHandler(async (req, res) => {
    const { search, category } = req.query;

    const filter = {
        isActive: true
    };

    if (category) {
        filter.category = category;
    }

    if (search) {
        filter.name = {
            $regex: search,
            $options: "i"
        };
    }

    const products = await Product.find(filter)
        .sort({ createdAt: -1 });

    res.json({
        success: true,
        count: products.length,
        products
    });
});

// GET SINGLE AVAILABLE PRODUCT
export const getProduct = asyncHandler(async (req, res) => {
    const product = await Product.findOne({
        slug: req.params.id,
        isActive: true
    });

    if (!product) {
        return res.status(404).json({
            success: false,
            message: "Product not found."
        });
    }

    res.json({
        success: true,
        product
    });
});
