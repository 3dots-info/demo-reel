import mongoose from "mongoose";

const productStatusSchema = new mongoose.Schema(
    {
        shopName: {
            type: String,
            required: true,
            trim : true
        },
        reelStatus: {
            type: Boolean,
            default: true
        },
        storyStatus: {
            type: Boolean,
            default: true
        },
    },
    { timestamps: true }
)

export const ProductStatus = mongoose.model("ProductStatus", productStatusSchema)