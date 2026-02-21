import fs from "fs-extra";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import {
    generateRandomId,
    generateUniqueTitleName,
    generateRandomNumericId
} from "../utils/PlaylistHelper.js";
import { deleteFileFromShopify, uploadThumbnailToShopify } from "../utils/ReelApiValidation.js";
import { ShopifyCredential } from "../models/credential.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import {
    fetchReelProductDetails,
    validateFiles,
    validateStoryRequest
} from "../utils/ReelPops&StoryHelper.js";
import { ProductPageStory } from "../models/productPageStory.model.js";
import { Customize } from "../models/customize.model.js";
import {
    FREE_PLAN,
    FREE_PLAN_MIN_LIMIT,
    REEL_DETAILS_CUSTOMIZE_DESIGN,
    STORY_CUSTOMIZE_DESIGN
} from "../constant.js";
import { Reel } from "../models/reel.model.js";
import { ButtonLink } from "../models/buttonLink.model.js";
import { Quiz } from "../models/quiz.model.js";
import { ShopifyObject } from "../utils/Shopify.js";
import { Plan } from "../models/plans.model.js";
import { checkMonthlyViewLimit } from "../utils/WebsiteHelper.js";

const createStoryPlaylist = async (req, res) => {
    const { shop } = req.query;
    const { title, displayOn, otherPage, priority, stories, displayDevice } = req.body;

    try {
        // Validate required fields
        const parsedStories = typeof stories === "string" ? JSON.parse(stories) : stories;

        const errorMessage = validateStoryRequest(
            shop,
            title,
            priority,
            displayDevice,
            displayOn,
            otherPage,
            parsedStories
        );
        if (errorMessage?.trim()) {
            return handleErrorResponse(res, errorMessage, 400);
        }

        // Check if the shop exists
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;

        // Check subscription status
        const subscription = await scription(shop);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Check upload limit
        const uploadedStoryCount = await StoryPlaylist.countDocuments({
            shopName: shop
        });

        if (subscription.planType === FREE_PLAN && uploadedStoryCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create 1 story with the ${subscription.planType}.`,
                400
            );
        }

        // validate the image size and image format
        const fileErrorMessage = validateFiles(req);
        if (fileErrorMessage?.trim()) {
            return handleErrorResponse(res, fileErrorMessage, 400);
        }

        // Upload image in Parallel
        const updatedStories = await Promise.all(
            parsedStories.map(async (story, index) => {
                const storyThumbnail = req.files?.[`stories[${index}][thumbnail]`]?.[0];

                let storyThumbnailData = null;

                if (storyThumbnail) {
                    storyThumbnailData = await uploadThumbnailToShopify(
                        shop.trim(),
                        accessToken,
                        storyThumbnail,
                        res
                    );

                    if (!storyThumbnailData) {
                        throw new Error("Failed to upload new cover image");
                    }
                }

                return {
                    ...story,
                    id: generateRandomNumericId(),
                    coverImage: storyThumbnailData?.thumbnailUrl,
                    coverImageFileId: storyThumbnailData?.fileId
                };
            })
        );

        // Create a new story playlist
        await StoryPlaylist.create({
            shopName: shop,
            title,
            displayOn,
            otherPage,
            priority,
            stories: updatedStories,
            storyWidgetId: generateRandomId(),
            displayDevice,
            isPublish: !uploadedStoryCount ? true : false
        });

        return res.status(201).json({ message: "Story playlist created successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to create story playlist", 500);
    } finally {
        // Clean up uploaded files
        if (req.files) {
            Object.keys(req.files).forEach((key) => {
                req.files[key].forEach((file) => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            });
        }
    }
};

// Get all Story Playlists
const getAllStoryPlaylists = async (req, res) => {
    try {
        const { shopName } = req.params;
        const { page, limit, displayPage, status, search = "" } = req.query;

        // Validate required fields
        if (!shopName || shopName === ":shopName") {
            return handleErrorResponse(res, "Shop is required", 400);
        }

        let query = { shopName: shopName.trim() };

        // Apply filters based on provided fields
        if (displayPage && displayPage?.trim().toLowerCase() !== "all") {
            query.displayOn = { $elemMatch: { $eq: displayPage?.trim() } };
        }

        if (search && search?.trim() !== "") {
            query.title = { $regex: search.trim(), $options: "i" }; // case-insensitive search
        }
        
        if (status?.trim()) {
            if (status.trim().toLowerCase() === "published") {
                query.isPublish = true;
            } else if (status.trim().toLowerCase() === "draft") {
                query.isPublish = false;
            }
        }

        // Pagination
        const itemsPerPage = parseInt(limit, 10) || 10;
        const currentPage = parseInt(page, 10) || 1;
        const skip = (currentPage - 1) * itemsPerPage;

        // Fetch playlists with pagination
        const storyPlaylistData = await StoryPlaylist.find(query)
            .select(" -createdAt -updatedAt -__v")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(itemsPerPage);

        // Get total count and calculate total pages
        const totalCount = await StoryPlaylist.countDocuments(query);
        const totalPages = Math.ceil(totalCount / itemsPerPage);

        // Return response with data and pagination details
        return res.status(200).json({
            message: "Data fetched successfully",
            data: storyPlaylistData,
            pagination: {
                totalRecords: totalCount,
                totalPages,
                currentPage,
                itemsPerPage
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch story playlist record", 500);
    }
};

// Get a single Story Playlist by ID
const getStoryPlaylistById = async (req, res) => {
    const { id } = req.params;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        const playlist = await StoryPlaylist.findById(id);
        if (!playlist) {
            return handleErrorResponse(res, "Story Playlist not found", 404);
        }

        const shopCredential = await credential(playlist.shopName);
        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Map through each story and ensure selectedReels are populated with data
        const updatedStories = await Promise.all(
            playlist.stories.map(async (story) => {
                const populatedReels = await Promise.all(
                    story.selectedReels.map(async (reelId) => {
                        // Ensure reelId is a valid ObjectId
                        if (!mongodbIdVerify(reelId)) {
                            return null; // If invalid, return null
                        }

                        // Fetch the reel record by ID
                        const reel = await Reel.findById(reelId).select(
                            "reelTitle trimmedVideoUploadLink reelUploadLink"
                        );

                        return reel ? reel.toObject() : null; // Return the reel data or null if not found
                    })
                );

                return {
                    ...story, // Directly spread the story object without toObject()
                    selectedReels: populatedReels.filter((reel) => reel !== null) // Remove nulls
                };
            })
        );

        return res.status(200).json({
            message: "Story playlist fetched successfully",
            data: {
                ...playlist.toObject(), // Convert playlist to plain object
                stories: updatedStories // Include updated stories with populated reels
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch story playlist", 500);
    }
};

const updateStoryPlaylist = async (req, res) => {
    const { shop } = req.query;
    const { id } = req.params;
    const { title, displayOn, otherPage, priority, displayDevice, stories } = req.body;

    try {
        // Validate required fields
        if (!mongodbIdVerify(id)) {
            return handleErrorResponse(res, "Invalid ObjectId", 400);
        }

        const parsedStories = typeof stories === "string" ? JSON.parse(stories) : stories;

        const errorMessage = validateStoryRequest(
            shop,
            title,
            priority,
            displayDevice,
            displayOn,
            otherPage,
            parsedStories
        );
        if (errorMessage?.trim()) {
            return handleErrorResponse(res, errorMessage, 400);
        }

        const existingPlaylist = await StoryPlaylist.findById(id);
        if (!existingPlaylist) {
            return handleErrorResponse(res, "Record not found", 404);
        }

        // Check if the shop exists
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return res.status(404).json({ message: "Shop not found." });
        }

        const { accessToken } = shopifyCredential;

        const subscription = await scription(shop);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // validate the image size and image format
        const fileErrorMessage = validateFiles(req);
        if (fileErrorMessage?.trim()) {
            return handleErrorResponse(res, fileErrorMessage, 400);
        }

        // get coverImageFileId
        let existingFileIds = existingPlaylist.stories
            .map((story) => story.coverImageFileId)
            .filter(Boolean);

        let newFileIds = [];

        const updatedStories = await Promise.all(
            parsedStories.map(async (story, index) => {
                const storyThumbnail = req.files?.[`stories[${index}][thumbnail]`]?.[0];

                let storyThumbnailData = null;

                if (storyThumbnail) {
                    storyThumbnailData = await uploadThumbnailToShopify(
                        shop.trim(),
                        accessToken,
                        storyThumbnail,
                        res
                    );
                    if (storyThumbnailData) {
                        newFileIds.push(storyThumbnailData.fileId);
                    }
                } else if (story.coverImageFileId) {
                    newFileIds.push(story.coverImageFileId);
                }

                return {
                    ...story,
                    id: story.id || generateRandomNumericId(),
                    coverImage: storyThumbnailData?.thumbnailUrl || story.coverImage,
                    coverImageFileId: storyThumbnailData?.fileId || story.coverImageFileId
                };
            })
        );

        let filesToDelete = existingFileIds.filter((fileId) => !newFileIds.includes(fileId));

        for (const fileId of filesToDelete) {
            const isFileIdInUse = await StoryPlaylist.exists({
                "stories.coverImageFileId": fileId,
                _id: { $ne: existingPlaylist._id }
            });

            if (!isFileIdInUse) {
                await deleteFileFromShopify(shop.trim(), accessToken, fileId);
            }
        }

        existingPlaylist.title = title;
        existingPlaylist.displayOn = displayOn || [];
        existingPlaylist.otherPage = otherPage || [];
        existingPlaylist.priority = priority;
        existingPlaylist.stories = updatedStories;
        existingPlaylist.displayDevice = displayDevice || "Both";

        await existingPlaylist.save();

        return res.status(200).json({ message: "Story playlist updated successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update story playlist", 500);
    } finally {
        // Cleanup temporary uploaded files
        if (req.files) {
            Object.keys(req.files).forEach((key) => {
                req.files[key].forEach((file) => {
                    if (fs.existsSync(file.path)) {
                        fs.unlinkSync(file.path);
                    }
                });
            });
        }
    }
};

// Delete a Story Playlist
const deleteStoryPlaylist = async (req, res) => {
    const { shop } = req.query;
    const { ids } = req.body;

    // Validate inputs
    if (!Array.isArray(ids) || ids.length === 0) {
        return handleErrorResponse(res, "Please select at least one record", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    try {
        // Fetch shop credentials
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        const { accessToken } = shopifyCredential;

        // Fetch playlists by IDs
        const playlists = await StoryPlaylist.find({ _id: { $in: ids } });

        if (playlists.length === 0) {
            return handleErrorResponse(res, "No matching playlist found", 404);
        }

        // Initialize result tracking
        const deletionResults = {
            deletedPlaylists: [],
            failedPlaylists: [],
            failedFiles: []
        };

        for (const playlist of playlists) {
            try {
                for (const storyItem of playlist.stories) {
                    const { coverImageFileId } = storyItem;

                    // Check for duplicate Shopify file IDs across all playlists
                    const duplicateFileId = await StoryPlaylist.exists({
                        "stories.coverImageFileId": coverImageFileId,
                        _id: { $ne: playlist._id }
                    });

                    // Delete the file if no duplicates are found
                    if (coverImageFileId && !duplicateFileId) {
                        const deleteResult = await deleteFileFromShopify(
                            shop,
                            accessToken,
                            coverImageFileId
                        );

                        if (!deleteResult) {
                            deletionResults.failedFiles.push({
                                playlistId: playlist._id,
                                fileId: coverImageFileId
                            });
                            continue;
                        }
                    }
                }

                // Delete the playlist from the database
                await StoryPlaylist.findOneAndDelete(playlist._id);

                // remove product page story
                await ProductPageStory.findOneAndDelete({ selectedStory: playlist._id });

                deletionResults.deletedPlaylists.push(playlist._id);
            } catch (error) {
                deletionResults.failedPlaylists.push({
                    playlistId: playlist._id,
                    error: error.message
                });
            }
        }

        // Return results
        return res.status(200).json({
            message: "Stories deletion process completed.",
            results: deletionResults
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to delete playlists", 500);
    }
};

const duplicateStoryPlaylists = async (req, res) => {
    const { shop } = req.query;
    const { ids } = req.body;

    // Validate inputs
    if (!Array.isArray(ids) || ids.length === 0) {
        return handleErrorResponse(res, "Please select at least one record", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    try {
        // Fetch subscription data
        const subscription = await scription(shop);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Check upload limit
        const uploadedStoryCount = await StoryPlaylist.countDocuments({
            shopName: shop
        });

        if (subscription.planType === FREE_PLAN && uploadedStoryCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create 1 story with the ${subscription.planType}.`,
                400
            );
        }

        // Fetch all playlists in a single query
        const originalPlaylists = await StoryPlaylist.find({ _id: { $in: ids } });

        if (originalPlaylists.length === 0) {
            return handleErrorResponse(res, "No playlists found to duplicate", 404);
        }

        // Duplicate playlists
        const duplicatedPlaylists = originalPlaylists.map((playlist) => ({
            ...playlist.toObject(),
            _id: undefined, // Generate new ID
            createdAt: new Date(),
            updatedAt: new Date(),
            title: generateUniqueTitleName(playlist.title),
            storyWidgetId: generateRandomId(), // Generate unique ID
            isPublish: false,
            displayDevice: playlist.displayDevice,
            stories: playlist.stories.map((story) => ({
                ...story,
                id: generateRandomNumericId() // Assign new IDs
            }))
        }));

        // Bulk insert duplicated playlists
        await StoryPlaylist.insertMany(duplicatedPlaylists);

        return res.status(201).json({
            message: "Stories duplicated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to duplicate playlists!", 500);
    }
};

const updateStoryStatus = async (req, res) => {
    const { id } = req.params;
    const { isPublish } = req.body;

    if (typeof isPublish !== "boolean") {
        return handleErrorResponse(res, "Status is required!", 400);
    }

    // Validate the playlist ID
    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // Update both isPublish and status fields in the playlist document
        const updatedPlaylist = await StoryPlaylist.findByIdAndUpdate(
            id,
            { isPublish },
            { new: true } // Return the updated document
        );

        // Check if the playlist was found and updated
        if (!updatedPlaylist) {
            return handleErrorResponse(res, "Playlist not found", 404);
        }

        return res.status(200).json({ message: "Playlist status updated successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update playlist", 500);
    }
};

const attachStoryList = async (req, res) => {
    const { shopName } = req.params;
    const { search = "", page = 1 } = req.query;

    // validate shop name
    if (!shopName || shopName === ":shopName") {
        return handleErrorResponse(res, "Shop is required", 400);
    }

    try {
        const shopifyCredential = await credential(shopName);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const limit = 10; // records per page
        // Safely parse page number
        const pageNumber = Math.max(Number(page) || 1, 1);
        const skip = (pageNumber - 1) * limit;

        // Build match filter
        const matchFilter = {
            shopName: shopName?.trim(),
            isPublish: true
        };

        if (search && search.trim() !== "") {
            matchFilter.title = { $regex: search.trim(), $options: "i" }; // case-insensitive search
        }

        const storyData = await StoryPlaylist.aggregate(
            [
                {
                    $match: matchFilter
                },
                {
                    $addFields: {
                        status: {
                            $cond: {
                                if: { $eq: ["$isPublish", true] },
                                then: "Published",
                                else: "Draft"
                            }
                        }
                    }
                },
                {
                    $sort: {
                        createdAt: -1
                    }
                },
                {
                    $project: {
                        title: 1,
                        status: 1
                    }
                },
                { $skip: skip },
                { $limit: limit }
            ],
            {
                allowDiskUse: true
            }
        );

        // Get total count for pagination info
        const totalCount = await StoryPlaylist.countDocuments(matchFilter);
        const totalPages = Math.ceil(totalCount / limit);

        return res.status(200).json({
            message: "Record fetched successfully",
            data: storyData,
            pagination: {
                page: pageNumber,
                totalPages,
                totalCount,
                limit
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch story", 500);
    }
};

const websiteStory = async (req, res) => {
    const { id, shopName, page } = req.body;
    // Validate the required fields
    if (!shopName?.trim() || !page?.trim()) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    let query = { isPublish: true };

    if (shopName.trim()) {
        query.shopName = shopName.trim();
    }

    if (id?.trim()) {
        query.storyWidgetId = id.trim();
    }

    try {
        // check subscription plan is active or not active
        const subscriptionPlan = await scription(shopName);
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // check monthly view limit
        const { allowed, error } = await checkMonthlyViewLimit(shopName, subscriptionPlan.planType);
        if (!allowed) {
            return handleErrorResponse(res, error, 400);
        }

        let storyData;

        // Fetch the playlist based on the id
        if (id?.trim()) {
            storyData = await StoryPlaylist.findOne(query);
        } else {
            const allStory = await StoryPlaylist.find(query)
                .lean()
                .sort({ priority: -1, createdAt: 1 });

            if (allStory.length === 0) {
                return handleErrorResponse(res, "No story found", 404);
            }

            allStory.sort((a, b) => {
                const priorityA = parseInt(a.priority, 10); // Convert to number
                const priorityB = parseInt(b.priority, 10);

                if (priorityA !== priorityB) {
                    return priorityA - priorityB; // Lower priority first
                }

                return new Date(a.createdAt) - new Date(b.createdAt); // Oldest first
            });
            storyData = allStory[0];
        }

        if (!storyData) {
            return handleErrorResponse(res, "Story not found", 404);
        }

        const normalizedPage = page.trim().toLowerCase();

        const pageExists =
            (Array.isArray(storyData.displayOn) &&
                storyData.displayOn.some((p) => p.trim().toLowerCase() === normalizedPage)) ||
            (Array.isArray(storyData.otherPage) &&
                storyData.otherPage.some((p) => p.trim().toLowerCase() === normalizedPage));

        if (!pageExists) {
            return handleErrorResponse(res, `'${page}' does not match`, 400);
        }

        const shopifyCredential = await ShopifyCredential.findOne({
            shop: shopName
        });

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // fetch customize settings
        let customizeSettings = await Customize.findOne({
            shopName: shopName
        });

        if (customizeSettings && customizeSettings?.storyPlaylist[0]) {
            customizeSettings = customizeSettings?.storyPlaylist[0];
        } else {
            customizeSettings = STORY_CUSTOMIZE_DESIGN;
        }

        // Filter response to return only required fields
        const filteredData = {
            _id: storyData._id,
            title: storyData.title,
            displayDevice: storyData.displayDevice,
            stories: storyData.stories.map((story) => ({
                coverImage: story.coverImage,
                highlightTitle: story.highlightTitle,
                id: story.id
            })),
            customizeSetting: customizeSettings
        };

        return res.status(200).json({ message: "Data fetched successfully", data: filteredData });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch story record", 500);
    }
};

const clickBaseFetchStoryRecord = async (req, res) => {
    const { shopName, id, storyId } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !id) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    if (!mongodbIdVerify(storyId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    let query = { isPublish: true, _id: storyId, shopName: shopName.trim() };

    try {
        // Check subscription plan
        const subscriptionPlan = await scription(shopName);
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Find Shopify credential for the shop
        const shopifyCredential = await credential(shopName);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const storyData = await StoryPlaylist.findOne(query);
        if (!storyData) {
            return handleErrorResponse(res, "Story not found", 404);
        }

        const shopify = ShopifyObject(shopifyCredential.shop, shopifyCredential.accessToken);
        let responseData = [];

        // Iterate over each story and fetch selected reels data
        for (let story of storyData.stories) {
            let reelsData = [];

            for (let reel of story.selectedReels) {
                const reelData = await Reel.findById(reel);
                if (!reelData) continue;

                let interactionType = reelData.interaction;
                let buttonLinkData = null;
                let quizData = null;
                let productDetails = null;

                if (interactionType === "buttonLink") {
                    buttonLinkData = await ButtonLink.findOne({
                        _id: reelData.buttonLinkId
                    }).select("-reelId -__v -createdAt -updatedAt -_id");
                }

                if (interactionType === "quiz") {
                    quizData = await Quiz.findOne({ _id: reelData.quizeId }).select(
                        "-reelId -__v -createdAt -updatedAt -_id"
                    );

                    if (quizData) {
                        for (let answer of quizData.answers) {
                            if (answer.action === "video" && answer.selectedId.length > 0) {
                                // Fetch video URL from the database using selectedId[0]
                                const video = await Reel.findOne({
                                    _id: answer.selectedId[0]
                                }).select("reelUploadLink");
                                answer.selectedId = video ? video.reelUploadLink : null;
                            }

                            if (answer.action === "product" && answer.selectedId.length > 0) {
                                // Fetch product handle from Shopify using selectedId[0]

                                const product = await fetchReelProductDetails(shopify, [
                                    answer.selectedId[0]
                                ]);

                                answer.selectedId = product ? product[0].handle : null;
                            }
                        }
                    }
                }

                if (interactionType === "tagProduct" && reelData.productIds?.length) {
                    productDetails = await fetchReelProductDetails(shopify, reelData.productIds);
                }

                reelsData.push({
                    reelId: reelData._id,
                    reelLink: reelData.reelUploadLink,
                    interactionType,
                    buttonLinkData: buttonLinkData,
                    quizData: quizData,
                    productDetails: productDetails
                });
            }

            responseData.push({
                id: story.id,
                selectedReels: reelsData
            });
        }

        // fetch customize settings
        let customizeSettings = await Customize.findOne({
            shopName
        });

        if (customizeSettings && customizeSettings?.reelDetails[0]) {
            customizeSettings = customizeSettings?.reelDetails[0];
        } else {
            customizeSettings = REEL_DETAILS_CUSTOMIZE_DESIGN;
        }

        return res.status(200).json({
            message: "Data fetched successfully",
            data: responseData,
            customizeDesign: customizeSettings,
            currencyCode: shopifyCredential.currencyCode
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch story record", 500);
    }
};

export {
    createStoryPlaylist,
    getAllStoryPlaylists,
    getStoryPlaylistById,
    updateStoryPlaylist,
    deleteStoryPlaylist,
    duplicateStoryPlaylists,
    updateStoryStatus,
    attachStoryList,
    websiteStory,
    clickBaseFetchStoryRecord
};
