import mongoose, { Schema } from "mongoose";

const ViewsTimeSchema = new Schema(
    {
        videoId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "Reel"
        }, // Reference to the Video ID
        shopName: {
            type: String,
            required: true,
            index: true
        },
        duration: {
            type: Number,
            required: true
        }, // Duration in seconds
        created: {
            type: Number,
            default: Math.floor(Date.now() / 1000),
            index: true
        } // Unix timestamp in seconds
    },

    { timestamps: true } // CreatedAt and UpdatedAt in Date format
);

export const Time = mongoose.model("Viewstime", ViewsTimeSchema);
