import { Reel } from "../models/reel.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import fs from "fs-extra";
import {
    cleanUpFiles,
    deleteFileFromShopify,
    fetchInstagramReels,
    generateAndUploadVideoPoster,
    processFileImport,
    processVideo,
    uploadThumbnailToShopify,
    uploadVideoToShopify,
    validateRequest,
    validateThumbnailImage
} from "../utils/ReelApiValidation.js";
import { formatReels } from "../utils/DateFormat.js";
import { Playlist } from "../models/playList.model.js";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { v4 as uuidv4 } from "uuid";
import { generateUniqueTitleName } from "../utils/PlaylistHelper.js";
import axios from "axios";
import moment from "moment";
import { Quiz } from "../models/quiz.model.js";
import { ButtonLink } from "../models/buttonLink.model.js";
import { ProductPageReels } from "../models/productPage.model.js";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import { ReelPops } from "../models/reelsPops.model.js";
import { fetchProductDetails } from "./product.controller.js";
import { Time } from "../models/viewsOverTime.model.js";
import { MAX_PRODUCT_TAG_LIMIT } from "../constant.js";
import { downloadReelFromUrl } from "../utils/DownloadVideo.js";

// Ensure ffmpeg is properly configured
ffmpeg.setFfmpegPath(ffmpegPath);

const addReel = async (req, res) => {
    const { shop } = req.query;
    const { importFrom, reelLink, contentFiles, reelsList } = req.body;
    const startTime = 0;
    const endTime = 4;

    // Validate the request
    const validationResult = validateRequest(shop, importFrom, reelLink, req.files, res);
    if (validationResult) return;

    let parsedContentFiles;
    try {
        parsedContentFiles =
            typeof contentFiles === "string" ? JSON.parse(contentFiles) : contentFiles;
    } catch (error) {
        return handleErrorResponse(res, "Invalid contentFiles format", 400);
    }

    const cleanedImportFrom = importFrom?.replace(/^"|"$/g, "").trim().toLowerCase();

    // shopify content files
    if (
        cleanedImportFrom === "shopify" &&
        (!parsedContentFiles || parsedContentFiles?.length === 0)
    ) {
        return handleErrorResponse(res, "Please select the content files", 400);
    }

    if (cleanedImportFrom === "shopify" && parsedContentFiles?.length > 5) {
        return handleErrorResponse(
            res,
            "Only 5 content files can be selected at a time. Please reduce your selection and try again",
            400
        );
    }

    // instagram profile reels
    if (cleanedImportFrom === "instagram_user" && !Array.isArray(reelsList)) {
        return handleErrorResponse(
            res,
            "Reels list is required for Instagram username upload",
            400
        );
    }

    try {
        const trimShop = shop.trim();

        // Fetch subscription and credentials in parallel
        const [subscription, shopifyCredential] = await Promise.all([
            scription(trimShop),
            credential(trimShop)
        ]);

        if (!subscription) {
            cleanUpFiles(req.files);
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        if (!shopifyCredential?.accessToken) {
            cleanUpFiles(req.files);
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Check upload limit
        const uploadedReelsCount = await Reel.countDocuments({ shopName: trimShop });
        let newFilesCount = 0;

        if (cleanedImportFrom === "instagram_user") {
            newFilesCount = reelsList.length;
        } else if (cleanedImportFrom === "shopify") {
            newFilesCount = parsedContentFiles?.length || 0;
        } else if (
            cleanedImportFrom === "instagram" ||
            cleanedImportFrom === "tiktok" ||
            cleanedImportFrom === "device"
        ) {
            newFilesCount = 1; // each API call = single reel import
        }

        if (uploadedReelsCount + newFilesCount > subscription.videoLimit) {
            cleanUpFiles(req.files);
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only upload ${subscription.videoLimit} videos with the ${subscription.planType}.`,
                400
            );
        }

        //  Prepare files for upload
        let processedFiles = [];

        if (cleanedImportFrom === "shopify" && Array.isArray(parsedContentFiles)) {
            processedFiles = parsedContentFiles.map(({ id, url }) => ({
                id,
                url,
                originalname: decodeURIComponent(url.split("/").pop().split("?")[0])
            }));
        } else if (cleanedImportFrom === "instagram_user") {
            if (!Array.isArray(reelsList) || reelsList.length === 0) {
                return handleErrorResponse(res, "No reels found to process", 400);
            }

            const concurrency = 3;
            const chunks = [];
            for (let i = 0; i < reelsList.length; i += concurrency) {
                chunks.push(reelsList.slice(i, i + concurrency));
            }

            for (const chunk of chunks) {
                const results = await Promise.allSettled(
                    chunk.map((reel) => downloadReelFromUrl(reel.download_url))
                );

                for (const result of results) {
                    if (
                        result.status === "fulfilled" &&
                        result.value?.success &&
                        result.value?.data
                    ) {
                        processedFiles.push(result.value.data);
                    } else {
                        const errMsg =
                            result.reason?.message ||
                            result.value?.error ||
                            "Unknown download error";
                        console.warn(`Skipped reel due to error: ${errMsg}`);
                    }
                }
            }
        } else {
            processedFiles = await processFileImport(importFrom, reelLink, req.files, res);
        }

        if (!processedFiles?.length) {
            return handleErrorResponse(res, "Something went wrong", 500);
        }

        const { accessToken } = shopifyCredential;

        // Process files concurrently
        const uploadTasks = processedFiles?.map(async (fileInfo) => {
            try {
                let videoUrl, fileId, videoData;

                // Shopify or non-Shopify file processing
                const isShopify = cleanedImportFrom === "shopify";
                if (!isShopify) {
                    const uploadVideo = await uploadVideoToShopify(
                        trimShop,
                        accessToken,
                        fileInfo,
                        res
                    );

                    if (!uploadVideo) return null;

                    videoUrl = uploadVideo.videoUrl;
                    fileId = uploadVideo.fileId;
                }

                // Trim the video
                const trimmedVideoInfo = await processVideo(
                    isShopify ? fileInfo.url : videoUrl,
                    startTime,
                    endTime,
                    res
                );

                if (!trimmedVideoInfo) {
                    if (!isShopify) await deleteFileFromShopify(trimShop, accessToken, fileId, res);
                    return null;
                }

                // Upload trimmed video to Shopify
                const uploadTrimVideo = await uploadVideoToShopify(
                    trimShop,
                    accessToken,
                    trimmedVideoInfo,
                    res
                );

                if (!uploadTrimVideo) return null;

                // Generate Posters
                const fullPosterData = await generateAndUploadVideoPoster(
                    isShopify ? fileInfo.url : videoUrl,
                    trimShop,
                    accessToken
                );

                const trimPosterData = await generateAndUploadVideoPoster(
                    uploadTrimVideo.videoUrl,
                    trimShop,
                    accessToken
                );

                // Agar koi ek ya dono poster fail ho gaya
                if (!fullPosterData?.thumbnailUrl || !trimPosterData?.thumbnailUrl) {
                    // cleanup Shopify uploaded files
                    if (!isShopify && fileId) {
                        await deleteFileFromShopify(trimShop, accessToken, fileId, res);
                    }

                    if (uploadTrimVideo?.fileId) {
                        await deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            uploadTrimVideo.fileId,
                            res
                        );
                    }

                    if (trimmedVideoInfo?.path) {
                        await fs.unlink(trimmedVideoInfo.path).catch(() => {});
                    }

                    if (!isShopify && fileInfo?.path) {
                        await fs.unlink(fileInfo.path).catch(() => {});
                    }

                    // skip this video safely
                    return null;
                }

                let importSource = cleanedImportFrom;
                if (cleanedImportFrom === "instagram_user") importSource = "instagram";

                videoData = {
                    reelTitle: fileInfo.originalname,
                    // reelTitle: `Videovibe_${uuidv4().slice(0, 8)}_original`,
                    importFrom: importSource,
                    reelLink,
                    shopName: trimShop,
                    shopifyFileId: isShopify ? fileInfo.id : fileId,
                    reelUploadLink: isShopify ? fileInfo.url : videoUrl,
                    trimmedVideoShopifyFileId: uploadTrimVideo.fileId,
                    trimmedVideoUploadLink: uploadTrimVideo.videoUrl,
                    fullVideoPosterUrl: fullPosterData.thumbnailUrl,
                    fullVideoPosterFileId: fullPosterData.fileId,
                    trimVideoPosterUrl: trimPosterData.thumbnailUrl,
                    trimVideoPosterFileId: trimPosterData.fileId,
                    startTime,
                    endTime
                };

                // Save each video as a separate document in the database
                const savedReel = await Reel.create(videoData);

                // Non-blocking cleanup
                if (trimmedVideoInfo?.path) await fs.unlink(trimmedVideoInfo.path).catch(() => {});
                if (!isShopify && fileInfo?.path) await fs.unlink(fileInfo.path).catch(() => {});

                return {
                    ...savedReel.toObject(),
                    trimmedVideoUploadLink: uploadTrimVideo.videoUrl
                };
            } catch (err) {
                return null;
            }
        });

        // Wait for all uploads to complete
        const uploadedVideos = (await Promise.all(uploadTasks)).filter(Boolean);

        if (uploadedVideos.length > 0) {
            return res.status(201).json({
                message: "Videos uploaded successfully"
            });
        } else {
            return handleErrorResponse(res, "No videos were successfully uploaded", 500);
        }
    } catch (error) {
        return handleErrorResponse(res, "Failed to upload videos to Shopify", 500);
    }
};

const getAllReels = async (req, res) => {
    const { path } = req.params;
    const { shop, status, limit, page, sortBy, search } = req.query;

    // Validate mandatory values
    if (!path || path === ":path") {
        return handleErrorResponse(res, "Invalid 'path' parameter value", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        let filter = { shopName: shop.trim() };

        // Dynamically add filters if parameters are provided
        if (path !== "all") {
            filter.importFrom = { $regex: new RegExp(`^${path}$`, "i") };
        }
        if (status && status.trim().toLowerCase() !== "all") {
            filter.reelStatus = status.trim();
        }

        if (search?.trim()) {
            filter.reelTitle = { $regex: search.trim(), $options: "i" }; // case-insensitive search
        }

        // Set pagination defaults
        const itemsPerPage = parseInt(limit, 10) || 10; // default to 10 if limit not provided
        const currentPage = parseInt(page, 10) || 1; // default to 1 if page not provided
        const skip = (currentPage - 1) * itemsPerPage;

        // Determine sorting criteria
        let sortCriteria = { createdAt: -1 }; // Default: sort by createdAt (most recent first)
        if (sortBy?.trim() === "Most Viewed") {
            sortCriteria = { totalViews: -1 }; // Descending by totalViews
        } else if (sortBy?.trim() === "Least Viewed") {
            sortCriteria = { totalViews: 1 }; // Ascending by totalViews
        } else if (sortBy?.trim() === "Oldest First") {
            sortCriteria.createdAt = 1;
        }

        // Fetch reels with filters, pagination, and sorting
        let reels = await Reel.aggregate(
            [
                { $match: filter }, // Apply filters
                {
                    $addFields: {
                        totalViews: { $add: ["$billingViews", "$trialViews"] } // Calculate totalViews
                    }
                },
                { $sort: sortCriteria }, // Apply sorting
                { $skip: skip }, // Pagination: Skip
                { $limit: itemsPerPage }, // Pagination: Limit
                {
                    $project: {
                        reelTitle: 1,
                        importFrom: 1,
                        reelStatus: 1,
                        trimmedVideoUploadLink: 1,
                        reelUploadLink: 1,
                        totalRevenue: 1,
                        addedTime: 1,
                        productIds: 1,
                        billingViews: 1,
                        trialViews: 1,
                        createdAt: 1,
                        thumbnailUrl: 1,
                        totalViews: 1,
                        interaction: 1
                    }
                }
            ],
            { allowDiskUse: true }
        );

        // Transform reels into plain objects and include total revenue
        const formattedReels = reels.map((reel) => ({
            ...reel,
            currencyCode: shopifyCredential?.currencyCode
        }));

        // Format reels with addedTime using formatReels
        const formattedReelsWithDate = formatReels(formattedReels, res);

        // Get total count for pagination metadata
        const totalCount = await Reel.countDocuments(filter);
        const totalPages = Math.ceil(totalCount / itemsPerPage);

        // Return formatted response with pagination metadata
        return res.status(200).json({
            message: "Records retrieved successfully",
            data: formattedReelsWithDate,
            pagination: {
                totalRecords: totalCount,
                totalPages,
                currentPage,
                itemsPerPage
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch reels", 500);
    }
};

const getReelById = async (req, res) => {
    const { id } = req.params;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // Find reel record
        const reelRecord = await Reel.findById({ _id: id }).select(
            "reelTitle _id buttonLinkId quizeId importFrom reelStatus reelLink reelUploadLink shopName trimmedVideoUploadLink startTime endTime productIds interaction thumbnailUrl creatorThumbnailUrl creatorStatus creatorName creatorProfileLink"
        );

        if (!reelRecord) {
            return handleErrorResponse(res, "Record not found", 404);
        }

        // Find Shopify credential for the shop
        const shopifyCredential = await credential(reelRecord.shopName);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        let productDetails = [];
        if (reelRecord.interaction === "tagProduct" && reelRecord.productIds?.length) {
            productDetails =
                (await fetchProductDetails(
                    reelRecord.shopName,
                    shopifyCredential.accessToken,
                    reelRecord.productIds
                )) || [];
        }

        let quizDetails = null;
        if (mongodbIdVerify(reelRecord?.quizeId) && reelRecord.interaction === "quiz") {
            quizDetails = await Quiz.findById(reelRecord.quizeId).select(
                "-__v -createdAt -updatedAt"
            );
        }

        let buttonLinkDetails = null;
        if (mongodbIdVerify(reelRecord?.buttonLinkId) && reelRecord.interaction === "buttonLink") {
            buttonLinkDetails = await ButtonLink.findById(reelRecord.buttonLinkId).select(
                "-__v -createdAt -updatedAt"
            );
        }

        // Construct response
        const reelResponse = {
            ...reelRecord.toObject(),
            productDetails,
            quizDetails,
            buttonLinkDetails
        };

        // Send response
        return res.status(200).json({
            message: "Reel fetched successfully",
            data: reelResponse
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch reel record", 500);
    }
};

// edit reel record
const editReel = async (req, res) => {
    const { id } = req.params;
    const { shop } = req.query;
    const {
        reelTitle,
        productIds,
        startTime,
        endTime,
        interaction,
        reelStatus,
        removeThumbnail,
        creatorStatus,
        creatorName,
        creatorProfileLink,
        removeCreatorThumbnail
    } = req.body;

    const thumbnailFile = req.files?.thumbnail?.[0];
    const creatorThumbnail = req.files?.creator_thumbnail?.[0];

    // Validate ObjectId and required fields
    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    if (!shop?.trim() || !reelTitle?.trim() || !interaction?.trim() || !reelStatus?.trim()) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    if (thumbnailFile) {
        const isNotValid = await validateThumbnailImage(thumbnailFile);
        if (isNotValid) return handleErrorResponse(res, isNotValid, 400);
    }

    if (creatorThumbnail) {
        const isNotValid = await validateThumbnailImage(creatorThumbnail);
        if (isNotValid) return handleErrorResponse(res, isNotValid, 400);
    }

    if ([startTime, endTime].some((item) => item == null)) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;

        const reelRecord = await Reel.findById(id).select(
            "reelUploadLink shopifyFileId trimmedVideoShopifyFileId trimVideoPosterFileId " +
                "startTime endTime interaction thumbnailFileId creatorThumbnailFileId _id"
        );
        if (!reelRecord) {
            return handleErrorResponse(res, "Video record not found", 404);
        }

        // Parse productIds safely
        let parsedProductIds = [];
        try {
            if (typeof productIds === "string") {
                parsedProductIds = JSON.parse(productIds);
            } else if (Array.isArray(productIds)) {
                parsedProductIds = productIds;
            } else {
                return handleErrorResponse(res, "Product IDs must be an array", 400);
            }
        } catch {
            return handleErrorResponse(res, "Invalid productIds format", 400);
        }

        if (!parsedProductIds.every((id) => typeof id === "string" && id.trim() !== "")) {
            return handleErrorResponse(res, "One or more Product IDs are invalid", 400);
        }

        let isInteraction = interaction === "noAction";

        const updateData = {
            reelTitle,
            reelStatus,
            productIds: isInteraction ? [] : parsedProductIds,
            startTime: Number(startTime),
            endTime: Number(endTime),
            interaction: isInteraction ? interaction : reelRecord.interaction,
            creatorStatus,
            creatorName,
            creatorProfileLink
        };

        // If noAction → clean dependencies
        if (isInteraction) {
            await Promise.all([
                Quiz.findOneAndDelete({ reelId: id }),
                ButtonLink.findOneAndDelete({ reelId: id })
            ]);
        }

        // Trim and re-upload video if start/end time changed
        const handleTrimVideo = async (videoUrl) => {
            // Generate new trimmed video
            const isTrimmedVideo = await processVideo(videoUrl, startTime, endTime, res);
            if (!isTrimmedVideo) {
                return handleErrorResponse(res, "Failed to process video", 500);
            }

            const trimmedUploadVideoInfo = await uploadVideoToShopify(
                shop,
                accessToken,
                isTrimmedVideo,
                res
            );

            if (!trimmedUploadVideoInfo) {
                return handleErrorResponse(res, "Failed to upload trimmed video to Shopify", 500);
            }

            fs.unlinkSync(isTrimmedVideo.path);

            // check duplicate record if exists
            const [dupTrimVideo, dupPoster] = await Promise.all([
                Reel.exists({
                    trimmedVideoShopifyFileId: reelRecord.trimmedVideoShopifyFileId,
                    _id: { $ne: reelRecord._id }
                }),
                Reel.exists({
                    trimVideoPosterFileId: reelRecord.trimVideoPosterFileId,
                    _id: { $ne: reelRecord._id }
                })
            ]);

            // Delete old trimmed video
            if (reelRecord.trimmedVideoShopifyFileId && !dupTrimVideo) {
                await deleteFileFromShopify(
                    shop,
                    accessToken,
                    reelRecord.trimmedVideoShopifyFileId,
                    res
                );
            }

            // Generate new trimmed poster
            const trimPosterData = await generateAndUploadVideoPoster(
                trimmedUploadVideoInfo.videoUrl,
                shop,
                accessToken
            );

            if (!trimPosterData?.thumbnailUrl) {
                return handleErrorResponse(res, "Failed to generate new trimmed poster", 500);
            }

            // Delete old trimmed poster
            if (reelRecord.trimVideoPosterFileId && !dupPoster) {
                await deleteFileFromShopify(
                    shop,
                    accessToken,
                    reelRecord.trimVideoPosterFileId,
                    res
                );
            }

            updateData.trimmedVideoUploadLink = trimmedUploadVideoInfo.videoUrl;
            updateData.trimmedVideoShopifyFileId = trimmedUploadVideoInfo.fileId;
            updateData.trimVideoPosterUrl = trimPosterData.thumbnailUrl;
            updateData.trimVideoPosterFileId = trimPosterData.fileId;
        };

        if (Number(startTime) !== reelRecord.startTime && Number(endTime) !== reelRecord.endTime) {
            await handleTrimVideo(reelRecord.reelUploadLink);
        }

        const dupThumb = await Reel.exists({
            thumbnailFileId: reelRecord.thumbnailFileId,
            _id: { $ne: reelRecord._id }
        });

        if (thumbnailFile) {
            const thumbnailData = await uploadThumbnailToShopify(
                shop,
                accessToken,
                thumbnailFile,
                res
            );
            if (!thumbnailData) {
                fs.unlinkSync(thumbnailFile.path);
                return handleErrorResponse(res, "Failed to upload thumbnail image!", 500);
            }

            const { thumbnailUrl, fileId } = thumbnailData;

            if (reelRecord.thumbnailFileId && !dupThumb) {
                await deleteFileFromShopify(shop, accessToken, reelRecord.thumbnailFileId, res);
            }

            updateData.thumbnailUrl = thumbnailUrl;
            updateData.thumbnailFileId = fileId;
            fs.unlinkSync(thumbnailFile.path);
        }
        //  Handle removeThumbnail case (delete from Shopify + remove from DB)
        else if (removeThumbnail === "true") {
            if (reelRecord.thumbnailFileId && !dupThumb) {
                await deleteFileFromShopify(shop, accessToken, reelRecord.thumbnailFileId, res);
            }

            // Remove from DB
            updateData.$unset = {
                thumbnailUrl: "",
                thumbnailFileId: ""
            };
        }

        const dupCreator = await Reel.exists({
            creatorThumbnailFileId: reelRecord.creatorThumbnailFileId,
            _id: { $ne: reelRecord._id }
        });

        if (creatorThumbnail) {
            const thumbnailData = await uploadThumbnailToShopify(
                shop,
                accessToken,
                creatorThumbnail,
                res
            );
            if (!thumbnailData) {
                fs.unlinkSync(creatorThumbnail.path);
                return handleErrorResponse(res, "Failed to upload creator thumbnail image!", 500);
            }

            const { thumbnailUrl, fileId } = thumbnailData;

            if (reelRecord.creatorThumbnailFileId && !dupCreator) {
                await deleteFileFromShopify(
                    shop,
                    accessToken,
                    reelRecord.creatorThumbnailFileId,
                    res
                );
            }

            updateData.creatorThumbnailUrl = thumbnailUrl;
            updateData.creatorThumbnailFileId = fileId;
            fs.unlinkSync(creatorThumbnail.path);
        }
        //  Handle removeThumbnail case (delete from Shopify + remove from DB)
        else if (removeCreatorThumbnail === "true") {
            if (reelRecord.creatorThumbnailFileId && !dupCreator) {
                await deleteFileFromShopify(
                    shop,
                    accessToken,
                    reelRecord.creatorThumbnailFileId,
                    res
                );
            }

            // Remove from DB
            updateData.$unset = {
                creatorThumbnailUrl: "",
                creatorThumbnailFileId: ""
            };
        }

        await Reel.findByIdAndUpdate(id, updateData);
        return res.status(200).json({ message: "Record updated successfully!" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update record", 500);
    }
};

// multiple duplicate reel
const duplicateReels = async (req, res) => {
    const { shop } = req.query;
    const { ids } = req.body;

    // Check if reelIds are passed correctly
    if (!Array.isArray(ids) || ids.length === 0) {
        return handleErrorResponse(res, "Missing required parameters!", 400);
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
        const uploadedReelsCount = await Reel.countDocuments({ shopName: shop });
        const leftCount = subscription.videoLimit - uploadedReelsCount;

        if (uploadedReelsCount >= subscription.videoLimit || ids.length > leftCount) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only upload ${subscription.videoLimit} videos with the ${subscription.planType}.`,
                400
            );
        }

        const duplicatedReels = [];
        // Iterate through each reel ID and duplicate it
        for (const id of ids) {
            const originalReel = await Reel.findById(id).select(
                "-billingViews -trialViews  -totalRevenue -buttonLinkId -quizeId -productIds -interaction"
            );

            // Check if the original reel exists
            if (!originalReel) {
                continue; // Skip this ID and move to the next one
            }

            // Create a new reel document by cloning the original reel
            const newReel = await Reel.create({
                ...originalReel.toObject(),
                createdAt: new Date(),
                updatedAt: new Date(),
                _id: undefined, // Generate a new ID for the duplicate
                reelTitle: generateUniqueTitleName(originalReel.reelTitle)
            });

            duplicatedReels.push(newReel);
        }

        // Check if any reels were duplicated
        if (duplicatedReels.length === 0) {
            return handleErrorResponse(res, "No reels duplicated", 404);
        }

        return res.status(201).json({
            message: "Reels duplicated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to duplicate reel records!", 500);
    }
};

const deleteReels = async (req, res) => {
    const { shop } = req.query;
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids?.length === 0) {
        return handleErrorResponse(res, "Invalid or missing 'ids' parameter", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    // Validate all ids at once
    if (!ids.every((id) => mongodbIdVerify(id))) {
        return handleErrorResponse(res, "One or more invalid ObjectIds", 400);
    }

    try {
        const trimShop = shop.trim();

        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;

        // Fetch all reels in one go
        const reelRecords = await Reel.find({ _id: { $in: ids } });
        if (reelRecords.length !== ids.length) {
            return handleErrorResponse(res, "Some records not found", 404);
        }

        // Process deletions concurrently
        await Promise.all(
            reelRecords.map(async (reelRecord) => {
                // Check duplicates in parallel
                const [dupShopify, dupTrimmed, dupThumb, dupPoster, dupTrimPoster, dupCreator] =
                    await Promise.all([
                        Reel.exists({
                            shopifyFileId: reelRecord.shopifyFileId,
                            _id: { $ne: reelRecord._id }
                        }),
                        Reel.exists({
                            trimmedVideoShopifyFileId: reelRecord.trimmedVideoShopifyFileId,
                            _id: { $ne: reelRecord._id }
                        }),
                        Reel.exists({
                            thumbnailFileId: reelRecord.thumbnailFileId,
                            _id: { $ne: reelRecord._id }
                        }),
                        Reel.exists({
                            fullVideoPosterFileId: reelRecord.fullVideoPosterFileId,
                            _id: { $ne: reelRecord._id }
                        }),
                        Reel.exists({
                            trimVideoPosterFileId: reelRecord.trimVideoPosterFileId,
                            _id: { $ne: reelRecord._id }
                        }),
                        Reel.exists({
                            creatorThumbnailFileId: reelRecord.creatorThumbnailFileId,
                            _id: { $ne: reelRecord._id }
                        })
                    ]);

                // Delete files from Shopify if no duplicates exist
                const deleteTasks = [];
                if (reelRecord.shopifyFileId && !dupShopify) {
                    deleteTasks.push(
                        deleteFileFromShopify(trimShop, accessToken, reelRecord.shopifyFileId, res)
                    );
                }
                if (reelRecord.trimmedVideoShopifyFileId && !dupTrimmed) {
                    deleteTasks.push(
                        deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            reelRecord.trimmedVideoShopifyFileId,
                            res
                        )
                    );
                }
                if (reelRecord.thumbnailFileId && !dupThumb) {
                    deleteTasks.push(
                        deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            reelRecord.thumbnailFileId,
                            res
                        )
                    );
                }
                if (reelRecord.fullVideoPosterFileId && !dupPoster) {
                    deleteTasks.push(
                        deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            reelRecord.fullVideoPosterFileId,
                            res
                        )
                    );
                }
                if (reelRecord.trimVideoPosterFileId && !dupTrimPoster) {
                    deleteTasks.push(
                        deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            reelRecord.trimVideoPosterFileId,
                            res
                        )
                    );
                }

                if (reelRecord.creatorThumbnailFileId && !dupCreator) {
                    deleteTasks.push(
                        deleteFileFromShopify(
                            trimShop,
                            accessToken,
                            reelRecord.creatorThumbnailFileId,
                            res
                        )
                    );
                }

                await Promise.all(deleteTasks);

                // Delete reel record
                await Reel.findByIdAndDelete(reelRecord._id);

                const reelIdStr = reelRecord._id.toString();

                // Remove reel references concurrently
                await Promise.all([
                    Playlist.updateMany(
                        { shopName: trimShop },
                        { $pull: { videoDetails: reelIdStr } }
                    ),
                    ProductPageReels.updateMany(
                        { selectedReels: reelIdStr },
                        { $pull: { selectedReels: reelIdStr } }
                    ),
                    StoryPlaylist.updateMany(
                        { "stories.selectedReels": reelIdStr },
                        { $pull: { "stories.$[].selectedReels": reelIdStr } }
                    ),
                    ReelPops.updateMany(
                        { selectedReels: reelIdStr },
                        { $pull: { selectedReels: reelIdStr } }
                    ),
                    Quiz.findOneAndDelete({ reelId: reelRecord._id }),
                    ButtonLink.findOneAndDelete({ reelId: reelRecord._id }),
                    Time.deleteMany({ shopName: trimShop, videoId: reelRecord._id })
                ]);
            })
        );

        return res.status(200).json({ message: "Records deleted successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to delete reel records!", 500);
    }
};

const setAnAction = async (req, res) => {
    const { shop } = req.query;
    const { id, productIds, interaction } = req.body;

    // Validate ID
    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    // Validate shop
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    // Validate interaction
    const validInteractions = ["tagProduct", "noAction"];
    if (!interaction?.trim() || !validInteractions.includes(interaction.trim())) {
        return handleErrorResponse(res, "Please select at least one interaction", 400);
    }

    const trimmedInteraction = interaction.trim();

    // Validate productIds only if tagging products
    if (trimmedInteraction === "tagProduct") {
        if (!Array.isArray(productIds) || productIds.length === 0) {
            return handleErrorResponse(res, "Please select at least one product", 400);
        }
        if (productIds.length > MAX_PRODUCT_TAG_LIMIT) {
            return handleErrorResponse(
                res,
                `Limit reached: You can tag no more than ${MAX_PRODUCT_TAG_LIMIT} products per reel.`,
                400
            );
        }
    }

    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const reelRecord = await Reel.findById(id);
        if (!reelRecord) {
            return handleErrorResponse(res, "Reel not found", 404);
        }

        // Remove any quiz/buttonLink if new interaction overwrites it
        if (["tagProduct", "noAction"].includes(trimmedInteraction)) {
            await Promise.all([
                Quiz.findOneAndDelete({ reelId: id }),
                ButtonLink.findOneAndDelete({ reelId: id })
            ]);
        }

        // Update reel fields
        reelRecord.productIds = trimmedInteraction === "tagProduct" ? productIds : [];
        reelRecord.interaction = trimmedInteraction;

        await reelRecord.save();

        return res.status(200).json({
            message: "Reel updated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update reel", 500);
    }
};

const attachReelList = async (req, res) => {
    const { shop, page = "1", limit = "10", search = "", sortBy = "" } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query is required", 400);
    }

    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // ensure page & limit are valid numbers
        const pageNum = Math.max(parseInt(page, 10) || 1, 1);
        const limitNum = Math.max(parseInt(limit, 10) || 10, 1);
        const skip = (pageNum - 1) * limitNum;

        const baseMatch = {
            shopName: shop.trim(),
            reelStatus: "Active"
        };

        // search filter
        if (search?.trim()) {
            baseMatch.reelTitle = { $regex: search.trim(), $options: "i" };
        }

        // sortBy filter (interaction type)
        const sortKey = sortBy?.trim();
        if (sortKey && sortKey !== "all") {
            if (["buttonLink", "tagProduct", "quiz", "noAction"].includes(sortKey)) {
                baseMatch.interaction = sortKey;
            }
        }

        const pipeline = [
            { $match: baseMatch },
            {
                $addFields: {
                    isShoppable: {
                        $switch: {
                            branches: [
                                {
                                    case: { $eq: ["$interaction", "tagProduct"] },
                                    then: "Shoppable"
                                },
                                {
                                    case: { $eq: ["$interaction", "buttonLink"] },
                                    then: "Button/Link"
                                },
                                { case: { $eq: ["$interaction", "quiz"] }, then: "Quiz" }
                            ],
                            default: "None"
                        }
                    }
                }
            },
            {
                $facet: {
                    data: [
                        {
                            $project: {
                                _id: 1,
                                reelTitle: 1,
                                trimmedVideoUploadLink: 1,
                                reelUploadLink: 1,
                                isShoppable: 1,
                                createdAt: 1
                            }
                        },
                        { $sort: { createdAt: -1 } },
                        { $skip: skip },
                        { $limit: limitNum }
                    ],
                    totalCount: [{ $count: "count" }]
                }
            }
        ];

        const result = await Reel.aggregate(pipeline, { allowDiskUse: true });

        const reelsData = result[0]?.data || [];
        const totalCount = result[0]?.totalCount?.[0]?.count || 0;

        return res.status(200).json({
            message: "Record fetched successfully",
            data: reelsData,
            pagination: {
                page: pageNum,
                limit: limitNum,
                count: reelsData.length,
                total: totalCount
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch reels", 500);
    }
};


const shopifyContentFiles = async (req, res) => {
    const { shop, title, cursor } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    try {
        const trimShop = shop.trim();

        // Get shop credentials
        const shopData = await credential(trimShop);
        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopData;
        const shopifyAdminUrl = `https://${trimShop}/admin/api/2025-10/graphql.json`;

        // Utility: Extract filename
        const extractFileNameFromUrl = (url) => {
            if (!url) return "unknown-file";
            return url.split("/").pop().split("?")[0];
        };

        // Utility: Check valid video extension
        const isValidVideo = (url) => {
            const validVideoExtensions = [".mp4", ".mov", ".avi", ".mkv", ".webm"];
            const extension = url?.split("?")[0]?.split(".").pop()?.toLowerCase();
            return validVideoExtensions.includes(`.${extension}`);
        };

        // GraphQL query builder
        const buildQuery = (afterCursor) => `
      query {
        files(
          query: "media_type:VIDEO OR media_type:GENERIC_FILE",
          first: 10,
          after: ${afterCursor ? `"${afterCursor}"` : null}
        ) {
          edges {
            node {
              id
              createdAt
              __typename
              ... on GenericFile {
                url
              }
              ... on Video {
                filename
                originalSource {
                  url
                }
              }
            }
            cursor
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `;

        let collectedVideos = [];
        let nextCursor = cursor || null;
        let hasNextPage = true;

        // Fetch until no more pages
        while (hasNextPage) {
            const response = await axios.post(
                shopifyAdminUrl,
                { query: buildQuery(nextCursor) },
                {
                    headers: {
                        "X-Shopify-Access-Token": accessToken,
                        "Content-Type": "application/json"
                    },
                    timeout: 20000 // avoid hanging requests
                }
            );

            const filesData = response?.data?.data?.files;
            if (!filesData) {
                throw new Error("Invalid response from Shopify API. Missing 'files' data.");
            }

            // Process page data
            const pageVideos = filesData.edges
                .map(({ node, cursor }) => {
                    let url = null;
                    let title = null;

                    if (node.__typename === "GenericFile" && isValidVideo(node.url)) {
                        url = node.url;
                        title = extractFileNameFromUrl(node.url);
                    } else if (node.__typename === "Video" && node.originalSource?.url) {
                        url = node.originalSource.url;
                        title = node.filename || extractFileNameFromUrl(url);
                    }

                    return url
                        ? {
                              id: node.id,
                              url,
                              title,
                              createdAt: moment(node.createdAt).format("ll"),
                              cursor
                          }
                        : null;
                })
                .filter(Boolean);

            collectedVideos.push(...pageVideos);

            // Update pagination info
            hasNextPage = filesData.pageInfo.hasNextPage;
            nextCursor = filesData.pageInfo.endCursor;

            if (!hasNextPage) break;
        }

        // Title filter (if given)
        if (title?.trim()) {
            collectedVideos = collectedVideos.filter((file) =>
                file.title.toLowerCase().includes(title.trim().toLowerCase())
            );
        }

        // Limit to 10 items per response
        const limitedVideos = collectedVideos.slice(0, 10);
        const moreAvailable = collectedVideos.length > 10;

        return res.status(200).json({
            message: "Content videos fetched successfully",
            data: limitedVideos,
            pageInfo: {
                hasNextPage: moreAvailable,
                endCursor: moreAvailable ? limitedVideos[limitedVideos.length - 1].cursor : null
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to retrieve files", 500);
    }
};

// instagram by username fetch data function
const instaUserData = async (req, res) => {
    try {
        const { username } = req.params;
        const { page, shop } = req.query;

        // validate require data
        if (!username?.trim() || !shop?.trim()) {
            return handleErrorResponse(res, "Missing required field", 400);
        }

        const trimShop = shop.trim();

        // verify user exist or not
        const [subscriptionData, shopData] = await Promise.all([
            scription(trimShop),
            credential(trimShop)
        ]);

        if (!subscriptionData) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // fetch instagram reels
        const instaRecord = await fetchInstagramReels(
            process.env.SCRAPECREATORS_API_KEY,
            username,
            page
        );

        if (!instaRecord?.success || !instaRecord?.reels?.length) {
            return handleErrorResponse(res, "Something went wrong", 400);
        }

        return res.status(200).json({
            data: instaRecord?.reels,
            has_more: instaRecord?.has_more,
            next_page_key: instaRecord?.next_page_key
        });
    } catch (error) {
        return handleErrorResponse(res, "Something went wrong", 500);
    }
};

// instagram by url fetch data
const instaUrlData = async (req, res) => {
    try {
        const { shop, url } = req.query;
        // validate require data
        if (!username?.trim() || !shop?.trim()) {
            return handleErrorResponse(res, "Missing required field", 400);
        }
    } catch (error) {
        return handleErrorResponse(res, "Something went wrong", 500);
    }
};

export {
    addReel,
    getAllReels,
    getReelById,
    editReel,
    deleteReels,
    setAnAction,
    duplicateReels,
    attachReelList,
    shopifyContentFiles,
    instaUserData,
    instaUrlData
};
