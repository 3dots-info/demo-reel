import { ShopifyCredential } from "../models/credential.model.js";
import { Subscription } from "../models/subScription.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";
import { Reel } from "../models/reel.model.js";
import cron from "node-cron";
import { Plan } from "../models/plans.model.js";
import { cancelSubscriptionAndUpdate } from "../utils/SubScriptionHelper.js";
import {
    FREE_PLAN,
    FREE_PLAN_MAX_LIMIT,
    FREE_PLAN_MIN_LIMIT,
    PLAN_LIMITS,
    VERIFY_APP
} from "../constant.js";
import { Time } from "../models/viewsOverTime.model.js";
import { deleteFileFromShopify } from "../utils/ReelApiValidation.js";
import { ButtonLink } from "../models/buttonLink.model.js";
import { Playlist } from "../models/playList.model.js";
import { ProductPageReels } from "../models/productPage.model.js";
import { ProductPageStory } from "../models/productPageStory.model.js";
import { Quiz } from "../models/quiz.model.js";
import { ReelPops } from "../models/reelsPops.model.js";
import { StoryPlaylist } from "../models/storyplaylist.model.js";
import moment from "moment";
import { User } from "../models/userInfo.model.js";
import { MonthlyViewCount } from "../models/monthlyView.model.js";
import { getCurrentMonthViewCount } from "../utils/WebsiteHelper.js";

const plansCreate = async (req, res) => {
    const {
        planType,
        price,
        trial_days,
        recurring_days,
        videoLimit,
        viewLimit,
        analytics,
        additionalViewCost,
        text,
        level,
        key
    } = req.body;

    // validate body data
    if (
        [
            planType,
            price,
            trial_days,
            recurring_days,
            videoLimit,
            viewLimit,
            analytics,
            additionalViewCost,
            text,
            level
        ].some((item) => item === undefined || item === null)
    ) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    try {
        if (VERIFY_APP !== key) {
            return handleErrorResponse(res, "Unauthorized request", 401);
        }

        // create a new plan
        const plans = await Plan.create({
            planType,
            price,
            trial_days,
            recurring_days,
            videoLimit,
            viewLimit,
            analytics,
            additionalViewCost,
            text,
            level
        });

        return res.status(200).json({
            message: "Plan create successfully",
            data: plans
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to create plan", 500);
    }
};

const planList = async (req, res) => {
    try {
        const plans = await Plan.find()
            .select("-updatedAt -createdAt -__v")
            .sort({ videoLimit: 1 });

        return res.status(200).json({
            message: "Plan Fetched successfully",
            data: plans
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch plan", 500);
    }
};

const chooseSubScriptionPlan = async (req, res) => {
    const { shop, planType, interval } = req.body;

    // validate request data
    if (!shop?.trim() || !planType?.trim()) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    const validInterval = interval?.trim()?.toUpperCase();
    if (!["ANNUAL", "EVERY_30_DAYS"].includes(validInterval)) {
        return handleErrorResponse(res, "Please enter a valid time interval.", 400);
    }

    const trimPlanType = planType.trim();
    const trimShop = shop.trim();
    try {
        const plan = await Plan.findOne({ planType: trimPlanType });
        if (!plan) {
            return handleErrorResponse(res, "Plan not found", 404);
        }

        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const subData = await Subscription.findOne({
            shopName: trimShop,
            planType: trimPlanType,
            interval: validInterval,
            status: "active"
        });

        if (subData) {
            return handleErrorResponse(
                res,
                "This plan is already active for your account. Please choose another plan",
                400
            );
        }

        // if annual so price * 12 (with 25% or 30% discount) other wise monthly price
        const monthlyPrice = plan.price;
        const discountRate = trimShop === "quickstart-396d6346.myshopify.com" ? 0.3 : 0.25;
        const annualMonthlyPrice = monthlyPrice * (1 - discountRate);
        const price = validInterval === "ANNUAL" ? annualMonthlyPrice * 12 : plan.price;
        
        // old logic fix 25%
        // const price = validInterval === "ANNUAL" ? plan.annualPrice * 12 : plan.price;

        // Check for existing subscriptions
        const subscriptionRecord = await Subscription.findOne({
            shopName: trimShop,
            planType: trimPlanType
        });

        let trialDays = null;

        if (subscriptionRecord) {
            trialDays = subscriptionRecord.trial_days;
        } else {
            trialDays = plan.trial_days;
        }

        if (trimPlanType === FREE_PLAN) {
            try {
                const allowedReels = FREE_PLAN_MAX_LIMIT;
                const totalReels = await Reel.countDocuments({ shopName: trimShop });
                const nowUnix = Math.floor(Date.now() / 1000);

                // Cancel old subscription FIRST
                const paidPlan = await Subscription.findOne({
                    shopName: trimShop,
                    planType: { $ne: FREE_PLAN }
                });

                if (paidPlan) {
                    const result = await cancelSubscriptionAndUpdate(shopifyCredential, paidPlan);
                    if (!result.success) {
                        return handleErrorResponse(res, "Failed to cancel subscription", 500);
                    }
                }

                // Cleanup collections
                const isDelete = await cleanupCollections(
                    trimShop,
                    shopifyCredential.accessToken,
                    res
                );
                if (!isDelete) {
                    return handleErrorResponse(res, "Failed to cleanup collections", 500);
                }

                // Delete extra reels if needed
                if (totalReels > allowedReels) {
                    const oldReels = await Reel.find({ shopName: trimShop })
                        .sort({ createdAt: 1 })
                        .limit(totalReels - allowedReels);

                    const isReelDeletionSuccessful = await deleteExcessReels(
                        oldReels,
                        allowedReels,
                        trimShop,
                        shopifyCredential.accessToken,
                        res
                    );

                    if (!isReelDeletionSuccessful) {
                        return handleErrorResponse(res, "Failed to delete excess reels", 500);
                    }
                }

                // Finally update subscription
                await Subscription.findOneAndUpdate(
                    { shopName: trimShop },
                    {
                        planType: plan.planType,
                        price: plan.price,
                        status: "active",
                        videoLimit: plan.videoLimit,
                        viewLimit: plan.viewLimit,
                        analytics: false,
                        planTimestamps: new Date(),
                        trial_days: 0,
                        chargeId: "",
                        usageChargeId: "",
                        trialEndDate: 0,
                        subscriptionEndDate: nowUnix + 30 * 24 * 60 * 60 // current + 30 days
                    },
                    { upsert: true }
                );

                // reset current monthly view if exist
                const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"

                await MonthlyViewCount.updateOne(
                    { shopName: trimShop, month: currentMonth },
                    { $set: { viewCount: 0 } }
                );

                return res.status(200).json({ message: "Free plan activated successfully." });
            } catch (error) {
                return handleErrorResponse(res, "Failed to activate Free Plan", 500);
            }
        } else {
            const returnUrl = `http://localhost:8000/api/sub-scription/plan-confirmation?shop=${trimShop}&planType=${trimPlanType}&interval=${validInterval}`;

            const mutation = `mutation {
        appSubscriptionCreate(
          name: "${plan.planType}",
          returnUrl: "${returnUrl}",
          trialDays: ${trialDays},
          test: true,
          lineItems: [
            {
              plan: {
                appRecurringPricingDetails: {
                  price: {
                    amount: ${parseFloat(price)},
                    currencyCode: USD
                  }
                    interval: ${validInterval}
                }
              }
            }
          ]
        ) {
          userErrors {
            field,
            message
          },
          confirmationUrl,
          appSubscription {
            id,
            lineItems {
              id,
              plan {
                pricingDetails {
                  __typename
                }
              }
            }
          }
        }
      }`;

            // Call Shopify Admin API
            const response = await fetch(`https://${trimShop}/admin/api/2025-10/graphql.json`, {
                method: "POST",
                headers: {
                    "X-Shopify-Access-Token": shopifyCredential.accessToken,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ query: mutation })
            });

            if (!response.ok) {
                return handleErrorResponse(
                    res,
                    `Shopify API returned status ${response.status}`,
                    500
                );
            }

            const result = await response.json();

            // Check for errors in the response structure
            if (result.errors) {
                return handleErrorResponse(
                    res,
                    `Shopify API returned errors: ${JSON.stringify(result.errors)}`,
                    500
                );
            }

            if (result.data?.appSubscriptionCreate?.userErrors?.length) {
                return handleErrorResponse(
                    res,
                    result.data.appSubscriptionCreate.userErrors[0].message,
                    400
                );
            }

            if (!result?.data?.appSubscriptionCreate?.confirmationUrl) {
                return handleErrorResponse(res, "Failed to generate confirmation URL", 500);
            }

            const confirmationUrl = result?.data?.appSubscriptionCreate?.confirmationUrl;

            return res.status(200).json({
                message: "Plan confirmation URL sent successfully",
                data: confirmationUrl
            });
        }
    } catch (error) {
        return handleErrorResponse(res, "Failed to choose plan", 500);
    }
};

const planConfirmation = async (req, res) => {
    const { charge_id, shop, planType, interval } = req.query;

    if (!shop?.trim() || !planType?.trim() || !charge_id) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    const validInterval = interval?.trim()?.toUpperCase();
    if (!["ANNUAL", "EVERY_30_DAYS"].includes(validInterval)) {
        return handleErrorResponse(res, "Please enter a valid time interval.", 400);
    }

    const trimShop = shop.trim();
    const trimPlanType = planType.trim();

    try {
        // find store credentials
        const shopifyCredential = await credential(trimShop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const url = `https://${trimShop}/admin/api/2025-10/recurring_application_charges/${charge_id}.json`;
        // Fetch charge details using REST API
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "X-Shopify-Access-Token": shopifyCredential.accessToken,
                "Content-Type": "application/json"
            }
        });

        // Check if the response is successful (status 200)
        if (!response.ok) {
            return handleErrorResponse(
                res,
                `API request failed with status: ${response.status}`,
                500
            );
        }

        const result = await response.json();
        const charge = result?.recurring_application_charge;

        if (!charge) {
            return handleErrorResponse(
                res,
                "Charge data is missing or malformed in the response.",
                500
            );
        }

        // declined for cancel
        if (charge.status === "active") {
            // for totalinvestment
            const isTrial = charge.trial_days > 0;
            const trialEnded =
                Date.now() > new Date(charge.created_at).getTime() + charge.trial_days * 86400000;
            const isPaid = !isTrial || trialEnded;

            const trialEndDateInSeconds =
                Math.floor(Date.now() / 1000) + charge.trial_days * 24 * 60 * 60;

            // Add 30 days to the trial end date
            const subscriptionEndDate = trialEndDateInSeconds + 30 * 24 * 60 * 60;

            // Get plan details
            const plan = await Plan.findOne({ planType: trimPlanType });
            if (!plan) {
                return handleErrorResponse(res, "Plan not found", 404);
            }

            const subscription = await Subscription.findOne({ shopName: trimShop });
            const previousPlanType = subscription?.planType;

            // if annual plan select so default 25% discount but same store 30% discount give
            const monthlyPrice = plan.price;
            const discountRate = trimShop === "quickstart-396d6346.myshopify.com" ? 0.3 : 0.25;
            const annualMonthlyPrice = parseFloat((monthlyPrice * (1 - discountRate)).toFixed(2));
            const price = validInterval === "ANNUAL" ? annualMonthlyPrice : plan.price;

            // old logic fix 25%
            // const price = validInterval === "ANNUAL" ? plan.annualPrice : plan.price;

            let isModifyPlan = true;

            if (
                (trimPlanType === "Basic Plan" && previousPlanType === "Free Plan") ||
                (trimPlanType === "Growth Plan" && previousPlanType === "Free Plan") ||
                (trimPlanType === "Advance Plan" && previousPlanType === "Free Plan")
            ) {
                // Free to Basic: No deletion
                const updateSet = {
                    planType: plan.planType,
                    price: price,
                    trial_days: charge.trial_days,
                    chargeId: charge.id,
                    status: charge.status,
                    videoLimit: plan.videoLimit,
                    viewLimit: plan.viewLimit,
                    additionalViewCost: plan.additionalViewCost,
                    trialEndDate: trialEndDateInSeconds,
                    planTimestamps: new Date(),
                    subscriptionEndDate,
                    interval: validInterval
                };

                const updateOp = { $set: updateSet };
                // Conditionally apply totalInvestment increment
                if (isPaid) {
                    updateOp.$inc = { totalInvestment: price };
                }

                // Now call update
                await Subscription.findOneAndUpdate({ shopName: trimShop }, updateOp, {
                    upsert: true
                });

                isModifyPlan = false;
            }

            if (
                (previousPlanType === "Advance Plan" && trimPlanType === "Growth Plan") ||
                (previousPlanType === "Advance Plan" && trimPlanType === "Basic Plan") ||
                (previousPlanType === "Growth Plan" && trimPlanType === "Basic Plan") ||
                (previousPlanType === "Growth Plan" && trimPlanType === "Advance Plan") ||
                (previousPlanType === "Basic Plan" && trimPlanType === "Growth Plan") ||
                (previousPlanType === "Basic Plan" && trimPlanType === "Advance Plan")
            ) {
                const allowedReels = PLAN_LIMITS[trimPlanType];
                const totalReels = await Reel.countDocuments({ shopName: trimShop });

                if (totalReels > allowedReels) {
                    const oldReels = await Reel.find({ shopName: trimShop })
                        .sort({ createdAt: 1 })
                        .limit(totalReels - allowedReels);

                    const isReelDeletionSuccessful = await deleteExcessReels(
                        oldReels,
                        allowedReels,
                        trimShop,
                        shopifyCredential.accessToken,
                        res
                    );

                    if (!isReelDeletionSuccessful) {
                        return handleErrorResponse(res, "Failed to delete excess reels", 500);
                    }
                }

                const updateSet = {
                    planType: plan.planType,
                    price: price,
                    trial_days: charge.trial_days,
                    chargeId: charge.id,
                    status: charge.status,
                    videoLimit: plan.videoLimit,
                    viewLimit: plan.viewLimit,
                    additionalViewCost: plan.additionalViewCost,
                    trialEndDate: trialEndDateInSeconds,
                    planTimestamps: new Date(),
                    subscriptionEndDate,
                    interval: validInterval
                };

                const updateOp = { $set: updateSet };

                // Conditionally apply totalInvestment increment
                if (isPaid) {
                    updateOp.$inc = { totalInvestment: price };
                }

                // cancel old subscription plan
                if (previousPlanType !== FREE_PLAN) {
                    const result = await cancelSubscriptionAndUpdate(
                        shopifyCredential,
                        subscription
                    );

                    if (!result.success) {
                        return handleErrorResponse(
                            res,
                            "Failed to cancel subscription. Please try again later",
                            500
                        );
                    }
                }

                // Now call update
                await Subscription.findOneAndUpdate({ shopName: trimShop }, updateOp, {
                    upsert: true
                });

                isModifyPlan = false;
            }

            if (isModifyPlan) {
                // No plan change, just update limits
                const updateSet = {
                    planType: plan.planType,
                    price: price,
                    trial_days: charge.trial_days,
                    chargeId: charge.id,
                    status: charge.status,
                    videoLimit: plan.videoLimit,
                    viewLimit: plan.viewLimit,
                    additionalViewCost: plan.additionalViewCost,
                    trialEndDate: trialEndDateInSeconds,
                    planTimestamps: new Date(),
                    subscriptionEndDate,
                    interval: validInterval
                };

                const updateOp = { $set: updateSet };

                // Conditionally apply totalInvestment increment
                if (isPaid) {
                    updateOp.$inc = { totalInvestment: price };
                }

                // cancel old subscription plan
                if (previousPlanType !== FREE_PLAN) {
                    const result = await cancelSubscriptionAndUpdate(
                        shopifyCredential,
                        subscription
                    );

                    if (!result.success) {
                        return handleErrorResponse(
                            res,
                            "Failed to cancel subscription. Please try again later",
                            500
                        );
                    }
                }

                // Now call update
                await Subscription.findOneAndUpdate({ shopName: trimShop }, updateOp, {
                    upsert: true
                });
            }

            const shopName = trimShop.substring(0, trimShop.indexOf("."));

            // reset current monthly view if exist
            const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"

            await MonthlyViewCount.updateOne(
                { shopName: trimShop, month: currentMonth },
                { $set: { viewCount: 0 } }
            );

            // redirect url of plan confirmation
            return res.redirect(
                `https://admin.shopify.com/store/${shopName}/apps/videovibehemraj/dashboard`
            );
        } else {
            const response = await fetch(url, {
                method: "DELETE",
                headers: {
                    "X-Shopify-Access-Token": shopifyCredential.accessToken,
                    "Content-Type": "application/json"
                }
            });

            if (response.ok) {
                console.log("Recurring application charge deleted successfully.");
            }

            return res.status(400).json({
                message: "Plan not approved"
            });
        }
    } catch (error) {
        return handleErrorResponse(res, "Failed to confirm charge", 500);
    }
};

// get user plan
const getPlans = async (req, res) => {
    const { shop } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Missing required parameters", 400);
    }

    try {
        const trimmedShop = shop.trim();

        // Find Shopify credentials and Subscription plan details in a single operation
        const [
            shopifyCredential,
            totalReel,
            shopifyPlan,
            totalPlaylist,
            totalStory,
            totalPPReel,
            totalPPStory,
            totalPops
        ] = await Promise.all([
            ShopifyCredential.findOne({ shop: trimmedShop }),
            Reel.countDocuments({ shopName: trimmedShop }),
            Subscription.findOne({ shopName: trimmedShop }).select(
                "planType videoLimit status price trial_days createdAt interval viewLimit"
            ),
            Playlist.countDocuments({ shopName: trimmedShop }),
            StoryPlaylist.countDocuments({ shopName: trimmedShop }),
            ProductPageReels.countDocuments({ shop: trimmedShop }),
            ProductPageStory.countDocuments({ shop: trimmedShop }),
            ReelPops.countDocuments({ shop: trimmedShop })
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        let planData = shopifyPlan ? { ...shopifyPlan.toObject() } : {};

        if (Object.keys(planData).length > 0) {
            const planRecord = await Plan.findOne({ planType: planData?.planType }).select(
                "text viewLimit level"
            );

            let totalViews = 0;
            let reminderViews = false;
            let limitReached = false;

            let p_reached = false;
            let s_reached = false;
            let pp_r_reached = false;
            let pp_s_reached = false;
            let rp_reached = false;
            let reel_reached = false;

            // free plan widget check
            if (planData?.planType === FREE_PLAN) {
                p_reached = totalPlaylist >= FREE_PLAN_MIN_LIMIT;
                s_reached = totalStory >= FREE_PLAN_MIN_LIMIT;
                pp_r_reached = totalPPReel >= FREE_PLAN_MIN_LIMIT;
                pp_s_reached = totalPPStory >= FREE_PLAN_MIN_LIMIT;
                rp_reached = totalPops >= FREE_PLAN_MIN_LIMIT;
            }

            // Reel library upload video limit
            reel_reached = totalReel >= planData.videoLimit;

            // get current month view count
            totalViews = await getCurrentMonthViewCount(trimmedShop);

            // reminder views limit
            const partTagValue = planRecord.viewLimit * 0.9; // 90% value of view limit
            if (Number(totalViews) > Number(partTagValue)) {
                reminderViews = true;
            }

            // 100% view
            if (Number(totalViews) > Number(planRecord.viewLimit)) {
                limitReached = true;
            }
            delete planData?.createdAt;

            planData.totalReel = totalReel;
            planData.viewLimit = planRecord.viewLimit;
            planData.totalViews = totalViews;
            planData.text = planRecord.text;
            planData.level = planRecord.level;
            planData.createdAt = moment(planData.createdAt).format("MMMM Do YYYY");
            planData.p_reached = p_reached;
            planData.s_reached = s_reached;
            planData.pp_r_reached = pp_r_reached;
            planData.pp_s_reached = pp_s_reached;
            planData.rp_reached = rp_reached;
            planData.reel_reached = reel_reached;
            planData.reminderViews = reminderViews;
            planData.limitReached = limitReached;
            planData.interval = planData?.interval ? planData.interval : "EVERY_30_DAYS";
        }

        // find welcome page data
        const isWelcome = await User.findOne({ storeUrl: trimmedShop });

        // Response with updated plan data
        return res.status(200).json({
            message: shopifyPlan
                ? "Subscription Plan data."
                : "No subscription plan selected for provided shop.",
            data: {
                plan: planData,
                isWelcome: isWelcome ? true : false
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Error fetching plans", 500);
    }
};

// cancel subscription plan
const cancelPlan = async (req, res) => {
    const { shop } = req.query;
    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop not found", 400);
    }

    let trimShop = shop.trim();
    try {
        const user = await credential(trimShop);
        if (!user) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const subscription = await Subscription.findOne({ shopName: trimShop });
        if (!subscription) {
            return handleErrorResponse(res, "Any subscription not found", 404);
        }

        // free plan subscription handle
        let result = { success: true };
        if (subscription.planType !== FREE_PLAN) {
            result = await cancelSubscriptionAndUpdate(user, subscription);
        }

        subscription.status = "cancelled";
        await subscription.save();

        if (result.success) {
            return res.status(200).json({ message: "subscription plan cancelled" });
        } else {
            return handleErrorResponse(
                res,
                "Failed to cancel subscription. Please try again later",
                500
            );
        }
    } catch (error) {
        return handleErrorResponse(res, "Failed to cancel sub-scription plan", 500);
    }
};

// Runs every day at 12:00 AM (midnight) server time.
// Reset views and update subscription end date
cron.schedule("0 0 * * *", async () => {
    try {
        const nowUnix = Math.floor(Date.now() / 1000);
        const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"

        const expiredSubs = await Subscription.find({
            subscriptionEndDate: { $lt: nowUnix }
        }).select("_id shopName");

        if (!expiredSubs.length) return;

        for (const sub of expiredSubs) {
            const shopName = sub.shopName;
            const newEnd = nowUnix + 30 * 24 * 60 * 60; // current + 30 days in secounds

            // Reset views and update subscription end date
            await Subscription.updateOne(
                { _id: sub._id },
                {
                    $set: {
                        subscriptionEndDate: newEnd
                    }
                }
            );

            // Reset MonthlyViewCount for the current month
            await MonthlyViewCount.updateOne(
                { shopName, month: currentMonth },
                { $set: { viewCount: 0 } },
                { upsert: true }
            );

            console.log(`Reset MonthlyViewCount for ${shopName}`);
        }
    } catch (error) {
        console.log("Failed to reset MonthlyViewCount and Subscription end date");
    }
});

async function deleteExcessReels(reelsToDelete, allowedReels, shopName, accessToken, res) {
    try {
        // Get latest allowedReels IDs & file IDs (to avoid deleting them)
        const latestReels = await Reel.find(
            { shopName },
            {
                shopifyFileId: 1,
                trimmedVideoShopifyFileId: 1,
                thumbnailFileId: 1,
                fullVideoPosterFileId: 1,
                trimVideoPosterFileId: 1,
                _id: 1
            }
        )
            .sort({ createdAt: -1 })
            .limit(allowedReels)
            .lean(); // lean for faster queries, returns plain objects

        const latestFileIds = new Set(
            latestReels
                .flatMap((r) => [
                    r.shopifyFileId,
                    r.trimmedVideoShopifyFileId,
                    r.thumbnailFileId,
                    r.fullVideoPosterFileId,
                    r.trimVideoPosterFileId
                ])
                .filter(Boolean)
        );

        // Delete each reel in parallel
        await Promise.all(
            reelsToDelete.map(async (reel) => {
                const reelIdStr = reel._id.toString();

                // Delete Shopify files if not part of latest
                const fileIdsToDelete = [
                    reel.shopifyFileId,
                    reel.trimmedVideoShopifyFileId,
                    reel.thumbnailFileId,
                    reel.fullVideoPosterFileId,
                    reel.trimVideoPosterFileId
                ].filter(Boolean);

                await Promise.all(
                    fileIdsToDelete.map(
                        async (fileId) =>
                            !latestFileIds.has(fileId) &&
                            deleteFileFromShopify(shopName, accessToken, fileId, res)
                    )
                );

                // Remove database records & references in parallel
                await Promise.all([
                    Time.deleteMany({ shopName, videoId: reel._id }),
                    ButtonLink.findOneAndDelete({ reelId: reel._id }),
                    Quiz.findOneAndDelete({ reelId: reel._id }),
                    Reel.findByIdAndDelete(reel._id),
                    Playlist.updateMany({ shopName }, { $pull: { videoDetails: reelIdStr } }),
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
                    )
                ]);
            })
        );

        return true;
    } catch (error) {
        console.error("deleteExcessReels error:", error.message);
        return false;
    }
}

async function cleanupCollections(shopName, accessToken, res) {
    try {
        // Collections where we keep only the latest doc per shop
        const collectionsToCleanup = [
            { model: Playlist, field: "shopName" },
            { model: ProductPageReels, field: "shop" },
            { model: ProductPageStory, field: "shop" },
            { model: ReelPops, field: "shop" }
        ];

        // Cleanup non-StoryPlaylist collections
        await Promise.all(
            collectionsToCleanup.map(async ({ model, field }) => {
                // Fetch all docs except the newest one (sorted by createdAt)
                const oldDocs = await model
                    .find({ [field]: shopName })
                    .sort({ createdAt: 1 }) // oldest first
                    .skip(1); // skip the latest one, delete the rest

                if (oldDocs.length) {
                    // Delete all old docs in parallel
                    await Promise.all(oldDocs.map((doc) => model.findByIdAndDelete(doc._id)));
                }
            })
        );

        // Cleanup StoryPlaylist (special case: file deletion too)
        const oldStoryPlaylists = await StoryPlaylist.find({ shopName: shopName })
            .sort({ createdAt: 1 }) // oldest first
            .skip(1); // skip the latest, delete the rest

        if (oldStoryPlaylists.length) {
            await Promise.all(
                oldStoryPlaylists.map(async (playlist) => {
                    // For each story inside playlist, check if fileId is unique → then delete from Shopify
                    await Promise.all(
                        playlist.stories.map(async ({ coverImageFileId }) => {
                            if (!coverImageFileId) return;

                            const duplicateFileId = await StoryPlaylist.exists({
                                "stories.coverImageFileId": coverImageFileId,
                                _id: { $ne: playlist._id }
                            });

                            if (!duplicateFileId) {
                                await deleteFileFromShopify(
                                    shopName,
                                    accessToken,
                                    coverImageFileId,
                                    res
                                );
                            }
                        })
                    );

                    // Finally delete the playlist itself
                    await StoryPlaylist.findByIdAndDelete(playlist._id);
                })
            );
        }

        return true;
    } catch (error) {
        console.error("cleanupCollections error:", error.message);
        return false;
    }
}

export { plansCreate, planList, chooseSubScriptionPlan, planConfirmation, getPlans, cancelPlan };
