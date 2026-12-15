
import express from "express";
import passport from "../config/passport.js";

const router = express.Router();


// ========================================
// COMPLETE SOCIAL LOGIN
// ========================================

function completeSocialLogin(provider) {

    return (req, res, next) => {

        passport.authenticate(
            provider,
            { session: false },
            (error, user) => {

                if (error || !user) {

                    const message = error?.message ||
                        "Social authentication failed.";

                    return res.redirect(
                        `/signup.html?socialError=${encodeURIComponent(message)}`
                    );
                }

                req.session.regenerate((sessionError) => {

                    if (sessionError) {
                        return next(sessionError);
                    }

                    req.session.userId = user._id.toString();
                    req.session.role = user.role;

                    req.session.save((saveError) => {

                        if (saveError) {
                            return next(saveError);
                        }

                        return res.redirect("/");
                    });
                });
            }
        )(req, res, next);
    };
}


// ========================================
// GOOGLE
// ========================================

router.get(
    "/google",
    (req, res, next) => {

        if (
            !process.env.GOOGLE_CLIENT_ID ||
            !process.env.GOOGLE_CLIENT_SECRET
        ) {
            return res.status(503).send(
                "Google sign-in is not configured."
            );
        }

        next();
    },
    passport.authenticate("google", {
        scope: ["profile", "email"]
    })
);

router.get(
    "/google/callback",
    completeSocialLogin("google")
);


// ========================================
// FACEBOOK
// ========================================

router.get(
    "/facebook",
    (req, res, next) => {

        if (
            !process.env.FACEBOOK_APP_ID ||
            !process.env.FACEBOOK_APP_SECRET
        ) {
            return res.status(503).send(
                "Facebook sign-in is not configured."
            );
        }

        next();
    },
    passport.authenticate("facebook", {
        scope: ["email"]
    })
);

router.get(
    "/facebook/callback",
    completeSocialLogin("facebook")
);


// ========================================
// APPLE
// ========================================

// router.get(
//     "/apple",
//     (req, res, next) => {

//         if (!process.env.APPLE_SERVICE_ID) {
//             return res.status(503).send(
//                 "Apple sign-in is not configured."
//             );
//         }

//         next();
//     },
//     passport.authenticate("apple")
// );

// router.get(
//     "/apple/callback",
//     completeSocialLogin("apple")
// );

export default router;
