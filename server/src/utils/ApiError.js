import mongoose from "mongoose";
import { ShopifyCredential } from "../models/credential.model.js";
import { Subscription } from "../models/subScription.model.js";

export function handleErrorResponse(res, errorMessage, statusCode) {
    if (res?.headersSent) {
        return;
    }

    const response = {
        success: false,
        message: errorMessage,
        statusCode: statusCode
    };
    return res?.status(statusCode).json(response);
}

// Find Shopify credential
export async function credential(shopName) {
    try {
        const shopifyCredential = await ShopifyCredential.findOne({
            shop: shopName?.trim()
        });

        if (!shopifyCredential) {
            return null;
        }
        return shopifyCredential;
    } catch (error) {
        return null;
    }
}

// Find Subscription Plan
export async function scription(shopName) {
    try {
        const subscriptionPlan = await Subscription.findOne({
            shopName: shopName?.trim(),
            status: "active"
        });

        if (!subscriptionPlan) {
            return null;
        }
        // Please activate your subscription plan
        return subscriptionPlan;
    } catch (error) {
        return null;
    }
}

// Verify Mongoose ObjectId
export function mongodbIdVerify(id) {
    return mongoose.Types.ObjectId.isValid(id);
}
