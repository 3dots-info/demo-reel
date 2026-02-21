import mongoose, { Schema } from "mongoose";

const playlistSchema = new Schema(
    {
        playListType: {
            type: String,
            trim: true
        },
        playListName: {
            type: String,
            trim: true
        },
        shopName: {
            type: String,
            trim: true,
            index: true
        },
        videoDetails: {
            type: [Schema.Types.Mixed],
            default: [] // Empty array by default
        },
        displayOn: {
            type: [String],
            required: true
        },
        otherPage: {
            type: [String]
        },
        playlistWidgetId: {
            type: String,
            trim: true
        },
        isPublish: {
            type: Boolean,
            default: false
        },
        priority: {
            type: String,
            required: true
        },
        layout: {
            type: String
        },
        displayDevice: {
            type: String,
            trim: true,
            enum: ["Mobile", "Desktop", "Both"],
            default: "Both"
        },
        isFullVideoVisible: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

export const Playlist = mongoose.model("Playlist", playlistSchema);
