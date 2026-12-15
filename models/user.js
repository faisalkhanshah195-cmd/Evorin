
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 254
    },

    password: {
        type: String,
        select: false,
        required: false
    },

    social: {
        googleId: {
            type: String,
            default: null
        },
        facebookId: {
            type: String,
            default: null
        },
        appleId: {
            type: String,
            default: null
        }
    },

    role: {
        type: String,
        enum: ["customer", "admin"],
        default: "customer"
    },

    provider: {
        type: String,
        enum: ["local", "google", "apple", "facebook"],
        default: "local"
    }

}, {
    timestamps: true
});

const User =
    mongoose.models.User ||
    mongoose.model("User", userSchema);

export default User;
