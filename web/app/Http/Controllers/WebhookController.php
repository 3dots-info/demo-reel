<?php

namespace App\Http\Controllers;

use App\Models\Analytics;
use App\Models\AnalyticsDailyRevenue;
use App\Models\AnalyticsDailyOrder;
use App\Models\Reel;
use App\Models\ShopifyCredential;
use App\Models\Subscription;
use App\Services\ShopifyService;
use App\Services\SubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

class WebhookController extends Controller
{
    private const FREE_PLAN = 'free';

    // Note attribute names used in order tracking
    private const NOTE_ATTRIBUTE_NAMES = [
        'VV_Playlist',
        'VV_Stories',
        'VV_PPReels',
        'VV_PPStories',
        'VV_ReelPops',
    ];

    /**
     * Register webhooks for a newly connected shop.
     * Called from AuthController after successful OAuth.
     */
    public function registerWebhooks(string $shop, string $accessToken): bool
    {
        try {
            $appUrl = env('SHOPIFY_APP_URL');

            \Http::withHeaders([
                'X-Shopify-Access-Token' => $accessToken,
                'Content-Type' => 'application/json',
            ])->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/webhooks.json", [
                'webhook' => [
                    'address' => "{$appUrl}/api/webhooks/app_uninstalled",
                    'topic' => 'app/uninstalled',
                    'format' => 'json',
                ],
            ]);

            \Http::withHeaders([
                'X-Shopify-Access-Token' => $accessToken,
                'Content-Type' => 'application/json',
            ])->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/webhooks.json", [
                'webhook' => [
                    'address' => "{$appUrl}/api/webhooks/order-created",
                    'topic' => 'orders/create',
                    'format' => 'json',
                ],
            ]);

            return true;
        }
        catch (\Exception $e) {
            Log::error('Webhook registration failed: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * POST /api/webhooks/app_uninstalled
     * Handles app uninstall: cancels subscription if paid.
     */
    public function handleUninstall(Request $request)
    {
        try {
            $shop = $request->header('X-Shopify-Shop-Domain');

            $credentials = ShopifyCredential::findByShop($shop);
            if (!$credentials) {
                return response()->json(['error' => 'Shop not found'], 404);
            }

            $subscription = Subscription::where('shop_name', $credentials->shop)->first();
            if (!$subscription) {
                return response()->json(['error' => 'No subscription found'], 404);
            }

            if ($subscription->plan_type !== self::FREE_PLAN) {
                app(SubscriptionService::class)->cancelSubscriptionAndUpdate(
                    $credentials,
                    $subscription
                );
            }

            return response()->json(['message' => 'Webhook processed successfully']);
        }
        catch (\Exception $e) {
            Log::error('Uninstall webhook error: ' . $e->getMessage());
            return response()->json(['error' => 'Error handling uninstall webhook'], 500);
        }
    }

    /**
     * POST /api/webhooks/order-created
     * Processes Shopify order, attributes revenue to videos.
     */
    public function handleOrderCreated(Request $request)
    {
        try {
            $orderData = $request->all();
            $shopName = $request->header('X-Shopify-Shop-Domain');

            if (empty(trim((string)$shopName))) {
                return response()->json(['error' => 'Missing shop domain'], 400);
            }

            $orders = isset($orderData[0]) ? $orderData : [$orderData];

            foreach ($orders as $order) {
                if (empty($order['id'])) {
                    Log::warning('Order data missing id, skipping.');
                    continue;
                }

                // Find note attributes matching our video tracking names
                $videoNotes = collect($order['note_attributes'] ?? [])
                    ->filter(fn($attr) => in_array($attr['name'], self::NOTE_ATTRIBUTE_NAMES))
                    ->values();

                if ($videoNotes->isEmpty()) {
                    continue;
                }

                // Parse video data from notes
                $videoDataList = [];
                foreach ($videoNotes as $note) {
                    try {
                        $parsed = json_decode($note['value'], true);
                        if (is_array($parsed)) {
                            $videoDataList = array_merge($videoDataList, $parsed);
                        }
                    }
                    catch (\Exception $e) {
                        Log::error("Failed to parse note JSON for {$note['name']}");
                    }
                }

                if (empty($videoDataList)) {
                    continue;
                }

                // Map product IDs to video IDs + types
                $productToVideoMap = [];
                foreach ($videoDataList as $videoData) {
                    $matchingNote = $videoNotes->first(
                    fn($n) => str_contains($n['value'], $videoData['video_id'])
                    );
                    $type = $matchingNote['name'] ?? null;

                    foreach ((array)($videoData['product_id'] ?? []) as $productId) {
                        $productToVideoMap[$productId][] = [
                            'videoId' => $videoData['video_id'],
                            'type' => $type,
                        ];
                    }
                }

                $today = Carbon::today();
                $todayStr = $today->toDateString();

                $analyticsUpdate = [];
                $productRevenues = [];
                $reelBulkUpdates = [];
                $flags = [
                    'playlist' => false, 'story' => false,
                    'ppReel' => false, 'ppStory' => false, 'pops' => false,
                ];

                foreach ($order['line_items'] ?? [] as $product) {
                    $productId = (string)($product['product_id'] ?? '');
                    if (!isset($productToVideoMap[$productId])) {
                        continue;
                    }

                    $videoDetails = $productToVideoMap[$productId];
                    $productPrice = (float)($product['price'] ?? 0);
                    $productTax = collect($product['tax_lines'] ?? [])
                        ->sum(fn($t) => (float)($t['price'] ?? 0));
                    $quantity = (int)($product['quantity'] ?? 1);

                    $totalRevenue = $productPrice * $quantity;
                    $revenuePerVideo = $totalRevenue / count($videoDetails);
                    $taxPerVideo = $productTax / count($videoDetails);

                    // Accumulate product revenue
                    $existingIdx = collect($productRevenues)->search(
                    fn($p) => $p['productId'] === $productId
                    );
                    if ($existingIdx !== false) {
                        $productRevenues[$existingIdx]['revenue'] += round($totalRevenue + $productTax, 0);
                    }
                    else {
                        $productRevenues[] = ['productId' => $productId, 'revenue' => round($totalRevenue + $productTax, 0)];
                    }

                    foreach ($videoDetails as ['videoId' => $videoId, 'type' => $type]) {
                        if (!is_numeric($videoId))
                            continue;

                        // Track reel revenue increment
                        $reelBulkUpdates[$videoId] = ($reelBulkUpdates[$videoId] ?? 0)
                            + ($revenuePerVideo + $taxPerVideo);

                        // Update flags + analytics deltas
                        switch ($type) {
                            case 'VV_Playlist':
                                $flags['playlist'] = true;
                                $analyticsUpdate['playlist_revenue'] =
                                    ($analyticsUpdate['playlist_revenue'] ?? 0) + $revenuePerVideo + $taxPerVideo;
                                break;
                            case 'VV_Stories':
                                $flags['story'] = true;
                                $analyticsUpdate['story_revenue'] =
                                    ($analyticsUpdate['story_revenue'] ?? 0) + $revenuePerVideo + $taxPerVideo;
                                break;
                            case 'VV_PPReels':
                                $flags['ppReel'] = true;
                                $analyticsUpdate['product_page_reel_revenue'] =
                                    ($analyticsUpdate['product_page_reel_revenue'] ?? 0) + $revenuePerVideo + $taxPerVideo;
                                break;
                            case 'VV_PPStories':
                                $flags['ppStory'] = true;
                                $analyticsUpdate['product_page_story_revenue'] =
                                    ($analyticsUpdate['product_page_story_revenue'] ?? 0) + $revenuePerVideo + $taxPerVideo;
                                break;
                            case 'VV_ReelPops':
                                $flags['pops'] = true;
                                $analyticsUpdate['reel_pop_revenue'] =
                                    ($analyticsUpdate['reel_pop_revenue'] ?? 0) + $revenuePerVideo + $taxPerVideo;
                                break;
                        }
                    }
                }

                // Count orders per type
                if ($flags['playlist'])
                    $analyticsUpdate['playlist_order'] = ($analyticsUpdate['playlist_order'] ?? 0) + 1;
                if ($flags['story'])
                    $analyticsUpdate['story_order'] = ($analyticsUpdate['story_order'] ?? 0) + 1;
                if ($flags['ppReel'])
                    $analyticsUpdate['product_page_reel_order'] = ($analyticsUpdate['product_page_reel_order'] ?? 0) + 1;
                if ($flags['ppStory'])
                    $analyticsUpdate['product_page_story_order'] = ($analyticsUpdate['product_page_story_order'] ?? 0) + 1;
                if ($flags['pops'])
                    $analyticsUpdate['reel_pop_order'] = ($analyticsUpdate['reel_pop_order'] ?? 0) + 1;

                // Bulk increment reel total_revenue
                foreach ($reelBulkUpdates as $reelId => $revenueInc) {
                    Reel::where('id', $reelId)->increment('total_revenue', round($revenueInc, 2));
                }

                // Upsert analytics totals
                if (!empty($analyticsUpdate)) {
                    $analytics = Analytics::firstOrCreate(['shop' => $shopName]);
                    foreach ($analyticsUpdate as $col => $delta) {
                        $analytics->increment($col, $delta);
                    }
                }

                // Update / create daily revenue entry
                $analytics = Analytics::where('shop', $shopName)->first();
                if ($analytics) {
                    $daily = AnalyticsDailyRevenue::where('analytics_id', $analytics->id)
                        ->where('date', $todayStr)->first();

                    $dailyData = [
                        'playlist_revenue' => $analyticsUpdate['playlist_revenue'] ?? 0,
                        'story_revenue' => $analyticsUpdate['story_revenue'] ?? 0,
                        'product_page_reel_revenue' => $analyticsUpdate['product_page_reel_revenue'] ?? 0,
                        'product_page_story_revenue' => $analyticsUpdate['product_page_story_revenue'] ?? 0,
                        'reel_pop_revenue' => $analyticsUpdate['reel_pop_revenue'] ?? 0,
                    ];

                    if ($daily) {
                        foreach ($dailyData as $col => $val) {
                            $daily->increment($col, $val);
                        }
                        // Merge product revenues
                        $existing = $daily->product_revenues ?? [];
                        foreach ($productRevenues as $newProd) {
                            $found = false;
                            foreach ($existing as &$ep) {
                                if ($ep['productId'] === $newProd['productId']) {
                                    $ep['revenue'] += $newProd['revenue'];
                                    $found = true;
                                    break;
                                }
                            }
                            if (!$found)
                                $existing[] = $newProd;
                        }
                        $daily->update(['product_revenues' => $existing]);
                    }
                    else {
                        AnalyticsDailyRevenue::create(array_merge(
                        ['analytics_id' => $analytics->id, 'date' => $todayStr, 'product_revenues' => $productRevenues],
                            $dailyData
                        ));
                    }

                    // Daily order count
                    $dailyOrder = AnalyticsDailyOrder::where('analytics_id', $analytics->id)
                        ->where('date', $todayStr)->first();
                    if ($dailyOrder) {
                        $dailyOrder->increment('count', 1);
                    }
                    else {
                        AnalyticsDailyOrder::create([
                            'analytics_id' => $analytics->id,
                            'date' => $todayStr,
                            'count' => 1,
                        ]);
                    }
                }
            }

            return response()->json(['message' => 'Revenue processed successfully']);
        }
        catch (\Exception $e) {
            Log::error('Order webhook error: ' . $e->getMessage());
            return response()->json(['error' => 'Error processing order webhook'], 500);
        }
    }

    /**
     * POST /api/webhooks/customers/data_request
     */
    public function dataRequest(Request $request)
    {
        return response()->json(['message' => 'Received customers/data_request webhook']);
    }

    /**
     * POST /api/webhooks/customers/redact
     */
    public function customerRedact(Request $request)
    {
        return response()->json(['message' => 'Received customers/redact webhook']);
    }

    /**
     * POST /api/webhooks/shop/redact
     */
    public function shopRedact(Request $request)
    {
        return response()->json(['message' => 'Received shop/redact webhook']);
    }
}