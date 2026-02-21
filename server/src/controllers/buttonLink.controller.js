import { ButtonLink } from "../models/buttonLink.model.js";
import { Quiz } from "../models/quiz.model.js";
import { handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { Reel } from "../models/reel.model.js";

// Create a new button link
const createButtonLink = async (req, res) => {
    const { heading, subHeading, buttonText, buttonLink, openInNewTab, interaction } = req.body;
    const reelId = req.params?.id;

    // Validate required fields
    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    if (!buttonText?.trim() || !buttonLink?.trim()) {
        return handleErrorResponse(res, "Please enter button values", 400);
    }

    if (openInNewTab !== undefined && typeof openInNewTab !== "boolean") {
        return handleErrorResponse(res, "Invalid format for openInNewTab", 400);
    }

    if (!interaction?.trim() || interaction?.trim() !== "buttonLink") {
        return handleErrorResponse(res, "Please select at least one interaction", 400);
    }

    try {
        // Get reel and shopName
        const reelData = await Reel.findById(reelId, "shopName");
        if (!reelData) {
            return handleErrorResponse(res, "Reel not found", 404);
        }

        // Active subscription check
        const subscriptionActive = await scription(reelData.shopName);
        if (!subscriptionActive) {
            return handleErrorResponse(res, "Please activate your subscription plan", 403);
        }

        // Upsert: Create or update button link
        const buttonLinkData = await ButtonLink.findOneAndUpdate(
            { reelId },
            {
                heading: heading?.trim() || "",
                subHeading: subHeading?.trim() || "",
                buttonText,
                buttonLink,
                openInNewTab: openInNewTab ?? false
            },
            { upsert: true, new: true }
        );

        // Delete existing quiz (if any) for the reelId
        await Quiz.findOneAndDelete({ reelId });

        // update reel interaction settings
        await Reel.findByIdAndUpdate(
            { _id: reelId },
            {
                interaction,
                buttonLinkId: buttonLinkData._id,
                productIds: []
            }
        );

        return res.status(201).json({
            message: "Interaction set successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to set interaction", 500);
    }
};

// Get all button links
const getButtonLinkByReelId = async (req, res) => {
    const reelId = req.params?.id;

    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // Find the button link record by reelId
        const buttonLink = await ButtonLink.findOne({ reelId });

        // if (!buttonLink) {
        //     return handleErrorResponse(res, "Record not found", 404);
        // }

        return res.status(200).json({ message: "Record fetched successfully", data: buttonLink });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch record data", 500);
    }
};

export { createButtonLink, getButtonLinkByReelId };
