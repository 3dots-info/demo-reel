export const calculateRemainingTrialDays = (installTimestamp, trialDays) => {
    try {
        const currentDate = new Date(); // Current date
        const installDateOnly = new Date(
            new Date(installTimestamp).setUTCHours(0, 0, 0, 0) // Normalize install date
        );
        const currentDateOnly = new Date(
            new Date(currentDate).setUTCHours(0, 0, 0, 0) // Normalize current date
        );

        // Calculate difference in days
        const timeDiff = currentDateOnly - installDateOnly; // Difference in milliseconds
        const diffDays = Math.floor(timeDiff / (1000 * 3600 * 24)); // Convert milliseconds to days

        // Calculate remaining trial days
        return Math.max(trialDays - diffDays, 0); // Ensure non-negative value
    } catch (error) {
        return 0;
    }
};

export async function cancelSubscriptionAndUpdate(user, subscription) {
    try {
        const url = `https://${user.shop}/admin/api/2025-10/recurring_application_charges/${subscription.chargeId}.json`;

        // Fetch charge details using REST API
        const response = await fetch(url, {
            method: "GET",
            headers: {
                "X-Shopify-Access-Token": user.accessToken,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            return {
                success: false
            };
        }

        const result = await response.json();
        const charge = result.recurring_application_charge;

        if (!charge) {
            return {
                success: false
            };
        }

        const deleteResponse = await fetch(url, {
            method: "DELETE",
            headers: {
                "X-Shopify-Access-Token": user.accessToken,
                "Content-Type": "application/json"
            }
        });

        if (!deleteResponse.ok) {
            return {
                success: false
            };
        }

        const remainingTrialDays = calculateRemainingTrialDays(
            subscription.planTimestamps,
            subscription.trial_days
        );

        // Calculate the new trial end date in seconds (UNIX timestamp)
        const trialEndDateInSeconds =
            Math.floor(Date.now() / 1000) + remainingTrialDays * 24 * 60 * 60;

        const subscriptionEndDate = trialEndDateInSeconds + 30 * 24 * 60 * 60;

        // Update the subscription record with new trial details and status
        subscription.trial_days = remainingTrialDays;
        subscription.status = "cancelled";
        subscription.trialEndDate = trialEndDateInSeconds;
        subscription.subscriptionEndDate = subscriptionEndDate;

        const savedSubscription = await subscription.save();

        if (!savedSubscription) {
            return {
                success: false
            };
        }

        return {
            success: true
        };
    } catch (error) {
        return {
            success: false
        };
    }
}

// find shopify store owner name
export async function getShopOwnerName(shopDomain, accessToken) {
    const endpoint = `https://${shopDomain}/admin/api/2025-10/graphql.json`;

    const query = `
    query GetShopOwnerName {
      shop {
        shopOwnerName
      }
    }
  `;

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({ query })
        });

        if (!response.ok) {
            throw new Error("Invalid response structure");
        }

        const result = await response.json();

        if (result?.data && result?.data?.shop) {
            return result.data.shop.shopOwnerName;
        } else {
            throw new Error("Invalid response structure");
        }
    } catch (error) {
        console.error("Error fetching shop owner name:", error.message);
        return null;
    }
}
