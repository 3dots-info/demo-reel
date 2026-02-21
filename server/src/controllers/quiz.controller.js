import { ButtonLink } from "../models/buttonLink.model.js";
import { Quiz } from "../models/quiz.model.js";
import { credential, handleErrorResponse, mongodbIdVerify } from "../utils/ApiError.js";
import { Reel } from "../models/reel.model.js";
import { REEL_DETAILS, REEL_DETAILS_CUSTOMIZE_DESIGN } from "../constant.js";
import { Customize } from "../models/customize.model.js";

const createQuiz = async (req, res) => {
    const { title, description, answers, interaction } = req.body;
    const reelId = req.params?.id;

    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    // Validate required quiz fields
    if (!title || !title.trim()) {
        return handleErrorResponse(res, "Quiz title is required", 400);
    }

    if (!description || !description.trim()) {
        return handleErrorResponse(res, "Quiz description is required", 400);
    }

    if (!Array.isArray(answers) || answers.length === 0) {
        return handleErrorResponse(res, "Quiz must have at least one answer", 400);
    }

    if (!interaction?.trim() || interaction?.trim() !== "quiz") {
        return handleErrorResponse(res, "Please select at least one interaction", 400);
    }

    try {
        for (const item of answers) {
            // Validate required fields for each answer
            if (!item.value || !item.value.trim()) {
                return handleErrorResponse(res, `Answer ${item.id} is missing a value`, 400);
            }
            if (!item.action || !item.action.trim()) {
                return handleErrorResponse(res, `Answer ${item.id} is missing an action`, 400);
            }

            if (item.action === "url" && !item.url?.trim()) {
                return handleErrorResponse(res, `Answer ${item.id} requires a valid URL`, 400);
            }

            if (["video", "product"].includes(item.action)) {
                if (!Array.isArray(item.selectedId) || item.selectedId.length === 0) {
                    return handleErrorResponse(
                        res,
                        `Answer ${item.id} (${item.action}) must have at least one selected value`,
                        400
                    );
                }
            }
        }

        // Create or update quiz in a single query
        const quizData = await Quiz.findOneAndUpdate(
            { reelId: reelId }, // Find by reelId
            { $set: { title, description, answers } }, // Update fields
            { new: true, upsert: true } // Return updated/new doc & create if not exist
        );

        // Delete from buttonlink if the same reelId exists**
        await ButtonLink.findOneAndDelete({ reelId });

        // update reel interaction settings
        await Reel.findByIdAndUpdate(
            { _id: reelId },
            {
                interaction,
                quizeId: quizData._id,
                productIds: []
            }
        );

        return res.status(200).json({ message: "Interaction set successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to set interaction", 500);
    }
};

const getQuizById = async (req, res) => {
    const { shop, path } = req.query;
    const reelId = req.params?.id;

    if (!shop?.trim()) return handleErrorResponse(res, "Shop query is required", 400);
    if (!path?.trim()) return handleErrorResponse(res, "Path query is required", 400);
    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        const normalizedPath = path.trim().toLowerCase();
        const shopName = shop.trim();

        // Playlist mapping
        const playlistTypes = {
            [REEL_DETAILS]: { field: "reelDetails", defaultData: REEL_DETAILS_CUSTOMIZE_DESIGN }
        };

        const playlistConfig = playlistTypes[normalizedPath];
        if (!playlistConfig) {
            return handleErrorResponse(res, "Invalid path value", 400);
        }

        // Fetch both DB records in parallel
        const [customizeData, quizRecord, shopCredential] = await Promise.all([
            Customize.findOne({ shopName }).lean(),
            Quiz.findOne({ reelId }).lean(),
            credential(shopName)
        ]);

        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Extract quiz configuration
        const quizeData = customizeData
            ? customizeData[playlistConfig.field][0]?.quize || playlistConfig.defaultData.quize
            : playlistConfig.defaultData.quize;

        // Cleanly fetch reel details for video-type answers
        const updatedAnswers = await Promise.all(
            (quizRecord?.answers || []).map(async (ans) => {
                if (
                    ans.action === "video" &&
                    Array.isArray(ans.selectedId) &&
                    ans.selectedId.length > 0
                ) {
                    try {
                        const reels = await Reel.find(
                            { _id: { $in: ans.selectedId } },
                            { reelTitle: 1, trimmedVideoUploadLink: 1, reelUploadLink: 1 }
                        ).lean();
                        return {
                            value: ans.value,
                            action: ans.action,
                            id: ans.id,
                            selectedId: reels || []
                        };
                    } catch (error) {
                        console.error(
                            `Error fetching reel details for ${ans.selectedId}:`,
                            error.message
                        );
                        return {
                            value: ans.value,
                            action: ans.action,
                            id: ans.id,
                            selectedId: []
                        };
                    }
                } else {
                    // For non-video actions, keep clean plain object
                    return {
                        value: ans.value,
                        action: ans.action,
                        id: ans.id,
                        selectedId: ans.selectedId || []
                    };
                }
            })
        );

        // Final cleaned quiz object
        const cleanedQuiz = quizRecord ? {
            _id: quizRecord?._id,
            reelId: quizRecord?.reelId,
            title: quizRecord?.title,
            description: quizRecord?.description,
            createdAt: quizRecord?.createdAt,
            updatedAt: quizRecord?.updatedAt,
            answers: updatedAnswers
        } : null;

        return res.status(200).json({
            message: "Quiz data fetched successfully",
            data: cleanedQuiz,
            quizeConfig: quizeData
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch quiz data", 500);
    }
};

export { createQuiz, getQuizById };
