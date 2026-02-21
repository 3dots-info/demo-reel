import mongoose, { Schema } from "mongoose";

const reminderSchema = new Schema(
    {
        shop: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        reminderDate: {
            type: String,
            required: true,
            trim: true
        },
        planType: {
            type: String,
            required: true,
            trim: true
        }
    },
    { timestamps: true }
);

export const Reminder = mongoose.model("Reminder", reminderSchema);
