import { ProductPageStory } from "../models/productPageStory.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { fetchProductPageDetails, getAllProducts } from "../utils/ProductPageHelper.js";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import { Customize } from "../models/customize.model.js";
import { ProductStatus } from "../models/productStaus.model.js";
import { FREE_PLAN, FREE_PLAN_MIN_LIMIT, STORY_CUSTOMIZE_DESIGN } from "../constant.js";
import { checkMonthlyViewLimit } from "../utils/WebsiteHelper.js";

const getAllProductStories = (req, res) => getAllProducts(req, res, "stories");

const updateOrAddProductPage = async (req, res) => {
    const { shop } = req.query;
    const { id } = req.params;
    const { selectedStory } = req.body;

    // Validate the required fields
    if (!id?.trim()) {
        return handleErrorResponse(res, "Product is required", 400);
    }

    if (!shop?.trim()) {
        return handleErrorResponse(res, "shop is required", 400);
    }

    if (!mongodbIdVerify(selectedStory)) {
        return handleErrorResponse(res, "Select the latest one stories is required", 400);
    }

    try {
        // Fetch subscription data
        const subscription = await scription(shop);
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // Check limit for free plans
        const uploadedReelCount = await ProductPageStory.countDocuments({
            shop: shop
        });

        if (subscription.planType === FREE_PLAN && uploadedReelCount >= FREE_PLAN_MIN_LIMIT) {
            return handleErrorResponse(
                res,
                `Upload limit reached. You can only create 1 product page stories with the ${subscription.planType}.`,
                400
            );
        }

        // Find or create/update product story
        const updateData = { shop: shop.trim(), productId: id, selectedStory };

        await ProductPageStory.findOneAndUpdate({ shop: shop.trim(), productId: id }, updateData, {
            upsert: true,
            new: true
        });

        return res.status(200).json({
            message: "Story successfully attached to the product"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to attach story. Please try again", 500);
    }
};

const getProductById = async (req, res) => {
    const { shop } = req.query;
    const { id } = req.params;

    // Validate required parameters
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }
    if (!id?.trim()) {
        return handleErrorResponse(res, "Product ID is required", 400);
    }

    try {
        // Fetch Shopify credentials
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { accessToken } = shopifyCredential;
        const { productData, error } = await fetchProductPageDetails(
            shop?.trim(),
            id,
            accessToken,
            ProductPageStory,
            "selectedStory"
        );

        if (error) {
            return handleErrorResponse(res, "Error fetching product details", 500);
        }

        // If selectedStory is present, fetch story details from StoryPlaylist
        let fullStory = null;
        if (!Array.isArray(productData?.selectedStory)) {
            fullStory = await StoryPlaylist.findById(productData.selectedStory).select(
                "title stories"
            );
        }

        // Build final response object
        const responseData = {
            id: productData.id,
            title: productData.title,
            handle: productData.handle,
            imageUrl: productData.imageUrl,
            selectedStory: fullStory ? fullStory : []
        };

        return res.status(200).json({
            message: "Product fetched successfully",
            data: responseData
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch product page stories", 500);
    }
};

const deleteProductPage = async (req, res) => {
    const { id } = req.params;

    if (!id?.trim()) {
        return handleErrorResponse(res, "Product is required", 400);
    }

    try {
        // find and delete the product page stories record
        const deletedProductPage = await ProductPageStory.findOneAndDelete({ productId: id });

        if (!deletedProductPage) {
            return handleErrorResponse(res, "No attached story found for this product", 404);
        }

        return res.status(200).json({
            message: "Product page story deleted successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Error deleting product page story", 500);
    }
};

const websiteProductStory = async (req, res) => {
    const { shopName, productId } = req.body;

    // Validate the required fields
    if (!shopName?.trim() || !productId) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    try {
        // Find Shopify credential for the shop
        const shopifyCredential = await credential(shopName);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // Check subscription plan
        const subscriptionPlan = await scription(shopName);
        if (!subscriptionPlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        // check monthly view limit
        const { allowed, error } = await checkMonthlyViewLimit(shopName, subscriptionPlan.planType);
        if (!allowed) {
            return handleErrorResponse(res, error, 400);
        }

        const productPageStatus = await ProductStatus.findOne({ shopName });
        let storyStatus = productPageStatus ? productPageStatus.storyStatus : true;

        if (!storyStatus) {
            return handleErrorResponse(
                res,
                "Product page story are not enabled for this shop",
                400
            );
        }

        const productData = await ProductPageStory.findOne({ productId, shop: shopName });
        if (!productData) {
            return handleErrorResponse(res, "Product story not found", 404);
        }

        const storyDetails = await StoryPlaylist.findById(productData.selectedStory).select(
            "-__v -createdAt -updatedAt -stories.selectedReels -stories.coverImageFileId -displayOn -priority -storyWidgetId"
        );

        if (!storyDetails || !storyDetails.isPublish) {
            return handleErrorResponse(res, "Story not found", 404);
        }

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
            _id: storyDetails._id,
            title: storyDetails.title,
            displayDevice: storyDetails.displayDevice,
            stories: storyDetails.stories.map((story) => ({
                coverImage: story.coverImage,
                highlightTitle: story.highlightTitle,
                id: story.id
            })),
            customizeSetting: customizeSettings
        };

        return res.status(200).json({
            message: "Product fetched successfully",
            data: filteredData
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch product story", 500);
    }
};

export {
    getAllProductStories,
    updateOrAddProductPage,
    deleteProductPage,
    getProductById,
    websiteProductStory
};
