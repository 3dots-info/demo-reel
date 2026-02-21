import mongoose, { Schema } from "mongoose";

const reelPopsSchema = new Schema(
    {
        shop: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        displayOn: {
            type: [String],
            required: true
        },
        otherPage: {
            type: [String],
        },
        priority: {
            type: String,
            required: true
        },
        isPublish: {
            type: Boolean,
            default: false
        },
        selectedReels: {
            type: [Schema.Types.Mixed],
            default: []
        },
        popsWidgetId: {
            type: String,
            trim: true
        },
        productPage: {
            playlist: {
                type: String
                // default: 'specificProduct'
            },
            selectProductId: {
                type: [Schema.Types.Mixed]
            },
            selectCollectionId: {
                type: [Schema.Types.Mixed]
            }
        },
        collectionPage: {
            collection: {
                type: String
                // default:'specificCollection'
            },
            selectCollectionId: {
                type: [Schema.Types.Mixed]
            }
        },
        displayDevice: {
            type: String,
            trim: true,
            enum: ["Mobile", "Desktop", "Both"],
            default: "Both"
        },
         isFullVideoVisible: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

export const ReelPops = mongoose.model("ReelPops", reelPopsSchema);
