import bcrypt from "bcrypt";
import User from "./models/user.js";
import asyncHandler from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "Name, email and password are required."
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least 8 characters."
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
        return res.status(409).json({
            success: false,
            message: "This email is already registered."
        });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword
    });

    req.session.regenerate((err) => {
        if (err) return res.status(500).json({
            success: false,
            message: "Could not create session."
        });

        req.session.userId = user._id.toString();
        req.session.role = user.role;

        res.status(201).json({
            success: true,
            message: "Account created successfully.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    });
});

export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required."
        });
    }

    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !user.password) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password."
        });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password."
        });
    }

    req.session.regenerate((err) => {
        if (err) return res.status(500).json({
            success: false,
            message: "Could not create session."
        });

        req.session.userId = user._id.toString();
        req.session.role = user.role;

        res.json({
            success: true,
            message: "Login successful.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    });
});

export const logout = asyncHandler(async (req, res) => {
    req.session.destroy((err) => {
        if (err) return res.status(500).json({
            success: false,
            message: "Logout failed."
        });

        res.clearCookie("evorin.sid");

        res.json({
            success: true,
            message: "Logged out successfully."
        });
    });
});

export const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.session.userId)
        .select("name email role createdAt");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found."
        });
    }

    res.json({ success: true, user });
});