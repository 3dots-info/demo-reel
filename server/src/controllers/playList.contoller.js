import { Playlist } from "../models/playList.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { Reel } from "../models/reel.model.js";
import {
    fetchPlaylistReelProductDetails,
    fetchReelClickProductDetails,
    generateRandomId,
    generateUniqueTitleName,
    getProductHandleOnly
} from "../utils/PlaylistHelper.js";
import { ObjectId } from "mongodb";
import {
    FREE_PLAN,
    FREE_PLAN_MIN_LIMIT,
    PLAYLIST_CUSTOMIZE_DESIGN,
    REEL_DETAILS_CUSTOMIZE_DESIGN
} from "../constant.js";
import { ButtonLink } from "../models/buttonLink.model.js";
import { Quiz } from "../models/quiz.model.js";
import { Customize } from "../models/customize.model.js";
import { ShopifyObject } from "../utils/Shopify.js";
import { checkMonthlyViewLimit, isWaterMark } from "../utils/WebsiteHelper.js";

// create a new Playlist
const savePlayList = async (req, res) => {
    const {
        playListName,
        displayOn,
        otherPage,
        priority,
        playListType,
        videoDetails,
        shopName,
        displayDevice,
        isFullVideoVisible
    } = req.body;

    // validate body data
    if (
        [playListType, playListName, shopName, priority, displayDevice].some(
            (item) => item?.trim() === "" || item === undefined
        ) ||
        ((!Array.isArray(displayOn) || displayOn.length === 0) &&
            (!Array.isArray(otherPage) || otherPage.length === 0))
    ) {
        return handleErrorResponse(res, "All fields are required!", 400);
    }

    if (!videoDetails?.length > 0) {
        return handleErrorResponse(res, "Select the latest one video is required", 400);
    }

    try {
        // validate shopName is exist in the database
        const shopCredential = await credential(shopName);
        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Fetch subscription data
        const subscription = await scription(shopName);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 404);
        }

        // Check upload limit
        const uploadedPlaylistCount = await Playlist.countDocuments({
            shopName: shopName
        });

        if (subscription.planType === FREE_PLAN && uploadedPlaylistCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create 1 playlist with the ${subscription.planType}.`,
                400
            );
        }

        // check duplicate playlist is existing or not existing
        const existingPlaylist = await Playlist.findOne({
            playListName: { $regex: new RegExp(`^${playListName?.trim()}$`, "i") }, // case-insensitive match
            shopName: { $regex: new RegExp(`^${shopName}$`, "i") }
        });

        if (existingPlaylist) {
            return handleErrorResponse(res, "Playlist name already exists", 400);
        }

        const capitalizeWords = (input) =>
            input
                .split(" ")
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                .join(" ");

        // Format displayOn values
        const formattedDisplayOn = Array.isArray(displayOn)
            ? displayOn.map(capitalizeWords)
            : capitalizeWords(displayOn);

        // create a new PlayList record
        await Playlist.create({
            playListType,
            playListName,
            shopName,
            videoDetails,
            priority,
            displayOn: formattedDisplayOn,
            otherPage,
            playlistWidgetId: generateRandomId(), // generate random id
            displayDevice,
            isFullVideoVisible,
            isPublish: !uploadedPlaylistCount ? true : false
        });

        return res.status(201).json({ message: "Playlist created successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to create playlist", 500);
    }
};

const getAllPlayLists = async (req, res) => {
    try {
        const { shopName } = req.params;
        const { page, limit, displayPage, playListType, status, search = "" } = req.query;

        // Check if shopName is valid
        if (!shopName || shopName === ":shopName") {
            return handleErrorResponse(res, "Shop is required", 400);
        }

        let query = { shopName: shopName?.trim() };

        // Apply filters based on provided fields

        if (displayPage?.trim().toLowerCase() !== "all") {
            query.displayOn = { $elemMatch: { $eq: displayPage?.trim() } };
        }

        if (playListType?.trim().toLowerCase() !== "all") {
            query.playListType = playListType;
        }

        if (search && search?.trim() !== "") {
            query.playListName = { $regex: search.trim(), $options: "i" }; // case-insensitive search
        }

        // Map "published" and "draft" to true/false in `isPublished`
        if (status?.trim()) {
            if (status.trim().toLowerCase() === "published") {
                query.isPublish = true;
            } else if (status.trim().toLowerCase() === "draft") {
                query.isPublish = false;
            }
        }

        // Pagination settings
        const itemsPerPage = parseInt(limit, 10) || 10; // default to 10 if limit not provided
        const currentPage = parseInt(page, 10) || 1; // default to 1 if page not provided
        const skip = (currentPage - 1) * itemsPerPage;

        // Fetch playlists with pagination and filters
        const playlistData = await Playlist.find(query)
            .skip(skip)
            .sort({ createdAt: -1 })
            .limit(itemsPerPage);

        // Convert `priority` field to numeric value
        const priorityMapping = {
            First: 1,
            Second: 2,
            Third: 3,
            Fourth: 4,
            Fifth: 5
        };

        const processedPlaylistData = playlistData.map((playlist) => ({
            ...playlist._doc,
            priority: priorityMapping[playlist.priority] || 0 // Default to 0 if no match
        }));

        // Get total count for pagination metadata
        const totalCount = await Playlist.countDocuments(query);
        const totalPages = Math.ceil(totalCount / itemsPerPage);

        // Return data with pagination metadata
        return res.status(200).json({
            message: "Data fetched successfully",
            data: processedPlaylistData,
            pagination: {
                totalRecords: totalCount,
                totalPages: totalPages,
                currentPage: currentPage,
                itemsPerPage: itemsPerPage
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch playlist record", 500);
    }
};

// playlist by id get api
const getPlaylistById = async (req, res) => {
    const { id } = req.params;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // Find the playlist by ID
        const playlistRecord = await Playlist.findById(id).select(
            "playListType playListName shopName status displayOn otherPage priority videoDetails displayDevice isFullVideoVisible"
        );

        if (!playlistRecord) {
            return handleErrorResponse(res, "Playlist not found", 404);
        }

        // Fetch reel details for each ID in videoDetails
        const reels = await Reel.find({
            _id: { $in: playlistRecord.videoDetails }
        }).select("trimmedVideoUploadLink reelUploadLink reelStatus reelTitle"); // Select only the needed fields

        // Sort them in the order of videoDetails
        const videoDetails = playlistRecord.videoDetails
            .map((id) => {
                const reel = reels.find((reel) => reel._id.toString() === id.toString());

                if (reel) {
                    return {
                        _id: reel._id,
                        trimmedVideoUploadLink: reel.trimmedVideoUploadLink, // use trimmed version in response
                        reelUploadLink: reel.reelUploadLink,
                        reelStatus: reel.reelStatus,
                        reelTitle: reel.reelTitle
                    };
                }
                return null;
            })
            .filter(Boolean); // removes null or undefined values;

        // Return the playlist with populated video details
        return res.status(200).json({
            message: "Playlist fetched successfully",
            data: {
                ...playlistRecord.toObject(),
                videoDetails // Append the fetched reel details
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch playlist", 500);
    }
};

// delete playlist
const deletePlayList = async (req, res) => {
    const { shop } = req.query;
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
        return handleErrorResponse(res, "Invalid or missing 'ids' parameter", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required!", 400);
    }

    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        await Promise.all(
            ids.map(async (id) => {
                if (!ObjectId.isValid(id)) return;

                const playlistData = await Playlist.findById(id);
                if (playlistData) {
                    await Playlist.findByIdAndDelete(id);
                }
            })
        );

        return res.status(200).json({ message: "Playlist deletion completed" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to delete playlists", 500);
    }
};

// update playlist
const updatePlayList = async (req, res) => {
    const { id } = req.params;
    const {
        playListType,
        playListName,
        videoDetails,
        shopName,
        displayOn,
        otherPage,
        priority,
        displayDevice,
        isFullVideoVisible
    } = req.body;

    // Check if all required fields are present
    if (
        [playListType, playListName, shopName, priority, displayDevice].some(
            (item) => item?.trim() === "" || item === undefined
        ) ||
        ((!Array.isArray(displayOn) || displayOn.length === 0) &&
            (!Array.isArray(otherPage) || otherPage.length === 0))
    ) {
        return handleErrorResponse(res, "All fields are required!", 400);
    }

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    if (!Array.isArray(videoDetails) || videoDetails.length === 0) {
        return handleErrorResponse(
            res,
            "Select the latest video. At least one video is required.",
            400
        );
    }

    try {
        const shopCredential = await credential(shopName);
        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const playlistRecords = await Playlist.findById({ _id: id });
        if (!playlistRecords) {
            return handleErrorResponse(res, "Playlist not found", 404);
        }

        const existingPlaylist = await Playlist.findOne({
            playListName: { $regex: new RegExp(`^${playListName?.trim()}$`, "i") },
            shopName: { $regex: new RegExp(`^${shopName}$`, "i") },
            _id: { $ne: id }
        });

        if (existingPlaylist) {
            return handleErrorResponse(res, "Playlist name already exists", 400);
        }
        await Playlist.findByIdAndUpdate(
            { _id: id },
            {
                playListType,
                playListName,
                shopName,
                videoDetails,
                displayOn,
                otherPage,
                priority,
                displayDevice,
                isFullVideoVisible
            },
            { new: true }
        );

        return res.status(200).json({ message: "Playlist updated successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update playlist record", 500);
    }
};

// show video playlist in extensions themes
const fetchWebSitePlaylist = async (req, res) => {
    const { id, shopName, page } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !page?.trim()) {
        return handleErrorResponse(res, "Both shopName and page are required!", 400);
    }

    const trimShop = shopName.trim();

    try {
        const [shopifyCredential, subscriptionPlan] = await Promise.all([
            credential(trimShop),
            scription(trimShop)
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // check monthly view limit
        const { allowed, error } = await checkMonthlyViewLimit(trimShop, subscriptionPlan.planType);
        if (!allowed) {
            return handleErrorResponse(res, error, 400);
        }

        let query = { isPublish: true, shopName: trimShop };
        if (id?.trim()) query.playlistWidgetId = id.trim();

        let playlistData;

        // Fetch the playlist based on the id
        if (id?.trim()) {
            playlistData = await Playlist.findOne(query);
        } else {
            // Fetch all playlists for the shop
            const allPlaylists = await Playlist.find(query).lean();

            if (!allPlaylists.length) {
                return handleErrorResponse(res, "Playlist not found", 404);
            }

            // Sort playlists dynamically based on priority
            const priorityOrder = {
                First: 1,
                Second: 2,
                Third: 3,
                Fourth: 4,
                Fifth: 5
            };
            const sortedPlaylists = allPlaylists.sort(
                (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
            );

            playlistData = sortedPlaylists[0];
        }

        if (!playlistData) {
            return handleErrorResponse(res, "Playlist not found", 404);
        }

        const pageMapping = {
            home: "Home Page",
            collection: "Collection Page",
            product: "Product Page"
        };

        if (
            !playlistData.displayOn?.includes(pageMapping[page]) &&
            !playlistData.otherPage?.includes(page)
        ) {
            return handleErrorResponse(res, `'${page}' does not match`, 400);
        }

        const reelIds = playlistData.videoDetails || [];

        // Fetch reels
        let reels = await Reel.find({ _id: { $in: reelIds } }).select(
            "reelUploadLink trimmedVideoUploadLink productIds reelTitle billingViews trialViews interaction buttonLinkId quizeId thumbnailUrl fullVideoPosterUrl trimVideoPosterUrl"
        );
        if (!reels.length) {
            return handleErrorResponse(res, "No reels found for this playlist", 404);
        }

        // Sort reels according to reelIds
        const reelMap = new Map(reels.map((reel) => [reel._id.toString(), reel]));
        reels = reelIds.map((id) => reelMap.get(id)).filter(Boolean);

        const shopify = ShopifyObject(shopifyCredential.shop, shopifyCredential.accessToken);

        // Process reels in parallel
        const responseData = await Promise.all(
            reels.map(async (reel) => {
                let buttonLinkData = null,
                    quizData = null,
                    productDetails = null;

                if (reel.interaction === "quiz") {
                    quizData = await Quiz.findOne({ _id: reel.quizeId }).select("title -_id");
                }

                if (reel.interaction === "buttonLink") {
                    buttonLinkData = await ButtonLink.findOne({
                        _id: reel.buttonLinkId
                    }).select("-reelId -__v -createdAt -updatedAt -_id");
                }

                if (reel.interaction === "tagProduct" && reel.productIds?.length) {
                    productDetails = await fetchPlaylistReelProductDetails(shopify, [
                        reel.productIds[0]
                    ]);
                }

                return {
                    reelId: reel._id,
                    reelLink: playlistData?.isFullVideoVisible
                        ? reel.reelUploadLink
                        : reel.trimmedVideoUploadLink, // manage video trim and full link
                    reelPoster: playlistData?.isFullVideoVisible
                        ? reel.fullVideoPosterUrl
                        : reel.trimVideoPosterUrl, // manage video trim and full poster link
                    fullReelLink: reel.reelUploadLink,
                    reelThumbnailUrl: reel.thumbnailUrl || null,
                    reelViews: reel.trialViews + reel.billingViews,
                    interactionType: reel.interaction,
                    reelTitle: reel.reelTitle,
                    buttonLinkData,
                    quizData,
                    productDetails
                };
            })
        );

        // fetch customize settings
        let customizeSettings = await Customize.findOne({ shopName: trimShop }).lean();
        let customCtaButton =
            customizeSettings?.reelDetails?.[0]?.customCtaButton ||
            REEL_DETAILS_CUSTOMIZE_DESIGN.customCtaButton;

        // Merge reelPlaylist and CTA settings in one object
        const mergedCustomizeSettings = {
            ...(customizeSettings?.reelPlaylist?.[0] || PLAYLIST_CUSTOMIZE_DESIGN),
            customCtaButton
        };

        return res.status(200).json({
            message: "Data fetched successfully",
            data: responseData,
            currencyCode: shopifyCredential.currencyCode,
            playlistId: playlistData._id,
            playlistTitle: playlistData.playListName,
            playListType: playlistData.playListType,
            displayDevice: playlistData.displayDevice,
            waterMark: await isWaterMark(subscriptionPlan.planType),
            customizeSetting: mergedCustomizeSettings
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch playlist record", 500);
    }
};

const clickBasePlaylistData = async (req, res) => {
    const { shopName, playlistId, reelId } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !mongodbIdVerify(playlistId) || !mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid or missing required fields", 400);
    }

    try {
        const trimShop = shopName.trim();

        // fetch credentials + subscription in parallel
        const [shopifyCredential, subscriptionPlan] = await Promise.all([
            credential(trimShop),
            scription(trimShop)
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Fetch playlist data
        const playlistData = await Playlist.findOne({
            isPublish: true,
            shopName: trimShop,
            _id: playlistId,
            videoDetails: { $in: [reelId] }
        }).lean();

        if (!playlistData) {
            return handleErrorResponse(res, "Playlist not found", 404);
        }

        const shopify = ShopifyObject(shopifyCredential.shop, shopifyCredential.accessToken);

        const reelRecord = await Reel.findById(reelId).lean();
        if (!reelRecord) {
            return handleErrorResponse(res, "Reel not found", 404);
        }

        let interactionType = reelRecord.interaction;
        let buttonLinkData = null,
            quizData = null,
            productDetails = null;

        // interaction wise details
        if (interactionType === "buttonLink") {
            buttonLinkData = await ButtonLink.findOne({
                _id: reelRecord.buttonLinkId
            }).select("-reelId -__v -createdAt -updatedAt -_id");
        }

        if (interactionType === "quiz") {
            quizData = await Quiz.findOne({ _id: reelRecord.quizeId }).select(
                "-reelId -__v -createdAt -updatedAt -_id"
            );

            if (quizData) {
                await Promise.all(
                    quizData.answers.map(async (answer) => {
                        if (answer.action === "video" && answer.selectedId.length > 0) {
                            const video = await Reel.findOne({ _id: answer.selectedId[0] }).select(
                                "reelUploadLink"
                            );
                            answer.selectedId = video ? video.reelUploadLink : null;
                        }
                        if (answer.action === "product" && answer.selectedId.length > 0) {
                            answer.selectedId = await getProductHandleOnly(
                                shopify,
                                answer.selectedId[0]
                            );
                        }
                    })
                );
            }
        }

        if (interactionType === "tagProduct" && reelRecord.productIds?.length) {
            productDetails = await fetchReelClickProductDetails(shopify, reelRecord.productIds);
        }

        const reelsData = [
            {
                reelId: reelRecord._id,
                reelViews: (reelRecord.trialViews || 0) + (reelRecord.billingViews || 0),
                reelLink: reelRecord.reelUploadLink,
                interactionType,
                buttonLinkData,
                quizData,
                productDetails,
                creatorDetails: {
                    creatorThumbnailUrl: reelRecord?.creatorThumbnailUrl,
                    creatorStatus: reelRecord?.creatorStatus,
                    creatorName: reelRecord?.creatorName,
                    creatorProfileLink: reelRecord?.creatorProfileLink
                }
            }
        ];

        // fetch customize settings
        let customizeSettings = await Customize.findOne({ shopName: trimShop }).lean();
        customizeSettings = customizeSettings?.reelDetails?.[0] || REEL_DETAILS_CUSTOMIZE_DESIGN;

        return res.status(200).json({
            message: "Data fetched successfully",
            data: reelsData,
            waterMark: await isWaterMark(subscriptionPlan.planType),
            customizeSetting: customizeSettings,
            currencyCode: shopifyCredential.currencyCode
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch playlist record", 500);
    }
};

// playlist status update
const updatePlaylistStatus = async (req, res) => {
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
        const updatedPlaylist = await Playlist.findByIdAndUpdate(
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

const duplicatePlaylist = async (req, res) => {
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

        // Check playlist limit for free plans
        const uploadedPlaylistCount = await Playlist.countDocuments({
            shopName: shop
        });

        if (subscription.planType === FREE_PLAN && uploadedPlaylistCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create 1 playlist with the ${subscription.planType}.`,
                400
            );
        }

        const originalPlaylists = await Playlist.find({ _id: { $in: ids } });

        if (originalPlaylists.length === 0) {
            return handleErrorResponse(res, "No valid playlists found to duplicate", 404);
        }

        // Create duplicate playlists
        await Playlist.insertMany(
            originalPlaylists.map((playlist) => ({
                ...playlist.toObject(),
                _id: undefined, // Generate new ID
                playlistWidgetId: generateRandomId(),
                isPublish: false, // Set status to Draft
                createdAt: new Date(),
                updatedAt: new Date(),
                playListName: generateUniqueTitleName(playlist.playListName)
            }))
        );

        return res.status(201).json({
            message: "Playlists duplicated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to duplicate playlist records!", 500);
    }
};

export {
    savePlayList,
    getAllPlayLists,
    deletePlayList,
    updatePlayList,
    fetchWebSitePlaylist,
    updatePlaylistStatus,
    getPlaylistById,
    duplicatePlaylist,
    clickBasePlaylistData
};
