import mongoose from "mongoose";
import { ReelPops } from "../models/reelsPops.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { generateRandomId, generateUniqueTitleName } from "../utils/PlaylistHelper.js";
import {
    fetchCollectionsByIds,
    validateFields,
    validatePopConflicts
} from "../utils/ReelPops&StoryHelper.js";
import { fetchProductDetails, isProductInAnyCollection } from "./product.controller.js";
import { Reel } from "../models/reel.model.js";
import { Customize } from "../models/customize.model.js";
import {
    FREE_PLAN,
    FREE_PLAN_MIN_LIMIT,
    REEL_DETAILS_CUSTOMIZE_DESIGN,
    REEL_POP_CUSTOMIZE_DESIGN
} from "../constant.js";
import { checkMonthlyViewLimit, isWaterMark, fetchReelsDetails } from "../utils/WebsiteHelper.js";
import { Plan } from "../models/plans.model.js";

// Create a new reelsPop
const createReelsPop = async (req, res) => {
    try {
        const { shop } = req.query;
        const {
            title,
            displayOn,
            otherPage,
            priority,
            selectedReels,
            productPage,
            collectionPage,
            displayDevice,
            isFullVideoVisible
        } = req.body;

        // Validate shop
        const trimShop = shop?.trim();
        if (!trimShop) {
            return handleErrorResponse(res, "Shop is required", 400);
        }

        // Required fields validation
        const validationResult = validateFields({
            title,
            priority,
            displayOn,
            otherPage,
            displayDevice,
            productPage,
            collectionPage,
            selectedReels
        });

        if (!validationResult.isValid) {
            return handleErrorResponse(res, validationResult.message, 400);
        }

        // Parallel DB calls
        const [shopifyCredential, subscription] = await Promise.all([
            credential(trimShop),
            scription(trimShop)
        ]);

        if (!shopifyCredential) return handleErrorResponse(res, "Shop not found", 404);
        if (!subscription)
            return handleErrorResponse(res, "Please activate your subscription plan", 400);

        // Check plan limits only if FREE plan
        const uploadedPopsCount = await ReelPops.countDocuments({ shop: trimShop });
        if (subscription.planType === FREE_PLAN && uploadedPopsCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create ${FREE_PLAN_MIN_LIMIT} reel pops with the ${subscription.planType} plan.`,
                400
            );
        }

        // Conflict validation
        const conflictCheck = await validatePopConflicts({
            shop: trimShop,
            accessToken: shopifyCredential.accessToken,
            productPage,
            collectionPage,
            displayOn,
            otherPage
        });

        if (!conflictCheck.isValid) return handleErrorResponse(res, conflictCheck.message, 400);

        // Create a new reelsPop document
        await ReelPops.create({
            shop: trimShop,
            title,
            displayOn,
            otherPage,
            priority,
            selectedReels,
            popsWidgetId: generateRandomId(), // Unique widget ID
            displayDevice,
            isFullVideoVisible,
            isPublish: !uploadedPopsCount ? true : false,
            productPage: {
                playlist: productPage?.playlist,
                selectProductId: productPage?.selectProductId || [],
                selectCollectionId: productPage?.selectCollectionId || []
            },
            collectionPage: {
                collection: collectionPage?.collection,
                selectCollectionId: collectionPage?.selectCollectionId || []
            }
        });

        return res.status(201).json({ message: "Reel Pops created successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to create Reel Pops", 500);
    }
};

// Get all reelsPops
const getReelsPops = async (req, res) => {
    try {
        const { shopName } = req.params;
        const { page = 1, limit = 10, visibility, status, search = "" } = req.query;

        // Validate shopName
        if (!shopName || shopName === ":shopName") {
            return handleErrorResponse(res, "Shop is required", 400);
        }

        const shop = shopName.trim();
        const limitNum = Math.max(parseInt(limit, 10) || 10, 1); // minimum 1
        const pageNum = Math.max(parseInt(page, 10) || 1, 1); // minimum 1
        const skip = (pageNum - 1) * limitNum;

        const shopCredential = await credential(shop);
        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Build query
        const query = { shop };

        if (visibility?.trim()?.toLowerCase() !== "all" && visibility?.trim()) {
            query.displayOn = { $elemMatch: { $eq: visibility.trim() } };
        }

        if (search && search?.trim() !== "") {
            query.title = { $regex: search.trim(), $options: "i" }; // case-insensitive search
        }

        // Map "published" and "draft" to true/false in `isPublished`
        if (status?.trim()) {
            if (status.trim().toLowerCase() === "published") {
                query.isPublish = true;
            } else if (status.trim().toLowerCase() === "draft") {
                query.isPublish = false;
            }
        }

        // Fetch ReelsPops with pagination
        const result = await ReelPops.aggregate([
            { $match: query },
            {
                $facet: {
                    data: [
                        { $sort: { createdAt: -1 } },
                        { $skip: skip },
                        { $limit: limitNum },
                        {
                            $project: {
                                productPage: 0,
                                collectionPage: 0,
                                popsWidgetId: 0,
                                createdAt: 0,
                                updatedAt: 0,
                                __v: 0
                            }
                        }
                    ],
                    totalCount: [{ $count: "count" }]
                }
            }
        ]);

        const reelsPops = result[0]?.data || [];
        const total = result[0]?.totalCount[0]?.count || 0;

        return res.status(200).json({
            message: "ReelsPops retrieved successfully.",
            data: reelsPops,
            pagination: {
                currentPage: pageNum,
                totalPages: Math.ceil(total / limitNum),
                totalItems: total
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch ReelsPops", 500);
    }
};

const getReelsPopById = async (req, res) => {
    const { id } = req.params;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        // Find the reelPop by ID
        const reelPop = await ReelPops.findById(id).select(
            "-isPublish -popsWidgetId -createdAt -updatedAt -__v"
        );

        if (!reelPop) {
            return handleErrorResponse(res, "Record not found", 404);
        }

        const shopifyCredential = await credential(reelPop?.shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { shop, accessToken } = shopifyCredential;
        const fetchPromises = [];

        if (reelPop?.collectionPage?.collection === "specificCollection") {
            fetchPromises.push(
                fetchCollectionsByIds(
                    shop,
                    accessToken,
                    reelPop.collectionPage.selectCollectionId
                ).then((collections) => (reelPop.collectionPage.selectCollectionId = collections))
            );
        }

        if (reelPop?.productPage?.playlist === "allProductCollection") {
            fetchPromises.push(
                fetchCollectionsByIds(
                    shop,
                    accessToken,
                    reelPop.productPage.selectCollectionId
                ).then((collections) => (reelPop.productPage.selectCollectionId = collections))
            );
        }

        if (reelPop?.productPage?.playlist === "specificProduct") {
            fetchPromises.push(
                fetchProductDetails(shop, accessToken, reelPop.productPage.selectProductId).then(
                    (products) => (reelPop.productPage.selectProductId = products || [])
                )
            );
        }

        // find selectedReels data
        if (reelPop?.selectedReels?.length) {
            fetchPromises.push(
                (reelPop.selectedReels = await Reel.find(
                    { _id: { $in: reelPop?.selectedReels } },
                    { reelTitle: 1, trimmedVideoUploadLink: 1, reelUploadLink: 1 }
                ).lean())
            );
        }

        // Run all fetch operations in parallel
        await Promise.all(fetchPromises);

        return res.status(200).json({
            message: "ReelPop retrieved successfully.",
            data: reelPop
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch Record", 500);
    }
};

// Update a reelsPop
const updateReelsPop = async (req, res) => {
    try {
        const { shop } = req.query;
        const { id } = req.params;
        const {
            title,
            displayOn,
            otherPage,
            priority,
            displayDevice,
            selectedReels,
            productPage,
            collectionPage,
            isFullVideoVisible
        } = req.body;

        // Validate ObjectId
        if (!mongodbIdVerify(id)) {
            return handleErrorResponse(res, "Invalid ObjectId", 400);
        }

        // Validate shop
        const trimShop = shop?.trim();
        if (!trimShop) {
            return handleErrorResponse(res, "Shop is required", 400);
        }

        // Validate required fields
        const validationResult = validateFields({
            title,
            priority,
            displayOn,
            otherPage,
            displayDevice,
            productPage,
            collectionPage,
            selectedReels
        });

        if (!validationResult.isValid) {
            return handleErrorResponse(res, validationResult.message, 400);
        }

        // Verify shop credentials
        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Conflict validation
        const conflictCheck = await validatePopConflicts({
            shop: trimShop,
            accessToken: shopifyCredential.accessToken,
            currentId: id,
            productPage,
            collectionPage,
            displayOn,
            otherPage
        });

        if (!conflictCheck.isValid) return handleErrorResponse(res, conflictCheck.message, 400);

        // Update
        const updateData = {
            title,
            displayOn,
            otherPage,
            priority,
            selectedReels,
            displayDevice,
            isFullVideoVisible,
            productPage: {
                playlist: productPage?.playlist,
                selectProductId: productPage?.selectProductId || [],
                selectCollectionId: productPage?.selectCollectionId || []
            },
            collectionPage: {
                collection: collectionPage?.collection,
                selectCollectionId: collectionPage?.selectCollectionId || []
            }
        };

        // Update record
        const updatedReelsPop = await ReelPops.findOneAndUpdate(
            { _id: id, shop: trimShop }, // ensure shop isolation
            updateData,
            { new: true }
        ).lean();

        if (!updatedReelsPop) {
            return handleErrorResponse(res, "Record not found", 404);
        }

        return res.status(200).json({
            message: "ReelsPop updated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update record", 500);
    }
};

// Delete a reelsPop
const deleteReelsPop = async (req, res) => {
    try {
        const { ids } = req.body; // Expecting an array of IDs

        if (!Array.isArray(ids) || ids.length === 0) {
            return handleErrorResponse(res, "Invalid or missing 'ids' parameter", 400);
        }

        // Filter valid MongoDB ObjectIds
        const validIds = ids.filter((id) => mongodbIdVerify(id));
        if (validIds.length === 0) {
            return handleErrorResponse(res, "Invalid 'ids' format", 400);
        }

        // Delete only valid IDs
        const result = await ReelPops.deleteMany({ _id: { $in: validIds } });

        if (result.deletedCount === 0) {
            return handleErrorResponse(res, "No record found for the given IDs.", 404);
        }

        return res.status(200).json({
            message: `Reel Pops deletion completed`,
            deletedCount: result.deletedCount
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to delete reel pops", 500);
    }
};

const duplicateReelsPops = async (req, res) => {
    try {
        // const { ids } = req.body; // Expecting array of IDs
        // const { shop } = req.query;

        // // Validate input
        // if (!Array.isArray(ids) || ids.length === 0) {
        //     return handleErrorResponse(res, "Missing required parameters!", 400);
        // }

        // const trimShop = shop?.trim();
        // if (!trimShop) {
        //     return handleErrorResponse(res, "Shop query parameter is required", 400);
        // }

        // const [shopifyCredential, subscription] = await Promise.all([
        //     credential(trimShop),
        //     scription(trimShop)
        // ]);

        // if (!shopifyCredential) {
        //     return handleErrorResponse(res, "Shop not found", 404);
        // }

        // if (!subscription) {
        //     return handleErrorResponse(res, "Please activate your subscription plan", 400);
        // }

        // // Free plan limit check
        // if (subscription.planType === FREE_PLAN) {
        //     const uploadedPopsCount = await ReelPops.countDocuments({ shop: trimShop });
        //     if (uploadedPopsCount >= FREE_PLAN_MIN_LIMIT) {
        //         return handleErrorResponse(
        //             res,
        //             `Upload limit reached. You can only create ${FREE_PLAN_MIN_LIMIT} reel pops with the ${subscription.planType} plan.`,
        //             400
        //         );
        //     }
        // }

        // // Fetch all match reocrd
        // const originalReelsPops = await ReelPops.find({ _id: { $in: ids } });

        // if (!originalReelsPops?.length) {
        //     return handleErrorResponse(res, "No reel pops found to duplicate", 404);
        // }

        // // Prepare new docs
        // const newReelsPops = originalReelsPops.map((reelsPop) => {
        //     const obj = reelsPop.toObject();
        //     delete obj._id; // remove old _id

        //     return {
        //         ...obj,
        //         shop: trimShop,
        //         title: generateUniqueTitleName(obj.title),
        //         isPublish: false,
        //         popsWidgetId: generateRandomId(),
        //         createdAt: new Date(),
        //         updatedAt: new Date()
        //     };
        // });

        // // Insert all duplicates at once → faster than saving one by one
        // await ReelPops.insertMany(newReelsPops);

        return res.status(201).json({
            message: "Reel pops duplicated successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to duplicate reel pops", 500);
    }
};

const updatePopStatus = async (req, res) => {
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
        const updatedPlaylist = await ReelPops.findByIdAndUpdate(
            id,
            { isPublish },
            { new: true } // Return the updated document
        );

        // Check if the playlist was found and updated
        if (!updatedPlaylist) {
            return handleErrorResponse(res, "reelPop not found", 404);
        }

        return res.status(200).json({ message: "Reel Pops status updated successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update reelPop", 500);
    }
};

const fetchWebSiteReelPop = async (req, res) => {
    const { id, shopName, page } = req.body;

    if (!shopName?.trim() || !page?.trim()) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    const trimShop = shopName.trim();
    const trimPage = page.trim();

    try {
        // Fetch shop credentials and subscription in parallel
        const [shopifyCredential, subscriptionPlan] = await Promise.all([
            credential(trimShop),
            scription(trimShop)
        ]);

        if (!shopifyCredential) return handleErrorResponse(res, "Shop not found", 404);
        if (!subscriptionPlan)
            return handleErrorResponse(res, "Please activate your subscription plan", 400);

        // Fetch all published pops for this shop
        const pops = await ReelPops.find({ isPublish: true, shop: trimShop }).lean();
        if (!pops?.length) return handleErrorResponse(res, "No reel pops available", 404);

        let matchedPop = null;

        // Home Page
        if (trimPage === "home") {
            matchedPop = pops.find((p) => p.displayOn?.includes("Home Page"));
        }
        // Product Page
        else if (trimPage === "product") {
            if (!id) return handleErrorResponse(res, "Missing product ID", 400);

            for (let pop of pops) {
                const { playlist, selectProductId, selectCollectionId } = pop.productPage || {};

                if (playlist === "allProduct") {
                    matchedPop = pop;
                    break;
                }

                if (playlist === "specificProduct" && selectProductId?.includes(String(id))) {
                    matchedPop = pop;
                    break;
                }

                if (playlist === "allProductCollection" && Array.isArray(selectCollectionId)) {
                    const exists = await isProductInAnyCollection(
                        trimShop,
                        shopifyCredential.accessToken,
                        id,
                        selectCollectionId
                    );

                    if (exists) {
                        matchedPop = pop;
                        break;
                    }
                }
            }
        }
        // Collection Page
        else if (trimPage === "collection") {
            const collectionGid = `gid://shopify/Collection/${id}`;

            for (let pop of pops) {
                const { collection, selectCollectionId } = pop.collectionPage || {};

                if (collection === "allCollection") {
                    matchedPop = pop;
                    break;
                }

                if (
                    collection === "specificCollection" &&
                    selectCollectionId?.includes(collectionGid)
                ) {
                    matchedPop = pop;
                    break;
                }
            }
        }
        // Other Pages
        else {
            for (let pop of pops) {
                if (pop.otherPage?.includes(trimPage)) {
                    matchedPop = pop;
                    break;
                }
            }
        }

        if (!matchedPop) return handleErrorResponse(res, "No reel pop assigned for this page", 404);

        // Check monthly view limit
        const { allowed, error } = await checkMonthlyViewLimit(trimShop, subscriptionPlan.planType);
        if (!allowed) return handleErrorResponse(res, error, 400);

        // Fetch selected reels
        if (!Array.isArray(matchedPop.selectedReels) || !matchedPop.selectedReels.length) {
            return handleErrorResponse(res, "No reels found for this pop", 404);
        }

        const selectedReelsArray = matchedPop.selectedReels.map(
            (id) => new mongoose.Types.ObjectId(id)
        );
        const reelData = await Reel.find({
            shopName: trimShop,
            _id: { $in: selectedReelsArray }
        }).select(
            "reelUploadLink thumbnailUrl trimmedVideoUploadLink interaction fullVideoPosterUrl trimVideoPosterUrl"
        );

        const sortedReelData = matchedPop.selectedReels
            .map((id) => {
                const reel = reelData.find((r) => r._id.toString() === id.toString());
                if (!reel) return null;
                return {
                    _id: reel._id,
                    reelUploadLink: reel.reelUploadLink,
                    trimmedVideoUploadLink: reel.trimmedVideoUploadLink,
                    interaction: reel.interaction,
                    reelThumbnailUrl: reel.thumbnailUrl || null,
                    noQuizOrProduct:
                        reel.interaction !== "quiz" && reel.interaction !== "tagProduct",
                    reelPoster: matchedPop.isFullVideoVisible
                        ? reel.fullVideoPosterUrl
                        : reel.trimVideoPosterUrl
                };
            })
            .filter(Boolean);

        // Customize settings
        const customizeSetting =
            (await Customize.findOne({ shopName: trimShop }).lean())?.reelPops?.[0] ||
            REEL_POP_CUSTOMIZE_DESIGN;

        return res.status(200).json({
            message: "Reels fetched successfully",
            data: {
                popsId: matchedPop._id,
                popsTitle: matchedPop.title,
                displayDevice: matchedPop.displayDevice,
                waterMark: await isWaterMark(subscriptionPlan.planType),
                isFullVideoVisible: matchedPop.isFullVideoVisible,
                currencyCode: shopifyCredential.currencyCode,
                reelData: sortedReelData,
                customizeSetting,
                product: matchedPop.productPage ? matchedPop.productPage.playlist : null,
                collection: matchedPop.collectionPage ? matchedPop.collectionPage.collection : null,
                otherPage: matchedPop.otherPage || []
            }
        });
    } catch (error) {
        console.error("Error fetching reel pop:", error);
        return handleErrorResponse(res, "Failed to fetch reel pops", 500);
    }
};

const websitePopClickReels = async (req, res) => {
    const { shopName, popId, reelId } = req.body;

    // Validate the required fields
    if (!shopName?.trim()) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    if (!mongodbIdVerify(popId) || !mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        const trimmedShop = shopName.trim();

        // Fetch credentials + subscription in parallel
        const [shopifyCredential, subscriptionPlan] = await Promise.all([
            credential(trimmedShop),
            scription(trimmedShop)
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Fetch ReelPop data
        const reelPop = await ReelPops.findOne({
            shop: trimmedShop,
            isPublish: true,
            _id: popId,
            selectedReels: { $in: [reelId] }
        }).lean();

        if (!reelPop) {
            return handleErrorResponse(res, "No reels found for this pop", 404);
        }

        // Get all reelIds from selectedReels
        const reelIds = reelPop.selectedReels || [];
        if (!reelIds?.length) {
            return handleErrorResponse(res, "No reels selected in this pop", 404);
        }

        // Fetch all reels from Reel collection using reelIds
        const productReels = await Reel.find({ _id: { $in: reelId } });
        if (!productReels.length) {
            return handleErrorResponse(res, "No reels found", 404);
        }

        // fetch reels data
        const reelsData = await fetchReelsDetails(productReels, shopifyCredential);

        // Fetch customize settings (only once)
        let customizeSetting =
            (await Customize.findOne({ shopName: trimmedShop }).lean())?.reelDetails?.[0] ||
            REEL_DETAILS_CUSTOMIZE_DESIGN;

        // Append customizeSettings at the end of the data
        const responseData = {
            message: "Data fetched successfully",
            data: {
                reelsData: reelsData,
                waterMark: await isWaterMark(subscriptionPlan.planType),
                customizeSetting,
                currencyCode: shopifyCredential.currencyCode
            }
        };

        return res.status(200).json(responseData);
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch Reel pops", 500);
    }
};

export {
    createReelsPop,
    getReelsPops,
    getReelsPopById,
    updateReelsPop,
    deleteReelsPop,
    duplicateReelsPops,
    updatePopStatus,
    fetchWebSiteReelPop,
    websitePopClickReels
};
