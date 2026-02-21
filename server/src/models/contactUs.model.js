import mongoose, { Schema } from "mongoose";

const contactUsSchema = new Schema(
    {
        name: {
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
        message: {
            type: String,
            required: true,
            trim: true
        },
        shopName: {
            type: String,
            required: true,
            trim: true
        }
    },
    { timestamps: true }
);

export const ContactUs = mongoose.model("ContactUs", contactUsSchema);
