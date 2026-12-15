
import mongoose from "mongoose";

const productSchema = new mongoose.Schema({

    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    description: {
        type: String,
        default: "",
        maxlength: 1000
    },

    notes: {
        type: [String],
        default: []
    },

    price: {
        type: Number,
        required: true,
        min: 1
    },

    image: {
        type: String,
        default: ""
    },

    category: {
        type: String,
        default: "Perfume"
    },

    stock: {
        type: Number,
        default: 100,
        min: 0
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

export default mongoose.model("Product", productSchema);
