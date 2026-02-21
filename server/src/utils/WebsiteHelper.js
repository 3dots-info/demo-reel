import { FREE_PLAN } from "../constant.js";
import { ButtonLink } from "../models/buttonLink.model.js";
import { MonthlyViewCount } from "../models/monthlyView.model.js";
import { Plan } from "../models/plans.model.js";
import { Quiz } from "../models/quiz.model.js";
import { Reel } from "../models/reel.model.js";
import { fetchReelClickProductDetails, getProductHandleOnly } from "./PlaylistHelper.js";
import { ShopifyObject } from "./Shopify.js";

// product page reel and reel pops click record data helper
export async function fetchReelsDetails(productReels, shopifyCredential) {
    try {
        const shopify = ShopifyObject(shopifyCredential.shop, shopifyCredential.accessToken);

        const reelsData = await Promise.all(
            productReels.map(async (productReel) => {
                let interactionType = productReel.interaction;
                let buttonLinkData = null,
                    quizData = null,
                    productDetails = null;

                if (interactionType === "buttonLink") {
                    buttonLinkData = await ButtonLink.findOne({
                        _id: productReel.buttonLinkId
                    }).select("-reelId -__v -createdAt -updatedAt -_id");
                }

                if (interactionType === "quiz") {
                    quizData = await Quiz.findOne({ _id: productReel.quizeId }).select(
                        "-reelId -__v -createdAt -updatedAt -_id"
                    );

                    if (quizData) {
                        await Promise.all(
                            quizData.answers.map(async (answer) => {
                                if (answer.action === "video" && answer.selectedId.length > 0) {
                                    const video = await Reel.findOne({
                                        _id: answer.selectedId[0]
                                    }).select("reelUploadLink");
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

                if (interactionType === "tagProduct" && productReel.productIds?.length) {
                    productDetails = await fetchReelClickProductDetails(
                        shopify,
                        productReel.productIds
                    );
                }

                return {
                    _id: productReel._id,
                    reelLink: productReel.reelUploadLink,
                    interactionType: productReel.interaction,
                    buttonLinkData: buttonLinkData,
                    quizData: quizData,
                    productDetails: productDetails,
                    creatorDetails: {
                        creatorThumbnailUrl: productReel?.creatorThumbnailUrl,
                        creatorStatus: productReel?.creatorStatus,
                        creatorName: productReel?.creatorName,
                        creatorProfileLink: productReel?.creatorProfileLink
                    }
                };
            })
        );

        return reelsData;
    } catch (error) {
        console.error("fetchReelsDetails failed:", err.message);
        return [];
    }
}

// Monthly view count (defaults to 0 if not found)
export async function getCurrentMonthViewCount(shopName) {
    try {
        const trimmedShop = shopName.trim();
        const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"

        const monthlyViews = await MonthlyViewCount.findOne({
            shopName: trimmedShop,
            month: currentMonth
        });

        return monthlyViews?.viewCount || 0;
    } catch (error) {
        return 0;
    }
}

//  Check if the shop has exceeded its monthly view limit
export async function checkMonthlyViewLimit(shopName, planType) {
    try {
        const planDetails = await Plan.findOne({ planType });
        if (!planDetails) {
            return { allowed: false, error: "Plan details not found" };
        }

        const monthlyView = await getCurrentMonthViewCount(shopName);
        if (monthlyView > planDetails.viewLimit) {
            return {
                allowed: false,
                error: "Your current plan view limit reached. Upgrade to get more views."
            };
        }

        return { allowed: true };
    } catch (err) {
        console.error("Error checking monthly view limit:", err);
        return { allowed: false, error: "Failed to check monthly view limit" };
    }
}

// water mark if plan is free
export async function isWaterMark(planType) {
    let waterMark = false;

    if (planType?.trim() === FREE_PLAN) {
        waterMark = true;
    }
    return waterMark;
}