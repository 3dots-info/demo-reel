import mongoose, { Schema } from "mongoose";

const quizSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            trim: true,
            trim: true
        },
        reelId: {
            type: Schema.Types.ObjectId,
            ref: "Reel"
        },
        answers: [
            {
                _id: false,
                value: {
                    type: String,
                    required: true,
                    trim: true
                },
                action: {
                    type: String,
                    required: true,
                    trim: true
                },
                id: {
                    type: String,
                    trim: true
                },
                selectedId: {
                    type: [String]
                },
                url: {
                    type: String,
                    trim: true
                }
            }
        ]
    },
    { timestamps: true }
);

export const Quiz = mongoose.model("Quiz", quizSchema);
