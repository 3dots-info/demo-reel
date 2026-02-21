import mongoose, { Schema } from "mongoose";

const reelSchema = new Schema(
    {
        reelTitle: {
            type: String,
            trim: true
        },
        importFrom: {
            type: String,
            required: true,
            trim: true
        },
        reelStatus: {
            type: String,
            trim: true,
            default: "Active"
        },
        reelLink: {
            type: String,
            trim: true
        },
        reelUploadLink: {
            type: String,
            trim: true
        },
        shopName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        shopifyFileId: {
            type: String,
            trim: true
        },
        thumbnailUrl: {
            type: String,
            trim: true
        },
        thumbnailFileId: {
            type: String,
            trim: true
        },
        trimmedVideoUploadLink: {
            type: String,
            trim: true
        },
        trimmedVideoShopifyFileId: {
            type: String,
            trim: true
        },
        trialViews: {
            type: Number,
            default: 0
        },
        billingViews: {
            type: Number,
            default: 0
        },
        playlistView: {
            type: Number
        },
        storyView: {
            type: Number
        },
        productPageView: {
            type: Number
        },
        productPageStoryView: {
            type: Number
        },
        reelPopView: {
            type: Number
        },
        playlistaddToCart: {
            type: Number,
            default: 0
        },
        storyaddToCart: {
            type: Number,
            default: 0
        },
        productPageReeladdToCart: {
            type: Number,
            default: 0
        },
        productPageStoryaddToCart: {
            type: Number,
            default: 0
        },
        reelPopaddToCart: {
            type: Number,
            default: 0
        },

        playlistImpressions: {
            type: Number,
            default: 0
        },
        storyImpressions: {
            type: Number,
            default: 0
        },
        productPageReelImpressions: {
            type: Number,
            default: 0
        },
        productPageStoryImpressions: {
            type: Number,
            default: 0
        },
        reelPopImpressions: {
            type: Number,
            default: 0
        },
        totalRevenue: {
            type: Number,
            default: 0
        },
        startTime: {
            type: Number,
            default: 0
        },
        endTime: {
            type: Number,
            default: 0
        },
        productIds: [Number],
        buttonLinkId: {
            type: Schema.Types.ObjectId,
            ref: "buttonLink"
        },
        quizeId: {
            type: Schema.Types.ObjectId,
            ref: "quiz"
        },
        interaction: {
            type: String,
            default: "noAction"
        },
        dailyImpressions: [
            {
                _id: false,
                date: { type: String }, // Format: YYYY-MM-DD
                count: { type: Number, default: 0 }
            }
        ],
        dailyViews: [
            {
                _id: false,
                date: { type: String }, // Format: YYYY-MM-DD
                count: { type: Number, default: 0 }
            }
        ],
        fullVideoPosterUrl: {
            type: String,
            trim: true,
        },
        fullVideoPosterFileId: {
            type: String,
            trim: true,
        },
        trimVideoPosterUrl: {
            type: String,
            trim: true,
        },
        trimVideoPosterFileId: {
            type: String,
            trim: true,
        },
        creatorStatus: {
            type: String,
            default: "false"
        },
        creatorName: {
            type: String,
            trim: true
        },
        creatorProfileLink: {
            type: String,
            trim: true
        },
        creatorThumbnailUrl: {
            type: String,
            trim: true
        },
        creatorThumbnailFileId: {
            type: String,
            trim: true
        },
    },
    { timestamps: true } // CreatedAt and UpdatedAt in Date format
);

export const Reel = mongoose.model("Reel", reelSchema);
