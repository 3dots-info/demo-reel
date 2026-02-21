import mongoose, { Schema } from "mongoose";

const buttonLinkchema = new Schema(
    {
        heading: {
            type: String,
            trim: true
        },
        subHeading: {
            type: String,
            trim: true
        },
        reelId: {
            type: Schema.Types.ObjectId,
            ref: "Reel"
        },

        buttonText: {
            type: String,
            required: true,
            trim: true
        },
        buttonLink: {
            type: String,
            required: true,
            trim: true
        },
        openInNewTab: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

export const ButtonLink = mongoose.model("buttonLink", buttonLinkchema);
