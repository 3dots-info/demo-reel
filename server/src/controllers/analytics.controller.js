import { Subscription } from "../models/subScription.model.js";
import { credential, handleErrorResponse, mongodbIdVerify, scription } from "../utils/ApiError.js";
import { Reel } from "../models/reel.model.js";
import { Time } from "../models/viewsOverTime.model.js";
import { Analytics } from "../models/analytics.model.js";
import { calculateAnalytics, calculatePercentageChange } from "../utils/AnalyticsHelper.js";
import { FREE_PLAN } from "../constant.js";
import { fetchProductDetails } from "./product.controller.js";
import moment from "moment";
import { MonthlyViewCount } from "../models/monthlyView.model.js";

const countReelView = async (req, res) => {
    const { reelId, source } = req.body;

    // Validate required parameters early
    if (!mongodbIdVerify(reelId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    if (!source?.trim()) {
        return handleErrorResponse(res, "Missing required field `source`", 400);
    }

    try {
        // Fetch Reel + Shop + Subscription in parallel for speed
        const reelRecord = await Reel.findById(reelId).lean();
        if (!reelRecord) {
            return handleErrorResponse(res, "Reel not found", 404);
        }

        const [shopCredential, subscription] = await Promise.all([
            credential(reelRecord.shopName),
            scription(reelRecord.shopName)
        ]);

        if (!shopCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }
        if (!subscription) {
            return handleErrorResponse(res, "Please activate your subscription plan", 403);
        }

        // Compute date-related values once
        const now = new Date();
        const todayDate = now.toISOString().split("T")[0]; // YYYY-MM-DD
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const trialEndDate = new Date(subscription.trialEndDate * 1000);

        // Map view source to DB field
        const viewFieldMap = {
            playlist: "playlistView",
            story: "storyView",
            productPage: "productPageView",
            reelPop: "reelPopView",
            productPageStory: "productPageStoryView"
        };
        const fieldToUpdate = viewFieldMap[source];
        if (!fieldToUpdate) {
            return handleErrorResponse(res, "Invalid source value", 400);
        }

        // Prepare update object
        const viewUpdate = {
            $inc: {
                [fieldToUpdate]: 1,
                views: 1,
                [now <= trialEndDate || subscription.planType === FREE_PLAN
                    ? "trialViews"
                    : "billingViews"]: 1
            },
            $setOnInsert: { dailyViews: [] } // safety for new docs
        };

        // Update reel view counters in one atomic call
        const updatedReel = await Reel.findByIdAndUpdate(reelId, viewUpdate, {
            new: true,
            lean: true
        });

        // Update dailyViews in one smart query
        const dailyUpdateResult = await Reel.updateOne(
            { _id: reelId, "dailyViews.date": todayDate },
            { $inc: { "dailyViews.$.count": 1 } }
        );

        // If no dailyViews entry exists, push new
        if (dailyUpdateResult.matchedCount === 0) {
            await Reel.findByIdAndUpdate(reelId, {
                $push: { dailyViews: { date: todayDate, count: 1 } }
            });
        }

        // Update monthly views (with upsert)
        await MonthlyViewCount.findOneAndUpdate(
            { shopName: reelRecord.shopName, month: currentMonth },
            { $inc: { viewCount: 1 } },
            { upsert: true }
        );

        return res.status(200).json({
            success: true,
            reelViews: (updatedReel.trialViews || 0) + (updatedReel.billingViews || 0),
            message: "View count updated"
        });
    } catch (error) {
        return handleErrorResponse(res, "Could not update view count, Please retry", 500);
    }
};

const analytics = async (req, res) => {
    const { shop } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    try {
        const trimShop = shop.trim();

        // Run credential + subscription fetch in parallel
        const [shopifyCredential, subscription] = await Promise.all([
            credential(trimShop),
            Subscription.findOne({ shopName: trimShop })
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        const { currencyCode } = shopifyCredential;

        // Calculate analytics (parallel fetching already inside helper)
        const {
            totalOrders,
            totalRevenue,
            averageOrderValue,
            totalInvestment,
            roi,
            conversionRate
        } = await calculateAnalytics(shopifyCredential, subscription);

        // find top performing videos
        const topPerformingVideos = await Reel.aggregate([
            {
                $match: {
                    shopName: trimShop
                }
            },
            {
                $group: {
                    _id: null, // Grouping all records
                    totalRevenueSum: { $sum: "$totalRevenue" }, // Calculate the total sum of revenue
                    records: {
                        $push: {
                            totalRevenue: "$totalRevenue",
                            reelTitle: "$reelTitle"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalRevenueSum: { $round: ["$totalRevenueSum", 2] },
                    sortedRecords: {
                        $sortArray: {
                            input: "$records",
                            sortBy: { totalRevenue: -1 } // Sort descending by totalRevenue
                        }
                    }
                }
            },
            {
                $project: {
                    totalRevenueSum: 1,
                    top5Records: { $slice: ["$sortedRecords", 5] } // Take the top 5 sorted records
                }
            }
        ]);

        // Respond with analytics
        return res.status(200).json({
            message: "Analytics fetched successfully",
            data: {
                currency: currencyCode,
                totalOrders,
                totalRevenue: totalRevenue.toFixed(2),
                conversionRate,
                averageOrderValue,
                totalInvestment: totalInvestment.toFixed(2),
                ROI: roi,
                topPerformingVideos: topPerformingVideos ? topPerformingVideos[0] : {}
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch analytics", 500);
    }
};


const addToCartCount = async (req, res) => {
    const { id, source, productId } = req.body;

    if (!mongodbIdVerify(id)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    // Define valid sources and corresponding fields
    const sourceFields = {
        playlist: "playlistaddToCart",
        story: "storyaddToCart",
        productPage: "productPageReeladdToCart",
        productPageStory: "productPageStoryaddToCart",
        reelPop: "reelPopaddToCart"
    };

    if (!source?.trim() || !sourceFields[source]) {
        return handleErrorResponse(res, "Invalid source found", 400);
    }

    if (!productId?.trim()) {
        return handleErrorResponse(res, "Please provide a valid Product ID", 400);
    }

    try {
        // Reel counter update
        const reelRecord = await Reel.findByIdAndUpdate(
            id,
            { $inc: { [sourceFields[source]]: 1 } },
            { new: true }
        );

        if (!reelRecord) {
            return handleErrorResponse(res, "Record not found", 404);
        }

        // Date prep
        const todayDate = new Date().toISOString().split("T")[0];

        const analyticsEntry = await Analytics.findOne({ shop: reelRecord.shopName });

        if (analyticsEntry) {
            let dailyRevenueEntry = analyticsEntry.dailyRevenue.find((entry) => {
                return new Date(entry.date).toISOString().split("T")[0] === todayDate;
            });

            if (dailyRevenueEntry) {
                // Find the product inside productRevenues array
                let productEntry = dailyRevenueEntry.productRevenues.find(
                    (p) => p.productId === productId
                );

                if (productEntry) {
                    productEntry.addToCartCount = (productEntry.addToCartCount || 0) + 1;
                } else {
                    // Add a new entry if product does not exist
                    dailyRevenueEntry.productRevenues.push({
                        productId,
                        addToCartCount: 1
                    });
                }

                // Update in MongoDB
                await Analytics.updateOne(
                    { shop: reelRecord.shopName, "dailyRevenue.date": todayDate },
                    {
                        $set: {
                            "dailyRevenue.$.productRevenues": dailyRevenueEntry.productRevenues
                        }
                    }
                );
            } else {
                // If today's revenue entry does not exist, create a new one
                await Analytics.updateOne(
                    { shop: reelRecord.shopName },
                    {
                        $push: {
                            dailyRevenue: {
                                date: todayDate,
                                productRevenues: [{ productId, addToCartCount: 1 }]
                            }
                        }
                    }
                );
            }
        } else {
            await Analytics.updateOne(
                { shop: reelRecord.shopName },
                {
                    $push: {
                        dailyRevenue: {
                            date: todayDate,
                            productRevenues: [{ productId, addToCartCount: 1 }]
                        }
                    }
                },
                {
                    upsert: true
                }
            );
        }

        return res.status(200).json({
            message: "Cart update successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update cart", 500);
    }
};

const videoTime = async (req, res) => {
    const { videoId, duration, shopName } = req.body;

    if (!duration || !shopName?.trim()) {
        return handleErrorResponse(res, "Missing required fields", 400);
    }

    if (!mongodbIdVerify(videoId)) {
        return handleErrorResponse(res, "Invalid ObjectId", 400);
    }

    try {
        const trimmedName = shopName?.trim();

        // Run credential + subscription check in parallel
        const [shopData, isActivePlan] = await Promise.all([
            credential(trimmedName),
            scription(trimmedName)
        ]);

        if (!shopData) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        if (!isActivePlan) {
            return handleErrorResponse(res, "Please activate your subscription plan", 400);
        }

        const reelInfo = await Reel.findById({ _id: videoId });
        if (!reelInfo) {
            return handleErrorResponse(res, "Video not found", 404);
        }

        // create a new record
        await Time.create({
            videoId,
            duration,
            shopName: trimmedName,
            created: Math.floor(Date.now() / 1000)
        });

        return res.status(201).json({
            message: "View entry created successfully"
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to update view", 500);
    }
};

const videoTimeList = async (req, res) => {
    const { startDate, endDate, shopName } = req.query;

    if (!startDate || !endDate) {
        return handleErrorResponse(res, "Please select a date range", 400);
    }

    if (!shopName?.trim()) {
        return handleErrorResponse(res, "Shop query is required", 400);
    }

    try {
        const startTimestamp = Math.floor(new Date(startDate).getTime() / 1000);
        const endTimestamp = Math.floor(
            new Date(new Date(endDate).setHours(23, 59, 59, 999)).getTime() / 1000
        );

        const analytics = await Time.aggregate(
            [
                {
                    $match: {
                        created: { $gte: startTimestamp, $lte: endTimestamp },
                        shopName: shopName.trim()
                    }
                },
                {
                    $project: {
                        duration: 1,
                        createdDate: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: { $toDate: { $multiply: ["$created", 1000] } }
                            }
                        }
                    }
                },
                {
                    $group: {
                        _id: "$createdDate",
                        totalDuration: { $sum: "$duration" }
                    }
                },
                { $sort: { _id: 1 } },
                {
                    $group: {
                        _id: null,
                        analytics: {
                            $push: {
                                date: "$_id",
                                totalDuration: { $toString: "$totalDuration" },
                                formattedDuration: {
                                    $switch: {
                                        branches: [
                                            {
                                                case: { $gte: ["$totalDuration", 3600] },
                                                then: {
                                                    $concat: [
                                                        {
                                                            $toString: {
                                                                $round: [
                                                                    {
                                                                        $divide: [
                                                                            "$totalDuration",
                                                                            3600
                                                                        ]
                                                                    },
                                                                    2
                                                                ]
                                                            }
                                                        },
                                                        " hours"
                                                    ]
                                                }
                                            },
                                            {
                                                case: { $gte: ["$totalDuration", 60] },
                                                then: {
                                                    $concat: [
                                                        {
                                                            $toString: {
                                                                $round: [
                                                                    {
                                                                        $divide: [
                                                                            "$totalDuration",
                                                                            60
                                                                        ]
                                                                    },
                                                                    2
                                                                ]
                                                            }
                                                        },
                                                        " minutes"
                                                    ]
                                                }
                                            }
                                        ],
                                        default: {
                                            $concat: [
                                                { $toString: { $round: ["$totalDuration", 2] } },
                                                " seconds"
                                            ]
                                        }
                                    }
                                }
                            }
                        },
                        overallTotalDuration: { $sum: "$totalDuration" }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        analytics: 1,
                        overallFormattedDuration: {
                            $switch: {
                                branches: [
                                    {
                                        case: { $gte: ["$overallTotalDuration", 3600] },
                                        then: {
                                            $concat: [
                                                {
                                                    $toString: {
                                                        $round: [
                                                            {
                                                                $divide: [
                                                                    "$overallTotalDuration",
                                                                    3600
                                                                ]
                                                            },
                                                            2
                                                        ]
                                                    }
                                                },
                                                " hours"
                                            ]
                                        }
                                    },
                                    {
                                        case: { $gte: ["$overallTotalDuration", 60] },
                                        then: {
                                            $concat: [
                                                {
                                                    $toString: {
                                                        $round: [
                                                            {
                                                                $divide: [
                                                                    "$overallTotalDuration",
                                                                    60
                                                                ]
                                                            },
                                                            0
                                                        ]
                                                    }
                                                },
                                                " minutes"
                                            ]
                                        }
                                    }
                                ],
                                default: {
                                    $concat: [
                                        { $toString: { $round: ["$overallTotalDuration", 2] } },
                                        " seconds"
                                    ]
                                }
                            }
                        }
                    }
                }
            ],
            { allowDiskUse: true }
        );

        return res.status(200).json({ data: analytics[0] ? analytics[0] : [] });
    } catch (error) {
        return handleErrorResponse(res, "Failed to retrieve analytics", 500);
    }
};

const countImpression = async (req, res) => {
    const { reelIds, source } = req.body;
    const { shop } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    if (!reelIds || reelIds.length === 0) {
        return handleErrorResponse(res, "Reel IDs are mandatory", 400);
    }

    if (!source?.trim()) {
        return handleErrorResponse(res, "Source is required", 400);
    }
    try {
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        let updateFields = { $inc: {} };

        // Dynamically update impression based on source
        const sourceMapping = {
            reelPop: "reelPopImpressions",
            playlist: "playlistImpressions",
            story: "storyImpressions",
            productpage: "productPageReelImpressions",
            productpageStory: "productPageStoryImpressions"
        };

        if (!sourceMapping[source]) {
            return handleErrorResponse(res, "Invalid source", 400);
        }

        updateFields.$inc[sourceMapping[source]] = 1;

        // Check if all reel IDs exist in the database
        const validReels = await Reel.find({ shopName: shop, _id: { $in: reelIds } }, "_id");
        if (validReels.length !== reelIds.length) {
            return handleErrorResponse(res, "Some Reel IDs are invalid", 400);
        }

        // Update sourceMapping impressions for all reels in one query
        await Reel.updateMany({ _id: { $in: reelIds } }, updateFields);

        const todayDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
        // Update dailyImpressions count for all reels
        await Reel.updateMany(
            { _id: { $in: reelIds }, "dailyImpressions.date": todayDate },
            { $inc: { "dailyImpressions.$.count": 1 } }
        );

        // If today's date entry is missing, add it
        await Reel.updateMany(
            { _id: { $in: reelIds }, "dailyImpressions.date": { $ne: todayDate } },
            { $push: { dailyImpressions: { date: todayDate, count: 1 } } }
        );

        return res.status(200).json({ message: "Impressions updated successfully" });
    } catch (error) {
        return handleErrorResponse(res, "Failed to tracking impressions", 500);
    }
};

const mainAnalytics = async (req, res) => {
    const { shop } = req.query;

    if (!shop?.trim()) {
        return handleErrorResponse(res, "Shop query parameter is required", 400);
    }

    try {
        const trimShop = shop.trim();

        // Parallel execution of independent queries
        const [shopifyCredential, subscription, analytics] = await Promise.all([
            credential(trimShop),
            Subscription.findOne({ shopName: trimShop }),
            Analytics.findOne({ shop: trimShop }) || {}
        ]);

        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        if (subscription?.planType === FREE_PLAN) {
            return handleErrorResponse(
                res,
                "This shop is currently on a free plan. Analytics data is unavailable. Please upgrade to a paid plan to access analytics",
                400
            );
        }

        const { currencyCode, accessToken } = shopifyCredential;

        const data = await calculateAnalytics(shopifyCredential, subscription);
        const {
            totalOrders,
            totalRevenue,
            averageOrderValue,
            totalInvestment,
            roi,
            conversionRate
        } = data;

        // find top performing videos
        const topPerformingVideos = await Reel.aggregate([
            {
                $match: {
                    shopName: trimShop
                }
            },
            {
                $group: {
                    _id: null, // Grouping all records
                    records: {
                        $push: {
                            totalRevenue: "$totalRevenue",
                            reelTitle: "$reelTitle",
                            reelLink: "$reelUploadLink",
                            totalViews: { $sum: { $add: ["$billingViews", "$trialViews"] } }
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    sortedRecords: {
                        $sortArray: {
                            input: "$records",
                            sortBy: { totalRevenue: -1, totalViews: -1 } // Sort descending by totalRevenue
                        }
                    }
                }
            },
            {
                $project: {
                    top5Records: { $slice: ["$sortedRecords", 5] } // Take the top 5 sorted records
                }
            }
        ]);

        // aggregate functions
        const aggregateData = async (fields) =>
            await Reel.aggregate([
                {
                    $match: {
                        shopName: trimShop
                    }
                },
                {
                    $group: fields.reduce(
                        (acc, field) => ({ ...acc, [field]: { $sum: `$${field}` } }),
                        { _id: null }
                    )
                },
                { $project: { _id: 0 } }
            ]);

        const totalViews = await aggregateData([
            "playlistView",
            "storyView",
            "productPageView",
            "reelPopView",
            "productPageStoryView"
        ]);

        const totalCount = await aggregateData([
            "playlistaddToCart",
            "storyaddToCart",
            "productPageReeladdToCart",
            "reelPopaddToCart",
            "productPageStoryaddToCart"
        ]);

        const totalImpression = await aggregateData([
            "playlistImpressions",
            "storyImpressions",
            "productPageReelImpressions",
            "productPageStoryImpressions",
            "reelPopImpressions"
        ]);

        const aggregatedData = await Reel.aggregate([
            {
                $match: {
                    shopName: trimShop
                }
            },
            {
                $group: {
                    _id: null,
                    totalImpression: {
                        $sum: {
                            $add: [
                                "$playlistImpressions",
                                "$storyImpressions",
                                "$productPageReelImpressions",
                                "$productPageStoryImpressions",
                                "$reelPopImpressions"
                            ]
                        }
                    },
                    totalAddtoCart: {
                        $sum: {
                            $add: [
                                "$playlistaddToCart",
                                "$storyaddToCart",
                                "$productPageReeladdToCart",
                                "$reelPopaddToCart",
                                "$productPageStoryaddToCart"
                            ]
                        }
                    },

                    totalViews: { $sum: { $add: ["$billingViews", "$trialViews"] } }
                }
            }
        ]);

        const impression = aggregatedData[0]?.totalImpression || 0;
        const views = aggregatedData[0]?.totalViews || 0;
        const addToCart = aggregatedData[0]?.totalAddtoCart || 0;

        const today = new Date();
        const last7Days = new Date();
        last7Days.setDate(last7Days.getDate() - 6);

        // Convert to YYYY-MM-DD format
        const todayDate = today.toISOString().split("T")[0];
        const last7DaysDate = last7Days.toISOString().split("T")[0];

        // last 7days data
        const last7DaysImpressions = await Reel.aggregate([
            {
                $match: { shopName: trimShop }
            },
            {
                $unwind: "$dailyImpressions"
            },
            {
                $match: {
                    "dailyImpressions.date": { $gte: last7DaysDate, $lte: todayDate }
                }
            },
            {
                $group: {
                    _id: "$dailyImpressions.date",
                    count: { $sum: "$dailyImpressions.count" }
                }
            },
            {
                $sort: { _id: 1 }
            },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    count: 1
                }
            }
        ]);

        const last7DaysViews = await Reel.aggregate([
            {
                $match: { shopName: trimShop }
            },
            {
                $unwind: "$dailyViews" // Unwind dailyViews array
            },
            {
                $match: {
                    "dailyViews.date": { $gte: last7DaysDate, $lte: todayDate }
                }
            },
            {
                $group: {
                    _id: "$dailyViews.date",
                    count: { $sum: "$dailyViews.count" }
                }
            },
            {
                $sort: { _id: 1 }
            },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    count: 1
                }
            }
        ]);

        const last7DaysRevenues = await Analytics.aggregate([
            {
                $match: { shop: trimShop }
            },
            {
                $unwind: "$dailyRevenue" // Unwind dailyRevenue array
            },
            {
                $match: {
                    "dailyRevenue.date": {
                        $gte: new Date(last7DaysDate),
                        $lte: new Date(today)
                    }
                }
            },
            {
                $group: {
                    _id: "$dailyRevenue.date",
                    count: {
                        $sum: {
                            $add: [
                                "$dailyRevenue.playlistRevenue",
                                "$dailyRevenue.storyRevenue",
                                "$dailyRevenue.productPageReelRevenue",
                                "$dailyRevenue.productPageStoryRevenue",
                                "$dailyRevenue.reelPopRevenue"
                            ]
                        }
                    }
                }
            },
            {
                $sort: { _id: 1 }
            },
            {
                $project: {
                    _id: 0,
                    date: {
                        $dateToString: { format: "%d %b %Y", date: "$_id" }
                    },
                    count: 1
                }
            }
        ]);

        const last7DaysOrders = await Analytics.aggregate([
            {
                $match: { shop: trimShop }
            },
            {
                $unwind: "$dailyOrders" // Unwind dailyOrders array
            },
            {
                $match: {
                    "dailyOrders.date": { $gte: last7DaysDate, $lte: todayDate }
                }
            },
            {
                $group: {
                    _id: "$dailyOrders.date",
                    count: { $sum: "$dailyOrders.count" }
                }
            },
            {
                $sort: { _id: 1 }
            },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    count: 1
                }
            }
        ]);

        const impressionChanges = calculatePercentageChange(last7DaysImpressions);
        const viewChanges = calculatePercentageChange(last7DaysViews);
        const revenueChanges = calculatePercentageChange(last7DaysRevenues);
        const orderChanges = calculatePercentageChange(last7DaysOrders);

        const widgetData = [
            {
                widgetDataTitle: "Reels Playlist",
                Impressions: totalImpression[0]?.playlistImpressions || 0,
                View: totalViews[0]?.playlistView || 0,
                addToCart: totalCount[0]?.playlistaddToCart || 0,
                Order: analytics?.playlistOrder || 0,
                Revenue: analytics?.playlistRevenue || 0
            },
            {
                widgetDataTitle: "Stories",
                Impressions: totalImpression[0]?.storyImpressions || 0,
                View: totalViews[0]?.storyView || 0,
                addToCart: totalCount[0]?.storyaddToCart || 0,
                Order: analytics?.storyOrder || 0,
                Revenue: analytics?.storyRevenue || 0
            },
            {
                widgetDataTitle: "Product Page Reels",
                Impressions: totalImpression[0]?.productPageReelImpressions || 0,
                View: totalViews[0]?.productPageView || 0,
                addToCart: totalCount[0]?.productPageReeladdToCart || 0,
                Order: analytics?.productPageReelOrder || 0,
                Revenue: analytics?.productPageReelRevenue || 0
            },
            {
                widgetDataTitle: "Reel Pops",
                Impressions: totalImpression[0]?.reelPopImpressions || 0,
                View: totalViews[0]?.reelPopView || 0,
                addToCart: totalCount[0]?.reelPopaddToCart || 0,
                Order: analytics?.reelPopOrder || 0,
                Revenue: analytics?.reelPopRevenue || 0
            },
            {
                widgetDataTitle: "Product Page Stories",
                Impressions: totalImpression[0]?.productPageStoryImpressions || 0,
                View: totalViews[0]?.productPageStoryView || 0,
                addToCart: totalCount[0]?.productPageStoryaddToCart || 0,
                Order: analytics?.productPageStoryOrder || 0,
                Revenue: analytics?.productPageStoryRevenue || 0
            }
        ];

        const avgReelOrder = await Reel.aggregate([
            {
                $match: {
                    shopName: trimShop
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalRevenue" }, // Sum of total revenue
                    reelCount: { $sum: { $cond: [{ $gt: ["$totalRevenue", 0] }, 1, 0] } } // Count of reels where revenue > 0
                }
            },
            {
                $project: {
                    _id: 0,
                    avgReelOrderRevenue: {
                        $cond: {
                            if: { $eq: ["$reelCount", 0] },
                            then: 0,
                            else: { $divide: ["$totalRevenue", "$reelCount"] }
                        }
                    }
                }
            }
        ]);

        const avgReelOrderValue =
            avgReelOrder.length > 0
                ? parseFloat(avgReelOrder[0].avgReelOrderRevenue.toFixed(2))
                : 0;

        const totalAppStatsTime = impression + views + addToCart + totalOrders;

        const appStatsOverTime = {
            impression: totalAppStatsTime
                ? (((impression ?? 0) / totalAppStatsTime) * 100).toFixed(2)
                : 0,
            view: totalAppStatsTime ? (((views ?? 0) / totalAppStatsTime) * 100).toFixed(2) : 0,
            addToCart: totalAppStatsTime
                ? (((addToCart ?? 0) / totalAppStatsTime) * 100).toFixed(2)
                : 0,
            order: totalAppStatsTime
                ? (((totalOrders ?? 0) / totalAppStatsTime) * 100).toFixed(2)
                : 0
        };
        const engagement = {
            visitor: impression ? (((views ?? 0) / impression) * 100).toFixed(2) : 0
        };

        engagement.impression = (100 - parseFloat(engagement.visitor)).toFixed(2);

        const reelViewAggregate = await Time.aggregate(
            [
                {
                    $match: { shopName: shop }
                },
                {
                    $project: { duration: 1 } // early projection
                },
                {
                    $group: {
                        _id: null,
                        totalWatchTime: { $sum: "$duration" },
                        totalReelsWatched: { $sum: 1 },
                        avgWatchTime: { $avg: "$duration" }
                    }
                },
                {
                    $set: {
                        total: { $add: ["$totalWatchTime", "$totalReelsWatched", "$avgWatchTime"] }
                    }
                },
                {
                    $project: {
                        _id: 0,
                        totalReelsWatchedPercentage: {
                            $round: [
                                { $multiply: [{ $divide: ["$totalReelsWatched", "$total"] }, 100] },
                                2
                            ]
                        },
                        avgWatchTimePercentage: {
                            $round: [
                                { $multiply: [{ $divide: ["$avgWatchTime", "$total"] }, 100] },
                                2
                            ]
                        },
                        totalWatchTimePercentage: {
                            $round: [
                                { $multiply: [{ $divide: ["$totalWatchTime", "$total"] }, 100] },
                                2
                            ]
                        }
                    }
                }
            ],
            { allowDiskUse: true }
        );

        const reelView = reelViewAggregate[0] || {};

        const topProducts = await Analytics.aggregate([
            {
                $match: {
                    shop: shop
                }
            },
            {
                $unwind: "$dailyRevenue"
            },
            {
                $unwind: "$dailyRevenue.productRevenues"
            },
            {
                $group: {
                    _id: "$dailyRevenue.productRevenues.productId",
                    totalRevenue: {
                        $sum: "$dailyRevenue.productRevenues.revenue"
                    },
                    totalAddToCart: {
                        $sum: "$dailyRevenue.productRevenues.addToCartCount"
                    }
                }
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: 5 }
        ]);

        let ordersData = [];
        if (topProducts?.length > 0) {
            // find product data
            const productIds = topProducts.map((p) => p._id);
            const productData = (await fetchProductDetails(shop, accessToken, productIds)) || [];

            // format response in one array
            ordersData = topProducts.map((product) => {
                const productDetails = productData.find((order) => order.id === product._id);
                return {
                    id: product._id,
                    title: productDetails?.title || "Unknown",
                    imageUrl: productDetails?.imageUrl || null,
                    handle: productDetails?.handle || null,
                    totalRevenue: product.totalRevenue,
                    totalAddToCart: product.totalAddToCart
                };
            });
        }

        return res.status(200).json({
            message: "Analytics fetched successfully",
            data: {
                currency: currencyCode,
                totalOrders,
                totalRevenue,
                conversionRate,
                averageOrderValue,
                addToCart,
                totalInvestment,
                avgReelOrderValue,
                widgetData,
                total: {
                    impressions: impression,
                    impressionChanges,
                    last7DaysImpressions,
                    views,
                    viewChanges,
                    last7DaysViews,
                    totalRevenue,
                    revenueChanges,
                    last7DaysRevenues,
                    totalOrders,
                    orderChanges,
                    last7DaysOrders
                },
                appStatsOverTime,
                engagement,
                reelView,
                topPerformingVideos,
                ordersData,
                ROI: roi,
                revenueTillDate: totalRevenue,
                ordersTillDate: totalOrders
            }
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch analytics", 500);
    }
};

const analyticSales = async (req, res) => {
    try {
        const { shop, startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return handleErrorResponse(res, "Please select a date range", 400);
        }

        if (!shop?.trim()) {
            return handleErrorResponse(res, "Shop query is required", 400);
        }

        const startDateObj = new Date(startDate); // Start of the day
        const endDateObj = new Date(endDate); // End of the day
        endDateObj.setHours(23, 59, 59, 999);

        if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) {
            return handleErrorResponse(res, "Invalid date format", 400);
        }

        // Validate shop exists
        const shopifyCredential = await credential(shop);
        if (!shopifyCredential) {
            return handleErrorResponse(res, "Shop not found", 404);
        }

        //  Fetch analytics data
        const analytics = await Analytics.findOne(
            {
                shop: shop?.trim(),
                "dailyRevenue.date": { $gte: startDateObj, $lte: endDateObj }
            },
            {
                dailyRevenue: {
                    $filter: {
                        input: "$dailyRevenue",
                        as: "rev",
                        cond: {
                            $and: [
                                { $gte: ["$$rev.date", startDateObj] },
                                { $lte: ["$$rev.date", endDateObj] }
                            ]
                        }
                    }
                },
                _id: 0
            }
        ).lean();

        let filteredDailyRevenue = [];

        if (analytics?.dailyRevenue?.length) {
            filteredDailyRevenue = analytics.dailyRevenue.map((entry) => ({
                date: moment(entry.date).format("DD MMM YYYY"),
                playlistRevenue: entry.playlistRevenue || 0,
                storyRevenue: entry.storyRevenue || 0,
                productPageReelRevenue: entry.productPageReelRevenue || 0,
                productPageStoryRevenue: entry.productPageStoryRevenue || 0,
                reelPopRevenue: entry.reelPopRevenue || 0
            }));
        }

        // If no data → create default zero dataset
        if (!filteredDailyRevenue.length) {
            const defaultDays = [];
            let currentDate = moment(startDateObj);

            while (currentDate.isSameOrBefore(endDateObj)) {
                defaultDays.push({
                    date: currentDate.format("DD MMM YYYY"),
                    playlistRevenue: 0,
                    storyRevenue: 0,
                    productPageReelRevenue: 0,
                    productPageStoryRevenue: 0,
                    reelPopRevenue: 0
                });
                currentDate.add(1, "days");
            }

            filteredDailyRevenue = defaultDays;
        }

        return res.status(200).json({
            message: "Sales data fetched successfully",
            data: filteredDailyRevenue
        });
    } catch (error) {
        return handleErrorResponse(res, "Failed to fetch sales analytics", 500);
    }
};

export {
    countReelView,
    addToCartCount,
    analytics,
    videoTime,
    videoTimeList,
    countImpression,
    mainAnalytics,
    analyticSales
};
