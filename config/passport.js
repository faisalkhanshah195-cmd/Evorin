
import "dotenv/config";
import passport from "passport";

import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";

import User from "../models/user.js";

const APP_BASE_URL = process.env.APP_BASE_URL?.replace(/\/+$/, "");

async function findOrCreateSocialUser(provider, profile, emailVerified = false) {
    const providerField = `${provider}Id`;

    const email = (
        profile.emails?.[0]?.value ||
        profile._json?.email ||
        ""
    ).toLowerCase().trim();

    const name =
        profile.displayName ||
        profile.name?.givenName ||
        email.split("@")[0] ||
        "EVORIN Customer";

    if (!profile.id) {
        throw new Error("The provider did not return a valid account ID.");
    }

    let user = await User.findOne({
        [`social.${providerField}`]: profile.id
    });

    if (user) return user;

    if (!email) {
        throw new Error("Email address was not provided.");
    }

    user = await User.findOne({ email });

    if (user) {
        if (!emailVerified) {
            throw new Error(
                "Please sign in using your existing account method."
            );
        }

        user.social = user.social || {};
        user.social[providerField] = profile.id;

        await user.save();
        return user;
    }

    if (provider === "google" && !emailVerified) {
        throw new Error("Google could not verify your email.");
    }

    return await User.create({
        name,
        email,
        provider,
        social: {
            [providerField]: profile.id
        }
    });
}

// ========================================
// GOOGLE
// ========================================

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    if (!APP_BASE_URL) {
        throw new Error("APP_BASE_URL is missing from .env");
    }

    passport.use(
        "google",
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: `${APP_BASE_URL}/auth/google/callback`
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    const verified =
                        profile._json?.email_verified === true;

                    const user = await findOrCreateSocialUser(
                        "google",
                        profile,
                        verified
                    );

                    done(null, user);
                } catch (error) {
                    done(error);
                }
            }
        )
    );
} else {
    console.warn("Google OAuth credentials are missing.");
}

// ========================================
// FACEBOOK
// ========================================

if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
    passport.use(
        "facebook",
        new FacebookStrategy(
            {
                clientID: process.env.FACEBOOK_APP_ID,
                clientSecret: process.env.FACEBOOK_APP_SECRET,
                callbackURL: `${APP_BASE_URL}/auth/facebook/callback`,
                profileFields: ["id", "displayName", "emails"]
            },
            async (accessToken, refreshToken, profile, done) => {
                try {
                    const user = await findOrCreateSocialUser(
                        "facebook",
                        profile,
                        false
                    );

                    done(null, user);
                } catch (error) {
                    done(error);
                }
            }
        )
    );
}

// Apple strategy temporarily disabled.
// We will configure it separately after Google sign-in works.

export default passport;
