
import express from "express";
import bcrypt from "bcrypt";
import { body, validationResult } from "express-validator";

import User from "../models/user.js";
import { isAuthenticated } from "../middleware/auth.js";

const router = express.Router();



// ========================================
// CUSTOMER REGISTRATION
// ========================================

router.post(
    "/register",

    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Name is required"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Enter a valid email"),

        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long")
    ],

    async (req, res, next) => {
        try {
            const errors = validationResult(req);

            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    message: errors.array()[0].msg,
                    errors: errors.array()
                });
            }

            const { name, email, password } = req.body;

            const normalizedEmail = email.trim().toLowerCase();

            // Check existing account
            const existingUser = await User.findOne({
                email: normalizedEmail
            });

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email already exists."
                });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 12);

            // Create new account
            const newUser = await User.create({
                name,
                email: normalizedEmail,
                password: hashedPassword,
                provider: "local"
            });

            // Create secure session
            req.session.regenerate((err) => {
                if (err) return next(err);

                // IMPORTANT: Use newUser, not existingUser
                req.session.userId = newUser._id.toString();
                req.session.role = newUser.role;

                req.session.save((saveError) => {
                    if (saveError) return next(saveError);

                    return res.status(201).json({
                        success: true,
                        message: "Account created successfully!",
                        user: {
                            id: newUser._id,
                            name: newUser.name,
                            email: newUser.email,
                            role: newUser.role
                        }
                    });
                });
            });

        } catch (error) {
            next(error);
        }
    }
);


// ========================================
// CUSTOMER LOGIN
// ========================================

router.post("/login", async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!existingUser || !existingUser.password) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        req.session.regenerate((err) => {
            if (err) return next(err);

            req.session.userId = existingUser._id.toString();
            req.session.role = existingUser.role;

            // Save session before responding
            req.session.save((saveError) => {
                if (saveError) return next(saveError);

                return res.json({
                    success: true,
                    message: "Login successful.",
                    user: {
                        id: existingUser._id,
                        name: existingUser.name,
                        email: existingUser.email,
                        role: existingUser.role
                    }
                });
            });
        });

    } catch (error) {
        next(error);
    }
});

// ========================================
// GET CURRENT USER
// ========================================

router.get("/me", isAuthenticated, async (req, res, next) => {
    try {
        const currentUser = await User.findById(req.session.userId)
            .select("name email role createdAt");

        if (!currentUser) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            user: currentUser
        });

    } catch (error) {
        next(error);
    }
});

// ========================================
// CUSTOMER LOGOUT
// ========================================

router.post("/logout", isAuthenticated, (req, res, next) => {
    req.session.destroy((err) => {
        if (err) return next(err);

        res.clearCookie("evorin.sid");

        res.json({
            success: true,
            message: "Logged out successfully."
        });
    });
});

export default router;
