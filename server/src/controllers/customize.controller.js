import { credential, handleErrorResponse, scription } from "../utils/ApiError.js";
import { Customize } from "../models/customize.model.js";
import {
    PLAYLIST_CUSTOMIZE_DESIGN,
    REEL_PLAYLIST,
    STORY_CUSTOMIZE_DESIGN,
    STORY_PLAYLIST,
    PRODUCT_PAGE,
    PRODUCT_PAGE_CUSTOMIZE_DESIGN,
    REEL_POPS,
    REEL_POP_CUSTOMIZE_DESIGN,
    REEL_DETAILS,
    REEL_DETAILS_CUSTOMIZE_DESIGN
} from "../constant.js";

// Create and update configure record
const configureData = async (req, res) => {
    const { shop, path } = req.query;
    const { configureData } = req.body;

    //  Basic validations
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query is required!", 400);
    }
    if (!path?.trim()) {
        return handleErrorResponse(res, "Path query is required!", 400);
    }
    if (!configureData || Object.keys(configureData).length === 0) {
        return handleErrorResponse(res, "Configure data is required", 400);
    }

    try {
        const normalizedPath = path.trim().toLowerCase();
        const shopName = shop.trim();

        // Playlist mapping
        const playlistTypes = {
            [REEL_PLAYLIST]: "reelPlaylist",
            [STORY_PLAYLIST]: "storyPlaylist",
            [PRODUCT_PAGE.toLowerCase()]: "productPage",
            [REEL_POPS]: "reelPops",
            [REEL_DETAILS]: "reelDetails"
        };

        const playlistField = playlistTypes[normalizedPath];
        if (!playlistField) {
            return handleErrorResponse(res, "Invalid path value", 400);
        }

        // Parallel check for shopify credential & subscription
        const [shopifyCredential, subscriptionActive] = await Promise.all([
            credential(shopName),
            scription(shopName)
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found!", 404);
        }
        if (!subscriptionActive) {
            return handleErrorResponse(res, "Please activate your subscription plan", 403);
        }

        //  Upsert Customize record
        await Customize.updateOne(
            { shopName },
            { $set: { [playlistField]: configureData } },
            { upsert: true }
        );

        return res.status(201).json({
            message: "Saved successfully!"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to save customize design", 500);
    }
};

// fetch data
const configureList = async (req, res) => {
    const { shop, path } = req.query;

    // Validate request parameters
    if (!shop?.trim()) return handleErrorResponse(res, "Shop query is required", 400);
    if (!path?.trim()) return handleErrorResponse(res, "Path query is required", 400);

    try {
        const normalizedPath = path.trim().toLowerCase();
        const shopName = shop.trim();

        // Playlist type mapping for dynamic handling
        const playlistTypes = {
            [REEL_PLAYLIST]: {
                field: "reelPlaylist",
                defaultData: PLAYLIST_CUSTOMIZE_DESIGN
            },
            [STORY_PLAYLIST]: {
                field: "storyPlaylist",
                defaultData: STORY_CUSTOMIZE_DESIGN
            },
            [PRODUCT_PAGE.toLowerCase()]: {
                field: "productPage",
                defaultData: PRODUCT_PAGE_CUSTOMIZE_DESIGN
            },
            [REEL_POPS]: {
                field: "reelPops",
                defaultData: REEL_POP_CUSTOMIZE_DESIGN
            },
            [REEL_DETAILS]: {
                field: "reelDetails",
                defaultData: REEL_DETAILS_CUSTOMIZE_DESIGN
            }
        };

        const playlistConfig = playlistTypes[normalizedPath];
        if (!playlistConfig) {
            return handleErrorResponse(res, "Invalid path value", 400);
        }

        // Fetch only required field (projection) → less data transfer from DB
        const record = await Customize.findOne(
            { shopName },
            { [playlistConfig.field]: 1, _id: 0 }
        ).lean();

        // Fallback to default if missing
        const data = record?.[playlistConfig.field]?.[0] || playlistConfig.defaultData;

        return res.status(200).json({
            message: "Configuration fetched successfully",
            data
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch playlist configuration", 500);
    }
};

export { configureData, configureList };
