
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { readFile } from "node:fs/promises";

import session from "express-session";
import MongoStore from "connect-mongo";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { csrfSync } from "csrf-sync";

import connectDB from "./config/database.js";
import seedProducts from "./utils/seedProducts.js";

import Product from "./models/product.js";

import authRoutes from "./router/authRoutes.js";
import productRoutes from "./router/productRoutes.js";
import cartRoutes from "./router/cartRoutes.js";
import orderRoutes from "./router/orderRoutes.js";
import adminRoutes from "./router/adminRoutes.js";

import passport from "./config/passport.js";
import socialAuthRoutes from "./router/socialAuthRoutes.js";

import {
    isAuthenticated,
    isAdmin
} from "./middleware/auth.js";

import {
    notFound,
    errorHandler
} from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4400;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ========================================
// 1. ENVIRONMENT CHECK
// ========================================

if (!process.env.MONGO_URI || !process.env.SESSION_SECRET) {
    throw new Error("MONGO_URI and SESSION_SECRET are required.");
}

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// ========================================
// 2. WEBSITE URL
// ========================================

const SITE_URL = process.env.SITE_URL
    ? process.env.SITE_URL.replace(/\/+$/, "")
    : null;

if (SITE_URL) {
    try {
        const parsedURL = new URL(SITE_URL);

        if (
            !["http:", "https:"].includes(parsedURL.protocol) ||
            parsedURL.username ||
            parsedURL.password
        ) {
            throw new Error("Invalid URL");
        }
    } catch (error) {
        throw new Error("Invalid SITE_URL in environment variables.");
    }
}

// ========================================
// 3. HELPER FUNCTIONS
// ========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function escapeXML(value) {
    return escapeHTML(value);
}

function safeImagePath(value) {
    if (typeof value !== "string" || !value.trim()) {
        return "/images/Logo.png";
    }

    const image = value.trim();

    if (/^https?:\/\//i.test(image)) {
        return image;
    }

    if (image.startsWith("//")) {
        return "/images/Logo.png";
    }

    return image.startsWith("/") ? image : "/" + image;
}

function replaceTemplateValues(template, values) {
    let html = template;

    Object.keys(values).forEach(function (key) {
        html = html.split("{{" + key + "}}").join(values[key]);
    });

    return html;
}

// ========================================
// 4. SECURITY
// ========================================

app.use(helmet());

app.use(express.json({
    limit: "20kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "20kb"
}));

// ========================================
// 5. SESSION
// ========================================

app.use(session({

    name: "evorin.sid",

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI,
        collectionName: "sessions",
        ttl: 14 * 24 * 60 * 60
    }),

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 14 * 24 * 60 * 60 * 1000
    }

}));

app.use(passport.initialize());

// ========================================
// 6. CSRF PROTECTION
// ========================================

const {
    generateToken,
    csrfSynchronisedProtection
} = csrfSync({
    getTokenFromRequest: (req) => req.get("x-csrf-token")
});

app.get("/api/csrf-token", (req, res, next) => {

    const csrfToken = generateToken(req);

    req.session.save((err) => {

        if (err) {
            return next(err);
        }

        res.json({
            success: true,
            csrfToken
        });

    });

});

app.use("/api", (req, res, next) => {

    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        return next();
    }

    csrfSynchronisedProtection(req, res, next);

});

// ========================================
// 7. RATE LIMITING
// ========================================

const apiLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 300,

    standardHeaders: "draft-8",

    legacyHeaders: false

});

app.use("/api", apiLimiter);

const authLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 20,

    standardHeaders: "draft-8",

    legacyHeaders: false

});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// ========================================
// 8. ROBOTS.TXT
// ========================================

app.get("/robots.txt", (req, res) => {

    const lines = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /admin",
        "Disallow: /dashboard",
        "Disallow: /api/",
        "Disallow: /auth/"
    ];

    if (SITE_URL) {
        lines.push("");
        lines.push("Sitemap: " + SITE_URL + "/sitemap.xml");
    }

    res.type("text/plain").send(lines.join("\n"));

});

// ========================================
// 9. DYNAMIC SITEMAP
// ========================================

app.get("/sitemap.xml", async (req, res, next) => {

    try {

        if (!SITE_URL) {
            return res.status(503).type("text/plain").send(
                "SITE_URL is not configured."
            );
        }

        const products = await Product.find({
            isActive: true
        })
            .select("slug updatedAt")
            .sort({ createdAt: -1 })
            .lean();

        const urls = [
            {
                loc: SITE_URL + "/",
                lastmod: null
            }
        ];

        products.forEach(function (product) {

            urls.push({
                loc: SITE_URL + "/products/" + encodeURIComponent(product.slug),
                lastmod: product.updatedAt
            });

        });

        const sitemapEntries = urls.map(function (item) {

            const lastmod = item.lastmod
                ? `<lastmod>${new Date(item.lastmod).toISOString()}</lastmod>`
                : "";

            return `
    <url>
        <loc>${escapeXML(item.loc)}</loc>
        ${lastmod}
    </url>`;

        }).join("");

        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>`;

        res.type("application/xml").send(sitemap);

    } catch (error) {
        next(error);
    }

});

// ========================================
// 10. STATIC FILES
// ========================================

app.use("/style", express.static(
    path.join(__dirname, "style"),
    {
        maxAge: process.env.NODE_ENV === "production" ? "7d" : 0
    }
));

app.use("/js", express.static(
    path.join(__dirname, "js"),
    {
        maxAge: process.env.NODE_ENV === "production" ? "7d" : 0
    }
));

app.use("/images", express.static(
    path.join(__dirname, "images"),
    {
        maxAge: process.env.NODE_ENV === "production" ? "30d" : 0
    }
));

app.use("/base", express.static(
    path.join(__dirname, "base")
));

// ========================================
// 11. HOMEPAGE
// ========================================

app.get("/", (req, res) => {

    res.sendFile(path.join(__dirname, "base", "index.html"));

});

// ========================================
// 12. SERVER-RENDERED PRODUCT SEO PAGES
// ========================================

app.get("/products/:slug", async (req, res, next) => {

    try {

        const slug = String(req.params.slug || "").toLowerCase();

        if (!/^[a-z0-9-]+$/.test(slug)) {
            return res.status(404).send("Product not found.");
        }

        const product = await Product.findOne({
            slug: slug,
            isActive: true
        }).lean();

        if (!product) {
            return res.status(404).send("Product not found.");
        }

        const templatePath = path.join(
            __dirname,
            "base",
            "product.html"
        );

        const template = await readFile(templatePath, "utf8");

        const name = escapeHTML(product.name);

        const description = escapeHTML(
            product.description ||
            product.name + " by EVORIN. Explore product details and order online in Pakistan."
        );

        const imagePath = safeImagePath(product.image);

        const imageURL = /^https?:\/\//i.test(imagePath)
            ? imagePath
            : SITE_URL
                ? SITE_URL + imagePath
                : imagePath;

        const canonicalURL = SITE_URL
            ? SITE_URL + "/products/" + encodeURIComponent(product.slug)
            : "";

        const price = Number(product.price);

        const formattedPrice = Number.isFinite(price)
            ? price.toLocaleString("en-PK")
            : "";

        const stock = Number(product.stock) || 0;

        const availability = stock > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock";

        const availabilityText = stock > 0
            ? "In Stock"
            : "Out of Stock";

        const notesHTML = Array.isArray(product.notes)
            ? product.notes.map(function (note) {
                return "<li>" + escapeHTML(note) + "</li>";
            }).join("")
            : "";

        const productURL = canonicalURL ||
            "/products/" + encodeURIComponent(product.slug);

        const structuredData = {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": product.name,
            "description": product.description || (
                product.name + " by EVORIN."
            ),
            "image": imageURL,
            "sku": product.slug,
            "brand": {
                "@type": "Brand",
                "name": "EVORIN"
            },
            "offers": {
                "@type": "Offer",
                "url": productURL,
                "priceCurrency": "PKR",
                "price": price,
                "availability": availability,
                "itemCondition": "https://schema.org/NewCondition"
            }
        };

        const structuredDataHTML = JSON.stringify(structuredData)
            .replace(/</g, "\\u003c");

        const canonicalTag = SITE_URL
            ? `<link rel="canonical" href="${escapeHTML(canonicalURL)}">`
            : "";

        const socialURLTags = SITE_URL
            ? `
<meta property="og:url" content="${escapeHTML(canonicalURL)}">
<meta property="og:image" content="${escapeHTML(imageURL)}">
<meta name="twitter:image" content="${escapeHTML(imageURL)}">
`
            : "";

        const html = replaceTemplateValues(template, {

            TITLE: name + " | EVORIN",

            DESCRIPTION: description,

            CANONICAL_TAG: canonicalTag,

            SOCIAL_URL_TAGS: socialURLTags,

            PRODUCT_NAME: name,

            PRODUCT_DESCRIPTION: description,

            PRODUCT_IMAGE: escapeHTML(imagePath),

            PRODUCT_PRICE: formattedPrice,

            PRODUCT_STOCK: escapeHTML(availabilityText),

            PRODUCT_NOTES: notesHTML,

            PRODUCT_SLUG: escapeHTML(product.slug),

            PRODUCT_JSON_LD: structuredDataHTML

        });

        res.status(200).type("html").send(html);

    } catch (error) {
        next(error);
    }

});

// ========================================
// 13. ORDER, LOGIN, SIGNUP AND CART PAGES
// ========================================

app.get("/order.html", (req, res) => {

    res.set("X-Robots-Tag", "noindex, nofollow");

    res.sendFile(path.join(__dirname, "base", "order.html"));

});

app.get("/login.html", (req, res) => {

    res.set("X-Robots-Tag", "noindex, nofollow");

    res.sendFile(path.join(__dirname, "base", "login.html"));

});

app.get("/signup.html", (req, res) => {

    res.set("X-Robots-Tag", "noindex, nofollow");

    res.sendFile(path.join(__dirname, "base", "signup.html"));

});

app.get("/cart.html", (req, res) => {

    res.set("X-Robots-Tag", "noindex, nofollow");

    res.sendFile(path.join(__dirname, "base", "cart.html"));

});

// ========================================
// 14. ADMIN DASHBOARD
// ========================================

app.get("/admin", isAuthenticated, isAdmin, (req, res) => {

    res.set("X-Robots-Tag", "noindex, nofollow");

    res.sendFile(path.join(__dirname, "base", "admin.html"));

});

app.get("/dashboard", isAuthenticated, isAdmin, (req, res) => {

    res.redirect("/admin");

});

// ========================================
// 15. API ROUTES
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

// ========================================
// 16. TEST ROUTE
// ========================================

app.get("/api/test", (req, res) => {

    res.json({
        success: true,
        message: "EVORIN Backend is working!"
    });

});

// ========================================
// 17. SOCIAL AUTH
// ========================================

app.use("/auth", socialAuthRoutes);

// ========================================
// 18. ERROR HANDLING
// ========================================

app.use(notFound);

app.use(errorHandler);

// ========================================
// 19. START SERVER
// ========================================

async function startServer() {

    try {

        await connectDB();

        await seedProducts();

        app.listen(PORT, () => {

            console.log(`EVORIN server running on port ${PORT}`);

            if (SITE_URL) {
                console.log("SEO sitemap: " + SITE_URL + "/sitemap.xml");
            } else {
                console.log("Set SITE_URL when deploying for public SEO.");
            }

        });

    } catch (error) {

        console.error("Server startup failed:", error.message);

        process.exit(1);

    }

}

startServer();
