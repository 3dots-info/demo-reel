import queryString from "query-string";
import { ShopifyCredential } from "../models/credential.model.js";
import { handleErrorResponse } from "../utils/ApiError.js";
import { registerWebhook } from "./webhook.controller.js";
import { Subscription } from "../models/subScription.model.js";
import { User } from "../models/userInfo.model.js";
import { FREE_PLAN } from "../constant.js";
import { Plan } from "../models/plans.model.js";

const initiateAuth = async (req, res) => {
    let shop;
    //Check Shop Exist or Not
    if (req.method == "GET") {
        shop = req.query.shop;
    } else {
        shop = req.body.shop;
    }

    // Validate the shop parameter
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Missing shop parameter", 404);
    }

    const state = "randomstate85"; // Generate a unique state for security
    const redirectUri = `${process.env.SHOPIFY_APP_URL}/api/auth/callback`;

    try {
        // Check if the shop already exists in the database
        const shopExists = await ShopifyCredential.findOne({ shop: shop?.trim() });

        if (shopExists) {
            // If the shop exists, this is a returning user. Initiate token renewal.
            const installUrl = `https://${shop?.trim()}/admin/oauth/authorize?${queryString.stringify(
                {
                    client_id: process.env.SHOPIFY_API_KEY,
                    scope: process.env.SHOPIFY_API_SCOPES,
                    redirect_uri: redirectUri,
                    state
                }
            )}`;

            return res.redirect(installUrl);
        } else {
            // If the shop doesn't exist, this is the first time setup.
            const installUrl = `https://${shop?.trim()}/admin/oauth/authorize?${queryString.stringify(
                {
                    client_id: process.env.SHOPIFY_API_KEY,
                    scope: process.env.SHOPIFY_API_SCOPES,
                    redirect_uri: redirectUri,
                    state
                }
            )}`;

            return res.redirect(installUrl);
        }
    } catch (error) {
        return handleErrorResponse(res, "Failed to auth process", 500);
    }
};

const handleAuthCallback = async (req, res) => {
    const { shop, code, state } = req.query;

    // Validate query parameters
    if (!shop?.trim() || !code?.trim() || !state?.trim()) {
        return handleErrorResponse(res, "Missing required query parameters", 400);
    }

    const trimShop = shop.trim();
    try {
        // Fetch the access token
        const tokenResponse = await fetch(`https://${trimShop}/admin/oauth/access_token`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                client_id: process.env.SHOPIFY_API_KEY,
                client_secret: process.env.SHOPIFY_API_SECRET,
                code
            })
        });

        const { access_token } = await tokenResponse.json();

        if (!access_token) {
            return handleErrorResponse(res, "Failed to get access token", 401);
        }

        // Fetch shop information
        const shopResponse = await fetch(`https://${trimShop}/admin/api/2025-10/shop.json`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": access_token
            }
        });

        const shopData = await shopResponse.json();
        const currencyCode = shopData.shop?.currency;
        const email = shopData?.shop?.email;
        const phone = shopData?.shop?.phone;

        if (!currencyCode) {
            return handleErrorResponse(res, "Failed to fetch country code from shop data", 400);
        }

        // Register the webhook
        const webhookRegistered = await registerWebhook(trimShop, access_token);
        if (!webhookRegistered) {
            console.error("Failed to register webhook");
        }

        // check shop exists or not and subsctiption status
        const isShopExist = await ShopifyCredential.findOne({ shop: trimShop });
        const subscriptionStatus = await Subscription.findOne({ shopName: trimShop }).select(
            "status planType"
        );
        const isWelcome = await User.findOne({ storeUrl: trimShop });

        // fetch plan data
        const plan = await Plan.findOne({ planType: FREE_PLAN });
        if (!plan) {
            return handleErrorResponse(res, "Plan not found", 404);
        }

        // default free plan active
        if (!subscriptionStatus || subscriptionStatus?.planType === FREE_PLAN) {
            const nowUnix = Math.floor(Date.now() / 1000);

            // update or create record
            await Subscription.findOneAndUpdate(
                { shopName: trimShop },
                {
                    planType: plan.planType,
                    price: plan.price,
                    status: "active",
                    videoLimit: plan.videoLimit,
                    viewLimit: plan.viewLimit,
                    analytics: false,
                    planTimestamps: new Date(),
                    trial_days: 0,
                    chargeId: "",
                    usageChargeId: "",
                    trialEndDate: 0,
                    subscriptionEndDate: nowUnix + 30 * 24 * 60 * 60 // current + 30 days
                },
                { upsert: true }
            );
        }

        if (!isShopExist) {
            // create a new record
            await ShopifyCredential.create({
                shop: trimShop,
                accessToken: access_token,
                currencyCode,
                email,
                phone
            });

            return res.redirect(`/welcome?shop=${trimShop}`);
        } else if (!isWelcome) {
            await ShopifyCredential.findOneAndUpdate(
                { shop: trimShop },
                { accessToken: access_token, currencyCode, email, phone }
            );

            return res.redirect(`/welcome?shop=${trimShop}`);
        } else if (subscriptionStatus && subscriptionStatus.status === "active") {
            // dashboard page return
            await ShopifyCredential.findOneAndUpdate(
                { shop: trimShop },
                { accessToken: access_token, currencyCode, email, phone }
            );

            return res.redirect(`/dashboard?shop=${trimShop}`);
        } else {
            // pricing page return
            await ShopifyCredential.findOneAndUpdate(
                { shop: trimShop },
                { accessToken: access_token, currencyCode, email, phone }
            );

            return res.redirect(`/pricing?shop=${trimShop}`);
        }
    } catch (error) {
        return handleErrorResponse(res, "Error during OAuth callback", 500);
    }
};

export { initiateAuth, handleAuthCallback };
