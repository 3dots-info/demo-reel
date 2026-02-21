import mongoose, { Schema } from "mongoose";

const CustomizeSchema = new Schema(
    {
        shopName: {
            type: String,
            trim: true,
            index: true
        },
        reelPlaylist: {
            type: [Schema.Types.Mixed]
        },
        storyPlaylist: {
            type: [Schema.Types.Mixed]
        },
        productPage: {
            type: [Schema.Types.Mixed]
        },
        reelPops: {
            type: [Schema.Types.Mixed]
        },
        reelDetails: {
            type: [Schema.Types.Mixed]
        }
    },
    { timestamps: true }
);

export const Customize = mongoose.model("Customize", CustomizeSchema);
