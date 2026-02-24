<?php

namespace App\Services;

use App\Models\ShopifyCredential;
use App\Models\Subscription;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * SubscriptionService
 * Handles Shopify billing: creating charges, activating, cancelling.
 * Replaces: utils/SubScriptionHelper.js, subScription.controller.js
 */
class SubscriptionService
{
    /**
     * Create a Shopify recurring application charge.
     * Returns the confirmation URL to redirect the merchant to.
     */
    public function createRecurringCharge(
        string $shop,
        string $token,
        \App\Models\Plan $plan,
        string $interval = 'EVERY_30_DAYS'
    ): ?string {
        try {
            $appUrl  = env('SHOPIFY_APP_URL');
            $version = env('SHOPIFY_API_VERSION', '2025-10');

            $price = $interval === 'ANNUAL'
                ? ($plan->annual_price ?? $plan->price * 10)
                : $plan->price;

            $payload = [
                'recurring_application_charge' => [
                    'name'         => $plan->name,
                    'price'        => $price,
                    'return_url'   => "{$appUrl}/api/sub-scription/plan-confirmation",
                    'trial_days'   => $plan->trial_days,
                    'test'         => env('APP_ENV') !== 'production',
                ],
            ];

            $response = Http::withHeaders([
                'X-Shopify-Access-Token' => $token,
                'Content-Type'           => 'application/json',
            ])->post("https://{$shop}/admin/api/{$version}/recurring_application_charges.json", $payload);

            $charge = $response->json('recurring_application_charge');

            if (!$charge || empty($charge['confirmation_url'])) {
                throw new \RuntimeException('No confirmation URL returned from Shopify');
            }

            return $charge['confirmation_url'];
        } catch (\Exception $e) {
            Log::error('createRecurringCharge error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Activate a charge after merchant approval and update Subscription record.
     */
    public function activateCharge(string $shop, string $token, string $chargeId): array
    {
        try {
            $version = env('SHOPIFY_API_VERSION', '2025-10');

            // Fetch the charge
            $chargeResponse = Http::withHeaders([
                'X-Shopify-Access-Token' => $token,
                'Content-Type'           => 'application/json',
            ])->get("https://{$shop}/admin/api/{$version}/recurring_application_charges/{$chargeId}.json")
              ->json('recurring_application_charge');

            if (!$chargeResponse || $chargeResponse['status'] !== 'accepted') {
                return ['success' => false, 'message' => 'Charge not accepted'];
            }

            // Activate the charge
            Http::withHeaders([
                'X-Shopify-Access-Token' => $token,
                'Content-Type'           => 'application/json',
            ])->post("https://{$shop}/admin/api/{$version}/recurring_application_charges/{$chargeId}/activate.json");

            // Update DB subscription
            $plan = \App\Models\Plan::where('price', $chargeResponse['price'])->first();

            Subscription::updateOrCreate(
                ['shop_name' => $shop],
                [
                    'plan_type'             => $plan?->plan_type ?? 'paid',
                    'price'                 => $chargeResponse['price'],
                    'status'                => 'active',
                    'charge_id'             => $chargeId,
                    'trial_days'            => $chargeResponse['trial_days'] ?? 0,
                    'trial_end_date'        => $chargeResponse['trial_ends_on']
                        ? strtotime($chargeResponse['trial_ends_on'])
                        : 0,
                    'subscription_end_date' => time() + 30 * 24 * 60 * 60,
                    'video_limit'           => $plan?->video_limit,
                    'view_limit'            => $plan?->view_limit,
                    'analytics'             => $plan?->analytics ?? false,
                ]
            );

            return ['success' => true];
        } catch (\Exception $e) {
            Log::error('activateCharge error: ' . $e->getMessage());
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }

    /**
     * Cancel a Shopify recurring charge and downgrade to free plan.
     * Replaces: cancelSubscriptionAndUpdate() from SubScriptionHelper.js
     */
    public function cancelSubscriptionAndUpdate(
        ShopifyCredential $credential,
        Subscription $subscription
    ): array {
        try {
            $version = env('SHOPIFY_API_VERSION', '2025-10');

            if ($subscription->charge_id) {
                Http::withHeaders([
                    'X-Shopify-Access-Token' => $credential->access_token,
                    'Content-Type'           => 'application/json',
                ])->delete("https://{$credential->shop}/admin/api/{$version}/recurring_application_charges/{$subscription->charge_id}.json");
            }

            // Downgrade to free plan
            $freePlan = \App\Models\Plan::where('plan_type', 'free')->first();

            $subscription->update([
                'plan_type'             => 'free',
                'price'                 => 0,
                'status'                => 'cancelled',
                'charge_id'             => null,
                'usage_charge_id'       => null,
                'video_limit'           => $freePlan?->video_limit,
                'view_limit'            => $freePlan?->view_limit,
                'analytics'             => false,
                'subscription_end_date' => time(),
            ]);

            return ['success' => true];
        } catch (\Exception $e) {
            Log::error('cancelSubscriptionAndUpdate error: ' . $e->getMessage());
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
}