import { Analytics } from "../models/analytics.model.js";
import { Reel } from "../models/reel.model.js";

export const calculateAnalytics = async (shopifyCredential, subscription) => {
    try {
        const analytics = (await Analytics.findOne({ shop: shopifyCredential?.shop })) || {};

        const orderKeys = [
            "playlistOrder",
            "storyOrder",
            "reelPopOrder",
            "productPageReelOrder",
            "productPageStoryOrder"
        ];
        const revenueKeys = [
            "playlistRevenue",
            "storyRevenue",
            "reelPopRevenue",
            "productPageReelRevenue",
            "productPageStoryRevenue"
        ];

        // Calculate total orders and revenue
        const totalOrders = orderKeys.reduce((sum, key) => sum + (analytics[key] || 0), 0) || 0;
        const totalRevenue = revenueKeys.reduce((sum, key) => sum + (analytics[key] || 0), 0) || 0;
        const averageOrderValue = totalOrders ? (totalRevenue / totalOrders).toFixed(2) : "0.00";

        // Fetch reel data
        const reelData =
            (await Reel.find(
                { shopName: shopifyCredential?.shop },
                {
                    playlistaddToCart: 1,
                    storyaddToCart: 1,
                    productPageReeladdToCart: 1,
                    productPageStoryaddToCart: 1,
                    reelPopaddToCart: 1,
                    _id: 0
                }
            )) || [];

        const totalAddToCartCount = reelData.reduce((sum, reel) => {
            return (
                sum +
                (reel.playlistaddToCart || 0) +
                (reel.storyaddToCart || 0) +
                (reel.productPageReeladdToCart || 0) +
                (reel.productPageStoryaddToCart || 0) +
                (reel.reelPopaddToCart || 0)
            );
        }, 0);

        let totalInvestment = subscription?.totalInvestment || 0;

        // Calculate ROI
        const roi =
            totalInvestment > 0
                ? `${(((totalRevenue - totalInvestment) / totalInvestment) * 100).toFixed(2)}%`
                : "0.00%";

        // Calculate Conversion Rate
        const conversionRate =
            totalAddToCartCount > 0
                ? `${((totalOrders / totalAddToCartCount) * 100).toFixed(2)}%`
                : "0.00%";

        return {
            totalOrders,
            totalRevenue,
            averageOrderValue,
            totalAddToCartCount,
            totalInvestment,
            roi,
            conversionRate
        };
    } catch (error) {
        console.error("Error calculating analytics:", error);
        // Return default values in case of an error
        return {
            totalOrders: 0,
            totalRevenue: 0,
            averageOrderValue: "0.00",
            totalAddToCartCount: 0,
            totalInvestment: 0,
            roi: "0.00%",
            conversionRate: "0.00%"
        };
    }
};

export function calculatePercentageChange(dataArray) {
    if (!dataArray || dataArray.length < 2) {
        return 0; // Not enough data for comparison
    }

    const firstDayValue = dataArray[0].count;
    const lastDayValue = dataArray[dataArray.length - 1].count;

    const percentageChange =
        firstDayValue !== 0 ? ((lastDayValue - firstDayValue) / firstDayValue) * 100 : 0;

    return parseFloat(percentageChange.toFixed(2)); // Return formatted result
}
