import {
    FREE_PLAN,
    FREE_PLAN_MIN_LIMIT,
    PRODUCT_PAGE_CUSTOMIZE_DESIGN,
    REEL_DETAILS_CUSTOMIZE_DESIGN
} from "../constant.js";
import { Customize } from "../models/customize.model.js";
import { ProductPageReels } from "../models/productPage.model.js";
import { ProductStatus } from "../models/productStaus.model.js";
import { Reel } from "../models/reel.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { fetchProductPageDetails, getAllProducts } from "../utils/ProductPageHelper.js";
import { checkMonthlyViewLimit, isWaterMark, fetchReelsDetails } from "../utils/WebsiteHelper.js";

const getAllProductReels = (req, res) => getAllProducts(req, res, "reels");

const updateOrAddProductPage = async (req, res) => {
    try {
        const { shop } = req.query;
        const { id } = req.params;
        const { selectedReels } = req.body;

        // Validate the required fields
        const trimShop = shop?.trim();

        if (!id?.trim()) return handleErrorResponse(res, "Product is required", 400);
        if (!trimShop) return handleErrorResponse(res, "Shop is required", 400);
        if (!Array.isArray(selectedReels) || !selectedReels?.length > 0) {
            return handleErrorResponse(res, "At least one reel must be selected", 400);
        }

        // Fetch subscription data and shop credential
        const shopData = await credential(trimShop);
        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const subscription = await scription(trimShop);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Check existing record
        const existingRecord = await ProductPageReels.findOne({
            shop: trimShop,
            productId: id
        }).lean();

        // If creating new record, check plan limit
        if (!existingRecord && subscription.planType === FREE_PLAN) {
            const uploadedReelCount = await ProductPageReels.countDocuments({
                shop: trimShop
            });

            if (uploadedReelCount >= FREE_PLAN_MIN_LIMIT) {
                return handleErrorResponse(
                    res,
                    `Upload limit reached. You can only create 1 product page reels with the ${subscription.planType}.`,
                    400
                );
            }
        }

        // Upsert (insert/update)
        await ProductPageReels.findOneAndUpdate(
            { shop: trimShop, productId: id },
            { shop: trimShop, productId: id, selectedReels },
            {
                upsert: true,
                new: true
            }
        );

        return res.status(200).json({
            message: "Reels successfully attached to the product"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to attach reels. Please try again", 500);
    }
};

const getProductById = async (req, res) => {
    try {
        const { shop } = req.query;
        const { id } = req.params;

        const trimShop = shop?.trim();
        const trimId = id?.trim();

        // Validation
        if (!trimShop) return handleErrorResponse(res, "Shop query parameter is required", 400);
        if (!trimId) return handleErrorResponse(res, "Product ID is required", 400);

        // Fetch Shopify credentials
        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;

        // Fetch product details
        const { productData, error } = await fetchProductPageDetails(
            trimShop,
            trimId,
            accessToken,
            ProductPageReels,
            "selectedReels"
        );

        if (error) {
            return handleErrorResponse(res, "Error fetching product details", 500);
        }

        // If productData exists and has selected reels
        let selectedReelsData = [];
        if (productData?.selectedReels?.length) {
            selectedReelsData = await Reel.find(
                { _id: { $in: productData?.selectedReels } },
                { reelTitle: 1, trimmedVideoUploadLink: 1, reelUploadLink: 1 }
            ).lean();
        }

        return res.status(200).json({
            message: "Product fetched successfully",
            data: {
                ...productData,
                selectedReels: selectedReelsData // attach selected reels here
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch product page reels", 500);
    }
};

const deleteProductPage = async (req, res) => {
    const { id } = req.params;

    if (!id?.trim()) {
        return handleErrorResponse(res, "Product is required", 400);
    }

    try {
        // Find and delete the product page reels record
        const deletedProductPage = await ProductPageReels.findOneAndDelete({
            productId: id.trim()
        });

        if (!deletedProductPage) {
            return handleErrorResponse(res, "No attached reels found for this product", 404);
        }

        return res.status(200).json({
            message: "Product page reels deleted successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Error deleting product page reels", 500);
    }
};

const websiteProductShow = async (req, res) => {
    const { productId, shopName } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !productId) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    try {
        const shop = shopName.trim();
        const product = productId;

        // fetch credentials + subscription in parallel
        const [shopData, subscriptionPlan] = await Promise.all([credential(shop), scription(shop)]);

        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // check monthly view limit
        const { allowed, error } = await checkMonthlyViewLimit(shopName, subscriptionPlan.planType);
        if (!allowed) {
            return handleErrorResponse(res, error, 400);
        }

        const productPageStatus = await ProductStatus.findOne({ shopName: shop });
        let reelStatus = productPageStatus ? productPageStatus.reelStatus : true;

        if (!reelStatus) {
            return handleErrorResponse(
                res,
                "Product page reels are not enabled for this shop",
                400
            );
        }

        const productReelData = await ProductPageReels.findOne({
            shop,
            productId: product.toString()
        });

        const selectedReels = productReelData?.selectedReels || [];

        if (selectedReels.length === 0) {
            return handleErrorResponse(res, "No reels selected for this product", 404);
        }

        // Fetch reels data in parallel
        const reelRecords = await Reel.find(
            { shopName: shop, _id: { $in: selectedReels } },
            {
                reelUploadLink: 1,
                trimmedVideoUploadLink: 1,
                billingViews: 1,
                trialViews: 1,
                thumbnailUrl: 1,
                interaction: 1,
                fullVideoPosterUrl: 1,
                trimVideoPosterUrl: 1
            }
        ).lean();

        const sortedReelRecords = selectedReels
            .map((id) => reelRecords.find((record) => String(record._id) === id))
            .filter(Boolean); // Filter out any missing ones

        // Fetch or set default customize settings
        const customizeSettings =
            (await Customize.findOne({ shopName: shop }))?.productPage?.[0] ||
            PRODUCT_PAGE_CUSTOMIZE_DESIGN;

        const isFullVisible = customizeSettings?.otherSettings?.isFullVideoVisible;

        // Prepare response data
        const responseData = sortedReelRecords.map((reel) => ({
            reel_id: reel._id,
            videoUrl: isFullVisible ? reel.reelUploadLink : reel.trimmedVideoUploadLink,
            reelPoster: isFullVisible ? reel.fullVideoPosterUrl : reel.trimVideoPosterUrl,
            fullVideoUrl: reel.reelUploadLink,
            reelViews: (reel.trialViews || 0) + (reel.billingViews || 0),
            reelThumbnailUrl: reel.thumbnailUrl || null,
            interactionType: reel.interaction,
            noQuizOrProduct: reel.interaction !== "quiz" && reel.interaction !== "tagProduct"
        }));

        return res.status(200).json({
            message: "Product page reels fetched successfully",
            data: {
                productId: product,
                waterMark: await isWaterMark(subscriptionPlan.planType),
                currencyCode: shopData.currencyCode,
                reelData: responseData,
                customizeSettings
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch product reels record", 500);
    }
};

const websiteProductClickReels = async (req, res) => {
    const { shopName, productId, reelId } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !productId) {
        return handleErrorResponse(res, "Missing required field", 400);
    }

    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        const trimShop = shopName.trim();

        // Run credential + subscription check in parallel (faster)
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

        const productPageStatus = await ProductStatus.findOne({ shopName: trimShop }).lean();
        if (productPageStatus && !productPageStatus.reelStatus) {
            return handleErrorResponse(
                res,
                "Product page reels are not enabled for this shop",
                400
            );
        }

        // Check if reel is selected for the product
        const productPageReels = await ProductPageReels.findOne({
            shop: trimShop,
            productId
        }).lean();

        if (!productPageReels?.selectedReels?.length) {
            return handleErrorResponse(res, "No reels selected for this product", 404);
        }

        // Check if requested reelId exists in productPageReels
        const reelExists = productPageReels.selectedReels.some(
            (id) => id.toString() === reelId.toString()
        );
        if (!reelExists) {
            return handleErrorResponse(res, "This reel is not associated with the product", 404);
        }

        // Fetch Reel + Customize Settings in parallel
        const [productReel, customizeSettingsDoc] = await Promise.all([
            Reel.findById(reelId).lean(),
            Customize.findOne({ shopName: trimShop }).lean()
        ]);

        if (!productReel) {
            return handleErrorResponse(res, "Reel not found", 404);
        }

        // process reels data
        const reelsData = await fetchReelsDetails([productReel], shopifyCredential);

        // Customize fallback settings
        const customizeSettings =
            customizeSettingsDoc?.reelDetails?.[0] || REEL_DETAILS_CUSTOMIZE_DESIGN;

        return res.status(200).json({
            message: "Data fetched successfully",
            data: {
                reelsData,
                waterMark: await isWaterMark(subscriptionPlan.planType),
                customizeSettings,
                currencyCode: shopifyCredential.currencyCode
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch productReel record", 500);
    }
};

export {
    getAllProductReels,
    updateOrAddProductPage,
    deleteProductPage,
    getProductById,
    websiteProductShow,
    websiteProductClickReels
};
