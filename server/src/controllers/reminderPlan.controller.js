import { config } from "dotenv";
config();
import moment from "moment";
import { Reminder } from "../models/reminder.model.js";
import { Subscription } from "../models/subScription.model.js";
import { credential, handleErrorResponse } from "../utils/ApiError.js";
import cron from "node-cron";
import {
    emailSubject,
    hundredPercentViewEmailContent,
    hundredPercentViewEmailSubject,
    seventyPercentViewEmailContent,
    seventyPercentViewEmailSubject,
    sendEmail,
    userEmailContent
} from "../utils/EmailService.js";
import { FREE_PLAN, VERIFY_APP } from "../constant.js";
import { Review } from "../models/review.model.js";
import { getCurrentMonthViewCount } from "../utils/WebsiteHelper.js";
import { User } from "../models/userInfo.model.js";
import { MonthlyViewCount } from "../models/monthlyView.model.js";
import { getShopOwnerName } from "../utils/SubScriptionHelper.js";
import { Reel } from "../models/reel.model.js";

const setReminder = async (req, res) => {
    const { shop } = req.params;
    const { email, reminderDate } = req.body;

    // validate required parameters
    if (!shop?.trim() || !email?.trim() || !reminderDate?.trim()) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return handleErrorResponse(res, "Invalid email format", 400);
    }

    if (email?.trim()?.toLowerCase() === process.env.EMAIL_USER) {
        return handleErrorResponse(res, "Enter a valid email address", 400);
    }

    try {
        // Check shop exists
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        // validate date
        const today = new Date();
        const inputDate = new Date(reminderDate);

        if (isNaN(inputDate?.getTime())) {
            return handleErrorResponse(res, "Invalid date format. Use YYYY-MM-DD", 400);
        }

        if (inputDate < today) {
            return handleErrorResponse(res, "Reminder date must be in the future", 400);
        }

        const subscription = await Subscription.findOne({ shopName: shop }).select("planType");
        if (!subscription) {
            return handleErrorResponse(res, "Please select a subscription plan", 400);
        }

        if (subscription.planType === FREE_PLAN) {
            return handleErrorResponse(
                res,
                "Choose a paid plan to activate this reminder feature",
                400
            );
        }

        const existingReminder = await Reminder.findOne({ email, reminderDate });
        if (existingReminder) {
            return handleErrorResponse(
                res,
                "You already have a reminder scheduled for this date",
                400
            );
        }
        // create a new record
        await Reminder.create({ shop, email, reminderDate, planType: subscription.planType });

        return res.status(201).json({ message: "Reminder set successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to set reminder", 500);
    }
};

const checkReminders = async () => {
    try {
        //  Find reminders
        const today = moment(new Date()).format("YYYY-MM-DD");
        const reminders = await Reminder.find({ reminderDate: today });

        if (!reminders?.length) {
            console.log("No reminders scheduled for today.");
            return;
        }

        for (const reminder of reminders) {
            try {
                // sending reminder notification
                const result = await sendEmail(
                    emailSubject,
                    reminder.email,
                    "",
                    userEmailContent(reminder.shop, reminder.planType, reminder.reminderDate)
                );

                if (result.success) {
                    console.log(`Reminder mail sent to: ${reminder.shop} (${reminder.email})`);
                } else {
                    console.warn(`Reminder failed for ${reminder.shop}: ${result.error}`);
                }
            } catch (innerErr) {
                // ek reminder fail ho to dusra stop na ho
                console.error(`Error processing reminder for ${reminder.shop}:`, innerErr.message);
            }
        }
    } catch (error) {
        console.error("Reminder job error:", error.message);
    }
};

const viewUsageReminders = async () => {
    try {
        // Only fetch required fields for performance
        const shopPlans = await Subscription.find({ status: "active" })
            .select("shopName viewLimit planType")
            .lean();

        if (!shopPlans?.length) {
            console.log("No active shop plans found.");
            return;
        }

        const currentMonth = new Date().toISOString().slice(0, 7);
        const currentYear = new Date().getFullYear();

        // Batch size to avoid memory spike (e.g., 100 shops per batch)
        const batchSize = 100;

        for (let i = 0; i < shopPlans.length; i += batchSize) {
            const batch = shopPlans.slice(i, i + batchSize);

            // Process shops in parallel inside the batch
            await Promise.all(
                batch.map(async (planRecord) => {
                    try {
                        const trimmedShop = planRecord.shopName?.trim();
                        if (!trimmedShop) return;

                        // Fetch data in parallel
                        const [shopData, welcomeData, totalViews, monthlyRecord] =
                            await Promise.all([
                                credential(trimmedShop),
                                User.findOne({ storeUrl: trimmedShop }).lean(),
                                getCurrentMonthViewCount(trimmedShop),
                                MonthlyViewCount.findOne({
                                    shopName: trimmedShop,
                                    month: currentMonth
                                })
                            ]);

                        if (!shopData || !monthlyRecord) return;

                        // Fetch shop owner name
                        const shopOwnerName = await getShopOwnerName(
                            trimmedShop,
                            shopData.accessToken
                        );

                        const seventyPercent = Number(planRecord.viewLimit) * 0.7;
                        const hundredPercent = Number(planRecord.viewLimit);

                        // Skip if views < 70% (fast exit, no DB write)
                        if (totalViews < seventyPercent) return;

                        // 100% usage reminder
                        if (totalViews >= hundredPercent && !monthlyRecord?.finalViewEmailSent) {
                            const usedPercent = 100;

                            const result = await sendEmail(
                                hundredPercentViewEmailSubject,
                                shopData?.email || welcomeData?.email,
                                "",
                                hundredPercentViewEmailContent(
                                    trimmedShop,
                                    shopOwnerName,
                                    usedPercent,
                                    planRecord.planType,
                                    currentYear,
                                    hundredPercent
                                )
                            );

                            if (result.success) {
                                await MonthlyViewCount.updateOne(
                                    { _id: monthlyRecord._id },
                                    { $set: { finalViewEmailSent: true } }
                                );
                                console.log(`100% views usage mail sent → ${trimmedShop}`);
                            }
                        }
                        // 70% usage reminder
                        else if (
                            totalViews >= seventyPercent &&
                            !monthlyRecord?.reminderViewEmailSent
                        ) {
                            const usedPercent = 70;

                            const result = await sendEmail(
                                seventyPercentViewEmailSubject,
                                shopData?.email || welcomeData?.email,
                                "",
                                seventyPercentViewEmailContent(
                                    trimmedShop,
                                    shopOwnerName,
                                    usedPercent,
                                    planRecord.planType,
                                    currentYear,
                                    hundredPercent
                                )
                            );

                            if (result.success) {
                                await MonthlyViewCount.updateOne(
                                    { _id: monthlyRecord._id },
                                    { $set: { reminderViewEmailSent: true } }
                                );
                                console.log(
                                    `${usedPercent}% views usage mail sent → ${trimmedShop}`
                                );
                            }
                        }
                    } catch (err) {
                        console.error(`Error for shop ${planRecord.shopName}:`, err.message);
                    }
                })
            );
        }
    } catch (err) {
        console.error("Plan usage reminder job error:", err.message);
    }
};

// Runs at 00:00, 06:00, 12:00, 18:00 every day
cron.schedule("0 */6 * * *", async () => {
    console.log("Checking views usage reminders (every 6 hours)...");
    await viewUsageReminders();
});

// Cron Job to Auto Run Daily at 9 AM
cron.schedule("0 9 * * *", async () => {
    console.log("Checking reminders at 9 AM...");
    await checkReminders();
});

// app review create function
const createAppReview = async (req, res) => {
    const { name, rating, review, key } = req.body;

    // validate body data
    if ([name, rating, review].some((item) => item === undefined || item === null)) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    try {
        if (VERIFY_APP !== key) {
            return handleErrorResponse(res, "Unauthorized request", 401);
        }

        // create a new plan
        const reviewData = await Review.create({
            name,
            rating,
            review
        });

        return res.status(200).json({
            message: "Review create successfully",
            data: reviewData
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to create review", 500);
    }
};

const getReviewList = async (req, res) => {
    try {
        const reviews = await Review.aggregate([
            {
                $sort: { rating: -1 }
            },
            {
                $setWindowFields: {
                    sortBy: { rating: -1 }, // Sorting by rating
                    output: {
                        id: { $documentNumber: {} } // Generates a sequential number
                    }
                }
            },
            {
                $project: {
                    createdAt: 0,
                    updatedAt: 0,
                    __v: 0,
                    _id: 0
                }
            }
        ]);

        return res.status(200).json({ message: "Reviews fetched", data: reviews });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch review", 500);
    }
};

// remove old views and impressions data for past month
const oldViewsAndImpressionRemove = async () => {
    try {
        const now = new Date();
        let oneMonthAgo = new Date();
        oneMonthAgo.setMonth(now.getMonth() - 1);

        // Format cutoff as YYYY-MM-DD
        const cutoffDateStr = oneMonthAgo.toISOString().split("T")[0];
        console.log(`Cleaning up records older than ${cutoffDateStr}`);

        // Fetch only reels with data to clean (minimizes DB load)
        const reelsCursor = Reel.find(
            {
                $or: [
                    { "dailyViews.0": { $exists: true } },
                    { "dailyImpressions.0": { $exists: true } }
                ]
            },
            "_id dailyViews dailyImpressions"
        )
            .lean()
            .cursor(); // Stream results instead of loading all at once

        const bulkOps = [];
        let processedCount = 0;
        let errorCount = 0;

        // Process each reel efficiently using cursor iteration (low memory)
        for await (const reel of reelsCursor) {
            try {
                const newDailyViews = reel?.dailyViews?.filter(
                    (entry) => entry?.date >= cutoffDateStr
                );

                const newDailyImpressions = reel?.dailyImpressions?.filter(
                    (entry) => entry?.date >= cutoffDateStr
                );

                bulkOps.push({
                    updateOne: {
                        filter: { _id: reel._id },
                        update: {
                            $set: {
                                dailyViews: newDailyViews,
                                dailyImpressions: newDailyImpressions
                            }
                        }
                    }
                });

                // Run bulkWrite in batches of 100 for efficiency
                if (bulkOps.length >= 100) {
                    await Reel.bulkWrite(bulkOps);
                    processedCount += bulkOps.length;
                    bulkOps.length = 0; // clear array
                }
            } catch (innerErr) {
                errorCount++;
            }
        }

        // Write remaining operations
        if (bulkOps.length > 0) {
            try {
                await Reel.bulkWrite(bulkOps);
                processedCount += bulkOps.length;
            } catch (finalErr) {
                console.error("Error writing remaining bulk operations:", finalErr.message);
            }
        }

        console.log(
            `Weekly cleanup completed — Total processed: ${processedCount}, Errors: ${errorCount}`
        );
    } catch (error) {
        console.error("Fatal error during reel stats cleanup:", error.message);
    } finally {
        console.log("Reel stats cleanup job finished");
    }
};

// Run cleanup on the 4st day of every month at 9 AM
cron.schedule("0 9 4 * *", async () => {
    console.log("Running monthly Reel cleanup (4st day, 9 AM)...");
    await oldViewsAndImpressionRemove();
});

export { setReminder, createAppReview, getReviewList };
