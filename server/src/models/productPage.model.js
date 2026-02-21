import mongoose, { Schema } from "mongoose";

const productPageSchema = new Schema(
    {
        shop: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        productId: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        selectedReels: {
            type: [Schema.Types.Mixed],
            default: []
        }
    },
    { timestamps: true }
);

export const ProductPageReels = mongoose.model("ProductPageReels", productPageSchema);
