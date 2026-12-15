import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "./models/user.js";

dotenv.config();

const createAdmin = async () => {

    try {

        await mongoose.connect(process.env.MONGO_URI);

        const email = process.env.ADMIN_EMAIL
            ?.trim()
            .toLowerCase();

        if (!email) {
            throw new Error("ADMIN_EMAIL is missing from .env");
        }

        const user = await User.findOne({ email });

        if (!user) {
            throw new Error(
                "Register this account first, then run this script."
            );
        }

        user.role = "admin";

        await user.save();

        console.log("EVORIN admin account created successfully.");

    } catch (error) {

        console.error("Admin setup error:", error.message);

    } finally {

        await mongoose.disconnect();

    }
};

createAdmin();