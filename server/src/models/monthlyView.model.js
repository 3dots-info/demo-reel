import mongoose, { Schema } from "mongoose";

const monthlyViewCountSchema = new Schema(
    {
        shopName: {
            type: String,
            trim: true,
            index: true
        },
        month: { type: String }, // format: "2025-05"
        viewCount: { type: Number, default: 0 },
        reminderViewEmailSent: { type: Boolean, default: false },
        finalViewEmailSent: { type: Boolean, default: false }
    },
    { timestamps: true }
);

export const MonthlyViewCount = mongoose.model("MonthlyViewCount", monthlyViewCountSchema);
