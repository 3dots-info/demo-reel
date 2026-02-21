import mongoose, { Schema } from "mongoose";

const analyticsSchema = new Schema({
    shop: {
        type: String,
        required: true,
        index: true
    },
    playlistOrder: {
        type: Number,
        default: 0
    },
    playlistRevenue: {
        type: Number,
        default: 0
    },
    storyOrder: {
        type: Number,
        default: 0
    },
    storyRevenue: {
        type: Number,
        default: 0
    },
    productPageReelOrder: {
        type: Number,
        default: 0
    },
    productPageReelRevenue: {
        type: Number,
        default: 0
    },
    productPageStoryOrder: {
        type: Number,
        default: 0
    },
    productPageStoryRevenue: {
        type: Number,
        default: 0
    },
    reelPopOrder: {
        type: Number,
        default: 0
    },
    reelPopRevenue: {
        type: Number,
        default: 0
    },
    dailyRevenue: [
        {
            _id: false,
            date: {
                type: Date,
                required: true,
                index: true
            },
            playlistRevenue: {
                type: Number,
                default: 0
            },
            storyRevenue: {
                type: Number,
                default: 0
            },
            productPageReelRevenue: {
                type: Number,
                default: 0
            },
            productPageStoryRevenue: {
                type: Number,
                default: 0
            },
            reelPopRevenue: {
                type: Number,
                default: 0
            },
            productRevenues: [
                {
                    _id: false,
                    productId: String,
                    revenue: Number,
                    addToCartCount: { type: Number, default: 0 }
                }
            ]
        }
    ],
    dailyOrders: [
        {
            _id: false,
            date: { type: String }, // Format: YYYY-MM-DD
            count: { type: Number, default: 0 }
        }
    ]
});

export const Analytics = mongoose.model("Analytics", analyticsSchema);
