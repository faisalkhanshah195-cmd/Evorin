import Product from "../models/product.js";
import products from "../config/products.js";

async function seedProducts() {
    try {
        const existingProducts = await Product.countDocuments();

        if (existingProducts > 0) {
            console.log("Products already exist.");
            return;
        }

        const productList = Object.values(products).map(product => ({
            ...product,
            slug: product.id
        }));

        await Product.insertMany(productList);

        console.log("EVORIN products added successfully.");

    } catch (error) {
        console.error("Product seeding error:", error.message);
        throw error;
    }
}

export default seedProducts;