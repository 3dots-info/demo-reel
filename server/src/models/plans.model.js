import mongoose, { Schema } from "mongoose";

const SubscriptionSchema = new Schema(
    {
        shopName: {
            type: String,
            trim: true
        },
        name: {
            type: String,
            trim: true
        },
        price: {
            type: Number
        },
        annualPrice : {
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
        status: {
            type: String,
            trim: true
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
        text: {
            type: [String]
        },
        level: {
            type: Number
        }
    },
    { timestamps: true }
);

export const Plan = mongoose.model("Plan", SubscriptionSchema);
