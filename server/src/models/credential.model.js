import mongoose, { Schema } from "mongoose";

const shopifyCredentialsSchema = new Schema(
    {
        shop: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true
        },
        accessToken: {
            type: String,
            required: true,
            trim: true
        },
        currencyCode: {
            type: String
        },
        email: {
            type: String,
            trim: true
        },
        phone: {
            type: String,
            trim: true
        }
    },
    { timestamps: true }
);

export const ShopifyCredential = mongoose.model("ShopifyCredential", shopifyCredentialsSchema);
