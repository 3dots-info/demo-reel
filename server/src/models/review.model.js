import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema(
    {
        name: {
            type: String,
            trim: true,
            required: true
        },
        rating: {
            type: Number,
            required: true
        },
        review: {
            type: String,
            trim: true,
            required: true
        }
    },
    { timestamps: true }
);

export const Review = mongoose.model("Review", reviewSchema);
