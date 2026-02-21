import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import authRoute from "./routes/auth.route.js";
import reelRoute from "./routes/reel.route.js";
import productRoute from "./routes/product.route.js";
import playListRoute from "./routes/playList.route.js";
import subScriptionRoute from "./routes/subScription.route.js";
import analyticsRoute from "./routes/analytics.route.js";
import customizeRoute from "./routes/customize.route.js";
import userRoute from "./routes/user.route.js";
import webhookRouter from "./routes/webhook.route.js";
import bodyParser from "body-parser";
import { rawBodyHandler } from "./middlewares/verifyWebhook.middleware.js";
import storyPlaylistRoute from "./routes/storyplaylist.route.js";
import productPageRoute from "./routes/productPage.route.js";
import reelPopsRoute from "./routes/reelsPops.route.js";
import quizeroute from "./routes/quize.route.js";
import buttonLinkRoute from "./routes/buttonLink.route.js";
import productPageStoryRoute from "./routes/productPageStory.route.js";
import contactUsRoute from "./routes/contactUs.route.js";
import productStatusRoute from "./routes/productStatus.route.js";
import reminderRoute from "./routes/reminder.route.js";
import { shopifyApp } from "@shopify/shopify-app-express";
import { shopifyApi } from "@shopify/shopify-api";
import "@shopify/shopify-api/adapters/node";
import { restResources } from "@shopify/shopify-api/rest/admin/2025-10";
import { handleErrorResponse } from "./utils/ApiError.js";
import { registerWebhook } from "./controllers/webhook.controller.js";
import { ShopifyCredential } from "./models/credential.model.js";
import { Subscription } from "./models/subScription.model.js";
import { User } from "./models/userInfo.model.js";
import { Plan } from "./models/plans.model.js";
import { FREE_PLAN } from "./constant.js";

const shopify = shopifyApp({
    api: {
        // apiKey: process.env.SHOPIFY_API_KEY,
        apiSecretKey: "4a1aecabcae739d5d200a754cce4d96a",
        hostName: "localhost:8000",
        apiVersion: "2025-10",
        restResources
    },
    auth: {
        path: "/api/auth",
        callbackPath: "/api/auth/callback"
    },
    webhooks: {
        path: "/api/webhooks"
    }
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
    bodyParser.json({
        verify: rawBodyHandler // Capture raw body for HMAC verification
    })
);

// set middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
    cors({
        origin: true,
        credentials: true
    })
);

// app.get(shopify.config.auth.path, shopify.auth.begin());
// app.get(
//     shopify.config.auth.callbackPath,
//     shopify.auth.callback(),
//     async (req, res) => {
//         const session = res.locals?.shopify?.session; // Extract session info (access token, shop, etc.)
//         const { shop, accessToken } = session;

//         try {
//             const trimShop = shop?.trim();
//             // Fetch shop details from Shopify Admin API
//             const response = await fetch(`https://${trimShop}/admin/api/2025-10/shop.json`, {
//                 method: "GET",
//                 headers: {
//                     "Content-Type": "application/json",
//                     "X-Shopify-Access-Token": accessToken
//                 }
//             });

//             const shopData = await response.json();
//             const currencyCode = shopData?.shop?.currency;
            // const email = shopData?.shop?.email;
            // const phone = shopData?.shop?.phone;

//             if (!currencyCode) {
//                 return handleErrorResponse(res, "Failed to fetch country code from shop data", 400);
//             }

//             const webhook = await registerWebhook(trimShop, accessToken);
//             if (!webhook) {
//                 console.error(webhook);
//             }

//             // Check if shop exists in the database
//             const existingShop = await ShopifyCredential.findOne({ shop: trimShop });
//             const subscriptionStatus = await Subscription.findOne({ shopName: trimShop }).select(
//                 "status planType"
//             );

//             // find welcome page data
//             const isWelcome = await User.findOne({ storeUrl: trimShop });

//             // fetch plan data
//             const plan = await Plan.findOne({ planType: FREE_PLAN });
//             if (!plan) {
//                 return handleErrorResponse(res, "Plan not found", 404);
//             }

//             // default free plan active
//             if (!subscriptionStatus || subscriptionStatus?.planType === FREE_PLAN) {
//                 const nowUnix = Math.floor(Date.now() / 1000);

//                 // update or create record
//                 await Subscription.findOneAndUpdate(
//                     { shopName: trimShop },
//                     {
//                         planType: plan.planType,
//                         price: plan.price,
//                         status: "active",
//                         videoLimit: plan.videoLimit,
//                         viewLimit: plan.viewLimit,
//                         analytics: false,
//                         planTimestamps: new Date(),
//                         trial_days: 0,
//                         chargeId: "",
//                         usageChargeId: "",
//                         trialEndDate: 0,
//                         subscriptionEndDate: nowUnix + 30 * 24 * 60 * 60 // current + 30 days
//                     },
//                     { upsert: true }
//                 );
//             }

//             if (existingShop) {
//                 // Update existing shop record
//                 await ShopifyCredential.findOneAndUpdate(
//                     { shop: trimShop },
//                     { accessToken, currencyCode, email, phone }
//                 );

//                 // Redirect based on conditions
//                 if (!isWelcome) {
//                     return res.redirect(`/welcome?shop=${trimShop}`);
//                 } else if (subscriptionStatus && subscriptionStatus?.status === "active") {
//                     return res.redirect(`/dashboard?shop=${trimShop}`);
//                 } else {
//                     return res.redirect(`/pricing?shop=${trimShop}`);
//                 }
//             } else {
//                 // Create a new shop record
//                 await ShopifyCredential.create({
//                     shop: trimShop,
//                     accessToken,
//                     currencyCode,
                        // email,
                        // phone
//                 });

//                 return res.redirect(`/welcome?shop=${trimShop}`);
//             }
//         } catch (error) {
//             return handleErrorResponse(res, "Error processing shop installation", 500);
//         }
//     },
//     shopify.redirectToShopifyOrAppRoot()
// );

// app.use("/api/*", (req, res, next) => {
//     const baseUrl = req.originalUrl.split("?")[0]; // Strip query params

//     // Define route patterns (use placeholders like `:id` for dynamic segments)
//     const excludedRoutes = [
//         "/api/sub-scription/plan-confirmation",
//         "/api/webhooks/app_uninstalled",
//         "/api/webhooks/order-created",
//         "/api/products/get-single-products",
//         "/api/analytics/video-time",
//         "/api/analytics/reel-views",
//         "/api/analytics/cartcount",
//         "/api/analytics/impression",
//         "/api/play-list/website",
//         "/api/play-list/website-click-reel",
//         "/api/story-playlist/website-story",
//         "/api/story-playlist/website-story/click-record",
//         "/api/product-page-story/website-product-story",
//         "/api/product-page-story/website-click-record",
//         "/api/product-page-reels/website-reels",
//         "/api/product-page-reels/website-reels-click",
//         "/api/reel-pops/website-pop",
//         "/api/reel-pops/website-Pop-click"
//     ];

//     // Check if baseUrl matches any excluded route, including dynamic IDs
//     const isExcluded = excludedRoutes.some((route) => {
//         const regex = new RegExp(`^${route.replace(/:[^/]+/g, "[^/]+")}$`);
//         return regex.test(baseUrl);
//     });

//     if (isExcluded) {
//         return next(); // Skip authentication for these specific routes
//     }

//     // For all other routes, apply Shopify session validation
//     shopify.validateAuthenticatedSession()(req, res, next);
// });

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../assets/login.html"));
});

// app.use(express.static(path.join(__dirname, "../../client/build")));
app.use(express.static(path.join(__dirname, "..", "build")));

// api routes
app.use("/api", authRoute); // auth routes
app.use("/api/user", userRoute);
app.use("/api/reels-library", reelRoute); // reel routes
app.use("/api/products", productRoute); // product routes
app.use("/api/play-list", playListRoute); // playlist routes
app.use("/api/sub-scription", subScriptionRoute); // billing routes
app.use("/api/analytics", analyticsRoute); // dashboard or analytics routes
app.use("/api/customize-design", customizeRoute); // customize routes
app.use("/api/webhooks", webhookRouter); // webhook routes
app.use("/api/contact-us", contactUsRoute);
app.use("/api/story-playlist", storyPlaylistRoute);
app.use("/api/product-page-story", productPageStoryRoute);
app.use("/api/product-page-reels", productPageRoute);
app.use("/api/reel-pops", reelPopsRoute);
app.use("/api/quize", quizeroute);
app.use("/api/link", buttonLinkRoute);
app.use("/api/change-product-staus", productStatusRoute);
app.use("/api/reminder-subscription", reminderRoute);
app.use("/api/app-review", reminderRoute);

// Privacy Policy route
app.get("/privacy-policy", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "assets/privacy-policy.html"));
});

// app.use(shopify.cspHeaders());

// frontend
app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "build", "index.html"));
});

export { app };
