import { Subscription } from "../models/subScription.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";
import { ShopifyObject } from "../utils/Shopify.js";
import mongoose from "mongoose";
import { Reel } from "../models/reel.model.js";
import { cancelSubscriptionAndUpdate } from "../utils/SubScriptionHelper.js";
import { FREE_PLAN, NOTE_ATTRIBUTE_NAMES } from "../constant.js";
import { Analytics } from "../models/analytics.model.js";

// Register uninstalled Webhook Function
const registerWebhook = async (shop, accessToken) => {
    const shopify = ShopifyObject(shop, accessToken);

    try {
        // uninstalled
        const uninstallWebhook = await shopify.webhook.create({
            address: `${process.env.SHOPIFY_APP_URL}/api/webhooks/app_uninstalled`,
            topic: "app/uninstalled",
            format: "json"
        });

        // order-created
        const orderWebhook = await shopify.webhook.create({
            address: `${process.env.SHOPIFY_APP_URL}/api/webhooks/order-created`,
            topic: "orders/create",
            format: "json"
        });

        return true;
    } catch (error) {
        console.error("Failed to register webhook:", error);
        return false;
    }
};

// Uninstalled
const handleUninstallWebhook = async (req, res) => {
    try {
        const shop = req.headers["x-shopify-shop-domain"];

        // Retrieve the shop's access token from the database
        const credentials = await credential(shop);
        if (!credentials) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Retrieve the shop's subscription plan
        const subscription = await Subscription.findOne({
            shopName: credentials.shop
        });
        if (!subscription) {
            return handleErrorResponse(res, "Any subscription not found", 404);
        }

        // free plan webhook handle
        let result = { success: true };
        if (subscription.planType !== FREE_PLAN) {
            result = await cancelSubscriptionAndUpdate(credentials, subscription);
        }

        if (!result?.success) {
            return handleErrorResponse(
                res,
                "Failed to cancel subscription. Please try again later",
                500
            );
        }
        return res.status(200).json({ message: "Webhook processed successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Error handling uninstall webhook", 500);
    }
};

const orderWebhook = async (req, res) => {
    try {
        const orders = Array.isArray(req.body) ? req.body : [req.body];
        const shopName = req.headers["x-shopify-shop-domain"];

        if (!shopName?.trim()) {
            return handleErrorResponse(res, "Missing shop domain", 400);
        }
        
        for (const orderData of orders) {
            if (!orderData.id) {
                console.error("Order data not found for one of the entries");
                continue; // Skip invalid orders
            }

            // Find video-related note
            const videoNotes = orderData.note_attributes?.filter((attr) =>
                NOTE_ATTRIBUTE_NAMES.includes(attr.name)
            );

            if (!videoNotes || videoNotes?.length === 0) {
                console.error("No relevant note attributes found for order:", orderData.id);
                continue;
            }

            let videoDataList = [];
            for (const videoNote of videoNotes) {
                try {
                    const parsedData = JSON.parse(videoNote.value);
                    if (Array.isArray(parsedData)) {
                        videoDataList.push(...parsedData);
                    }
                } catch (error) {
                    console.error(`Failed to parse JSON for ${videoNote.name}`);
                }
            }

            if (videoDataList.length === 0) {
                continue; // Skip if no valid video data
            }

            // Group videos by product IDs
            const productToVideoMap = {};
            for (const videoData of videoDataList) {
                for (const productId of videoData.product_id) {
                    if (!productToVideoMap[productId]) {
                        productToVideoMap[productId] = [];
                    }
                    productToVideoMap[productId].push({
                        videoId: videoData.video_id,
                        type: videoNotes.find((n) => n.value.includes(videoData.video_id))?.name
                    });
                }
            }

            // Initialize Analytics Update
            const today = new Date();
            const todayStr = today.toISOString().split("T")[0];

            const analyticsUpdate = {
                playlistOrder: 0,
                playlistRevenue: 0,
                storyOrder: 0,
                storyRevenue: 0,
                productPageReelOrder: 0,
                productPageReelRevenue: 0,
                productPageStoryOrder: 0,
                productPageStoryRevenue: 0,
                reelPopOrder: 0,
                reelPopRevenue: 0
            };

            const bulkUpdates = [];
            const productRevenues = [];
            let hasPlaylistOrder = false;
            let hasStoriesOrder = false;
            let hasPPReelOrder = false;
            let hasPPStoriesOrder = false;
            let hasPopsOrder = false;

            // Process each product in the order
            for (const product of orderData.line_items) {
                const productId = product.product_id.toString();

                if (!productToVideoMap[productId]) {
                    continue; // Skip if no matching productId
                }

                const videoDetails = productToVideoMap[productId];
                if (!videoDetails) continue;

                // Calculate revenue for this product (including tax)
                const productPrice = parseFloat(product.price) || 0;
                const productTax =
                    parseFloat(
                        product.tax_lines?.reduce((sum, tax) => sum + parseFloat(tax.price || 0), 0)
                    ) || 0;

                const totalRevenue = productPrice * product.quantity;
                const revenuePerVideo = totalRevenue / videoDetails.length;
                const taxPerVideo = productTax / videoDetails.length;

                const existingProduct = productRevenues.find((p) => p?.productId === productId);

                if (existingProduct) {
                    // Update the existing revenue instead of creating a new entry
                    existingProduct.revenue += Number((totalRevenue + productTax).toFixed(0));
                } else {
                    // If productId does not exist, create a new entry
                    productRevenues.push({
                        productId,
                        revenue: Number((totalRevenue + productTax).toFixed(0))
                    });
                }

                for (const { videoId, type } of videoDetails) {
                    if (!mongoose.Types.ObjectId.isValid(videoId)) continue;

                    bulkUpdates.push({
                        updateOne: {
                            filter: { _id: videoId },
                            update: {
                                $inc: {
                                    totalRevenue: Number((revenuePerVideo + taxPerVideo).toFixed(2))
                                }
                            }
                        }
                    });

                    // set flag if order contains is match
                    if (type === "VV_Playlist") {
                        hasPlaylistOrder = true;
                    } else if (type === "VV_Stories") {
                        hasStoriesOrder = true;
                    } else if (type === "VV_PPReels") {
                        hasPPReelOrder = true;
                    } else if (type === "VV_PPStories") {
                        hasPPStoriesOrder = true;
                    } else if (type === "VV_ReelPops") {
                        hasPopsOrder = true;
                    }

                    // Update Analytics Based on Order Type
                    switch (type) {
                        case "VV_Playlist":
                            analyticsUpdate.playlistRevenue = parseFloat(
                                (
                                    analyticsUpdate.playlistRevenue +
                                    revenuePerVideo +
                                    taxPerVideo
                                ).toFixed(2)
                            );
                            break;
                        case "VV_Stories":
                            analyticsUpdate.storyRevenue = parseFloat(
                                (
                                    analyticsUpdate.storyRevenue +
                                    revenuePerVideo +
                                    taxPerVideo
                                ).toFixed(2)
                            );
                            break;
                        case "VV_PPReels":
                            analyticsUpdate.productPageReelRevenue = parseFloat(
                                (
                                    analyticsUpdate.productPageReelRevenue +
                                    revenuePerVideo +
                                    taxPerVideo
                                ).toFixed(2)
                            );
                            break;
                        case "VV_PPStories":
                            analyticsUpdate.productPageStoryRevenue = parseFloat(
                                (
                                    analyticsUpdate.productPageStoryRevenue +
                                    revenuePerVideo +
                                    taxPerVideo
                                ).toFixed(2)
                            );
                            break;
                        case "VV_ReelPops":
                            analyticsUpdate.reelPopRevenue = parseFloat(
                                (
                                    analyticsUpdate.reelPopRevenue +
                                    revenuePerVideo +
                                    taxPerVideo
                                ).toFixed(2)
                            );
                            break;
                        default:
                            break;
                    }
                }
            }

            // update base on orders
            if (hasPlaylistOrder) {
                analyticsUpdate.playlistOrder += 1;
            }
            if (hasStoriesOrder) {
                // Change from else if to if
                analyticsUpdate.storyOrder += 1;
            }
            if (hasPPReelOrder) {
                analyticsUpdate.productPageReelOrder += 1;
            }
            if (hasPPStoriesOrder) {
                analyticsUpdate.productPageStoryOrder += 1;
            }
            if (hasPopsOrder) {
                analyticsUpdate.reelPopOrder += 1;
            }

            // Execute Bulk Video Updates
            if (bulkUpdates.length > 0) {
                await Reel.bulkWrite(bulkUpdates);
            }

            // Update Analytics in Database
            await Analytics.updateOne(
                { shop: shopName },
                { $inc: analyticsUpdate },
                { upsert: true }
            );

            const analytics = await Analytics.findOne({ shop: shopName }).select("dailyRevenue");

            // Update Daily Revenue
            const dailyEntry = analytics?.dailyRevenue?.find((entry) => {
                const entryDateStr = new Date(entry.date).toISOString().split("T")[0]; // Extract YYYY-MM-DD
                return entryDateStr === todayStr;
            });

            const updatedProductRevenues = [];

            if (dailyEntry) {
                // Update existing product revenues
                productRevenues.forEach((newProduct) => {
                    let existingProduct = dailyEntry.productRevenues.find(
                        (p) => p.productId === newProduct.productId
                    );

                    if (existingProduct) {
                        // Ensure revenue field exists before adding
                        existingProduct.revenue =
                            (existingProduct.revenue || 0) + newProduct.revenue; // Merge revenue

                        // Ensure addToCartCount is also updated if present in newProduct
                        if (newProduct.addToCartCount) {
                            existingProduct.addToCartCount =
                                (existingProduct.addToCartCount || 0) + newProduct.addToCartCount;
                        }
                    } else {
                        // Add new product entry ensuring both revenue and addToCartCount exist
                        dailyEntry.productRevenues.push({
                            productId: newProduct.productId,
                            revenue: newProduct.revenue || 0,
                            addToCartCount: newProduct.addToCartCount || 0
                        });
                    }
                });

                updatedProductRevenues.push(...dailyEntry.productRevenues);

                // Update existing daily entry
                await Analytics.updateOne(
                    {
                        shop: shopName,
                        "dailyRevenue.date": {
                            $gte: new Date(todayStr),
                            $lt: new Date(new Date(todayStr).setDate(today.getDate() + 1))
                        }
                    },
                    {
                        $set: {
                            "dailyRevenue.$.productRevenues": updatedProductRevenues
                        },
                        $inc: {
                            "dailyRevenue.$.playlistRevenue": analyticsUpdate.playlistRevenue,
                            "dailyRevenue.$.storyRevenue": analyticsUpdate.storyRevenue,
                            "dailyRevenue.$.productPageReelRevenue":
                                analyticsUpdate.productPageReelRevenue,
                            "dailyRevenue.$.productPageStoryRevenue":
                                analyticsUpdate.productPageStoryRevenue,
                            "dailyRevenue.$.reelPopRevenue": analyticsUpdate.reelPopRevenue
                        }
                    }
                );
            } else {
                // Create new daily entry
                await Analytics.updateOne(
                    { shop: shopName },
                    {
                        $push: {
                            dailyRevenue: {
                                date: today,
                                playlistRevenue: analyticsUpdate.playlistRevenue,
                                storyRevenue: analyticsUpdate.storyRevenue,
                                productPageReelRevenue: analyticsUpdate.productPageReelRevenue,
                                productPageStoryRevenue: analyticsUpdate.productPageStoryRevenue,
                                reelPopRevenue: analyticsUpdate.reelPopRevenue,
                                productRevenues
                            }
                        }
                    }
                );
            }

            const todayDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
            // Increment order count if today's entry exists
            await Analytics.updateOne(
                { shop: shopName, "dailyOrders.date": todayDate },
                { $inc: { "dailyOrders.$.count": 1 } }
            );

            // If today's entry does not exist, add it
            await Analytics.updateOne(
                { shop: shopName, "dailyOrders.date": { $ne: todayDate } },
                { $push: { dailyOrders: { date: todayDate, count: 1 } } }
            );
        }

        return res.status(200).json({ message: "Revenue processed successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Error processing order webhook", 500);
    }
};

const dataRequestWebhook = async (req, res) => {
    return res.status(200).json({ message: "Received customers/data_request webhook" });
};

const customerRedactWebhook = async (req, res) => {
    return res.status(200).json({ message: "Received customers/redact webhook" });
};

const shopRedactWebhook = async (req, res) => {
    return res.status(200).json({ message: "Received shop/redact webhook" });
};

export {
    handleUninstallWebhook,
    orderWebhook,
    registerWebhook,
    dataRequestWebhook,
    customerRedactWebhook,
    shopRedactWebhook
};
