import mongoose, { Schema } from "mongoose";

const StoryPlaylistSchema = new Schema(
    {
        shopName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        displayOn: {
            type: [String],
            required: true
        },
        otherPage: {
            type: [String]
        },
        priority: {
            type: String,
            required: true
        },

        isPublish: {
            type: Boolean,
            default: false
        },
        stories: {
            type: Array
        },
        storyWidgetId: {
            type: String,
            trim: true
        },
        displayDevice: {
            type: String,
            trim: true,
            enum: ["Mobile", "Desktop", "Both"],
            default: "Both"
        }
    },
    { timestamps: true }
);

export const StoryPlaylist = mongoose.model("StoryPlaylist", StoryPlaylistSchema);
