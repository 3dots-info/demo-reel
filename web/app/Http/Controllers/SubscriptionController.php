<?php

namespace App\Http\Controllers;

use App\Models\Subscription;
use App\Models\Plan;
use App\Models\ShopifyCredential;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Log;

class SubscriptionController extends Controller
{
    private const FREE_PLAN = 'free';

    public function __construct(private SubscriptionService $subscriptionService)
    {
    }

    /**
     * GET /api/sub-scription/plans
     * Fetch all plans.
     */
    public function getPlans(Request $request)
    {
        return response()->json(['data' => Plan::orderBy('level')->get()]);
    }

    /**
     * GET /api/sub-scription/status
     * Get current subscription status for a shop.
     */
    public function getStatus(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop)))
            return response()->json(['error' => 'Shop is required'], 400);

        $sub = Subscription::where('shop_name', trim($shop))->first();
        if (!$sub)
            return response()->json(['error' => 'No subscription found'], 404);

        return response()->json(['data' => $sub]);
    }

    /**
     * POST /api/sub-scription/create-charge
     * Initiate Shopify recurring charge for a paid plan.
     */
    public function createCharge(Request $request)
    {
        $shop = $request->query('shop', '');
        $planType = $request->input('planType', '');
        $interval = $request->input('interval', 'EVERY_30_DAYS');

        if (empty(trim($shop)) || empty(trim($planType))) {
            return response()->json(['error' => 'Missing required fields'], 400);
        }

        $plan = Plan::where('plan_type', $planType)->first();
        if (!$plan)
            return response()->json(['error' => 'Plan not found'], 404);

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential)
            return response()->json(['error' => 'Shop not found'], 404);

        try {
            $chargeUrl = $this->subscriptionService->createRecurringCharge(
                trim($shop), $credential->access_token, $plan, $interval
            );

            return response()->json(['chargeUrl' => $chargeUrl]);
        }
        catch (\Exception $e) {
            Log::error('createCharge error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to create charge'], 500);
        }
    }

    /**
     * GET /api/sub-scription/plan-confirmation
     * Called after Shopify redirects back on plan acceptance.
     */
    public function planConfirmation(Request $request)
    {
        $shop = $request->query('shop', '');
        $chargeId = $request->query('charge_id', '');

        if (empty(trim($shop)) || empty(trim($chargeId))) {
            return response()->json(['error' => 'Missing required query parameters'], 400);
        }

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential)
            return response()->json(['error' => 'Shop not found'], 404);

        try {
            $result = $this->subscriptionService->activateCharge(trim($shop), $credential->access_token, $chargeId);

            if (!$result['success']) {
                return response()->json(['error' => 'Failed to activate subscription'], 500);
            }

            return redirect("/?shop=" . trim($shop) . "#/dashboard");
        }
        catch (\Exception $e) {
            Log::error('planConfirmation error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to confirm plan'], 500);
        }
    }

    /**
     * POST /api/sub-scription/cancel
     * Cancel the current subscription.
     */
    public function cancelSubscription(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop)))
            return response()->json(['error' => 'Shop is required'], 400);

        $credential = ShopifyCredential::findByShop(trim($shop));
        $sub = Subscription::where('shop_name', trim($shop))->first();

        if (!$credential || !$sub) {
            return response()->json(['error' => 'Shop or subscription not found'], 404);
        }

        try {
            $this->subscriptionService->cancelSubscriptionAndUpdate($credential, $sub);
            return response()->json(['message' => 'Subscription cancelled']);
        }
        catch (\Exception $e) {
            Log::error('cancelSubscription error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to cancel subscription'], 500);
        }
    }
}