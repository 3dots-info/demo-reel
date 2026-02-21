import mongoose, { Schema } from "mongoose";

const SubscriptionSchema = new Schema(
    {
        shopName: {
            type: String,
            trim: true,
            index: true
        },
        name: {
            type: String,
            trim: true
        },
        price: {
            type: Number
        },
        trial_days: {
            type: Number,
            default: 7
        },
        recurring_days: {
            type: Number,
            default: 30
        },
        planType: {
            type: String
        },
        chargeId: {
            type: String,
            trim: true
        },
        usageChargeId: {
            type: String,
            trim: true
        },
        status: {
            type: String,
            trim: true
        },
        trialEndDate: {
            type: Number,
            default: Date.now()
        },
        subscriptionEndDate: {
            type: Number
        },
        videoLimit: {
            type: Number
        },
        viewLimit: {
            type: Number
        },
        analytics: {
            type: Boolean,
            default: false
        },
        additionalViewCost: {
            type: Number
        },
        additionalCharges: {
            type: Number
        },
        text: {
            type: String
        },
        planTimestamps: {
            type: Number
        },
        totalInvestment: { type: Number, default: 0 },
        interval: { type: String, enum: ["ANNUAL", "EVERY_30_DAYS"] }
    },
    { timestamps: true }
);

export const Subscription = mongoose.model("Subscription", SubscriptionSchema);
