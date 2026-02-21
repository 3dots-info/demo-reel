import mongoose, { Schema } from "mongoose";

const productPageStorySchema = new Schema(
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
        selectedStory: {
            type: Schema.Types.ObjectId,
            ref: "StoryPlaylist"
        }
    },
    { timestamps: true }
);

export const ProductPageStory = mongoose.model("ProductPageStory", productPageStorySchema);
