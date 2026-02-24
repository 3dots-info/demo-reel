<?php

namespace App\Http\Controllers;

use App\Models\ShopifyCredential;
use App\Models\Subscription;
use App\Models\UserInfo;
use App\Models\Plan;
use App\Services\WebhookService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;

class AuthController extends Controller
{
    private const FREE_PLAN = 'free';

    /**
     * GET /api/auth  or  POST /api/auth
     * Initiates Shopify OAuth flow.
     */
    public function initiateAuth(Request $request)
    {
        $shop = $request->isMethod('get')
            ? $request->query('shop')
            : $request->input('shop');

        if (empty(trim((string)$shop))) {
            return response()->json(['error' => 'Missing shop parameter'], 404);
        }

        $shop = trim($shop);
        $state = 'randomstate85';
        $redirectUri = env('SHOPIFY_APP_URL') . '/api/auth/callback';

        $installUrl = "https://{$shop}/admin/oauth/authorize?" . http_build_query([
            'client_id' => env('SHOPIFY_API_KEY'),
            'scope' => env('SHOPIFY_API_SCOPES'),
            'redirect_uri' => $redirectUri,
            'state' => $state,
        ]);

        return redirect($installUrl);
    }

    /**
     * GET /api/auth/callback
     * Handles Shopify OAuth callback. Stores access token, creates subscription.
     */
    public function handleAuthCallback(Request $request)
    {
        $shop = $request->query('shop', '');
        $code = $request->query('code', '');
        $state = $request->query('state', '');

        if (empty(trim($shop)) || empty(trim($code)) || empty(trim($state))) {
            return response()->json(['error' => 'Missing required query parameters'], 400);
        }

        $trimShop = trim($shop);

        try {
            // Exchange code for access token
            $tokenResponse = \Http::post("https://{$trimShop}/admin/oauth/access_token", [
                'client_id' => env('SHOPIFY_API_KEY'),
                'client_secret' => env('SHOPIFY_API_SECRET'),
                'code' => $code,
            ]);

            $accessToken = $tokenResponse->json('access_token');

            if (!$accessToken) {
                return response()->json(['error' => 'Failed to get access token'], 401);
            }

            // Fetch shop info
            $shopResponse = \Http::withHeaders([
                'X-Shopify-Access-Token' => $accessToken,
                'Content-Type' => 'application/json',
            ])->get("https://{$trimShop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/shop.json");

            $shopData = $shopResponse->json('shop');
            $currencyCode = $shopData['currency'] ?? null;
            $email = $shopData['email'] ?? null;
            $phone = $shopData['phone'] ?? null;

            if (!$currencyCode) {
                return response()->json(['error' => 'Failed to fetch currency code from shop data'], 400);
            }

            // Register webhook (best effort)
            try {
                app(WebhookService::class)->registerWebhooks($trimShop, $accessToken);
            }
            catch (\Exception $e) {
                \Log::error('Webhook registration failed: ' . $e->getMessage());
            }

            // Fetch subscription and welcome status
            $isShopExist = ShopifyCredential::findByShop($trimShop);
            $subscriptionStatus = Subscription::where('shop_name', $trimShop)->first();
            $isWelcome = UserInfo::where('store_url', $trimShop)->first();

            // Ensure free plan exists
            $plan = Plan::where('plan_type', self::FREE_PLAN)->first();
            if (!$plan) {
                return response()->json(['error' => 'Plan not found'], 404);
            }

            // Apply free plan if no subscription or still on free plan
            if (!$subscriptionStatus || $subscriptionStatus->plan_type === self::FREE_PLAN) {
                $nowUnix = time();
                Subscription::updateOrCreate(
                ['shop_name' => $trimShop],
                [
                    'plan_type' => $plan->plan_type,
                    'price' => $plan->price,
                    'status' => 'active',
                    'video_limit' => $plan->video_limit,
                    'view_limit' => $plan->view_limit,
                    'analytics' => false,
                    'plan_timestamps' => now()->timestamp,
                    'trial_days' => 0,
                    'charge_id' => '',
                    'usage_charge_id' => '',
                    'trial_end_date' => 0,
                    'subscription_end_date' => $nowUnix + 30 * 24 * 60 * 60,
                ]
                );
            }

            // Upsert shop credential
            $credentialData = [
                'access_token' => $accessToken,
                'currency_code' => $currencyCode,
                'email' => $email,
                'phone' => $phone,
            ];

            if (!$isShopExist) {
                ShopifyCredential::create(array_merge(['shop' => $trimShop], $credentialData));
                return redirect("/?shop={$trimShop}#/welcome");
            }
            else {
                ShopifyCredential::where('shop', $trimShop)->update($credentialData);

                if (!$isWelcome) {
                    return redirect("/?shop={$trimShop}#/welcome");
                }
                elseif ($subscriptionStatus && $subscriptionStatus->status === 'active') {
                    return redirect("/?shop={$trimShop}#/dashboard");
                }
                else {
                    return redirect("/?shop={$trimShop}#/pricing");
                }
            }
        }
        catch (\Exception $e) {
            \Log::error('Auth callback error: ' . $e->getMessage());
            return response()->json(['error' => 'Error during OAuth callback'], 500);
        }
    }
}