<?php

namespace App\Http\Controllers;

use App\Models\Analytics as AnalyticsModel;
use App\Models\AnalyticsDailyRevenue;
use App\Models\AnalyticsDailyOrder;
use App\Models\Reel;
use App\Models\Customize;
use App\Models\UserInfo;
use App\Models\Quiz;
use App\Models\ButtonLink;
use App\Models\ContactUs;
use App\Models\Reminder;
use App\Models\ProductStatus;
use App\Models\Review;
use App\Models\ShopifyCredential;
use App\Services\ShopifyService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

// ═══════════════════════════════════════════════════
// Analytics Controller
// ═══════════════════════════════════════════════════
class AnalyticsController extends Controller
{
    /** GET /api/analytics/dashboard */
    public function dashboard(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $analytics = AnalyticsModel::where('shop', trim($shop))->first();

        return response()->json(['data' => $analytics ?? new AnalyticsModel()]);
    }

    /** POST /api/analytics/video-time  (public storefront endpoint) */
    public function videoTime(Request $request)
    {
        $reelId = $request->input('reelId');
        $type   = $request->input('type', 'billing'); // 'billing' or 'trial'

        if (!$reelId) return response()->json(['error' => 'reelId required'], 400);

        $column = $type === 'trial' ? 'trial_views' : 'billing_views';
        Reel::where('id', $reelId)->increment($column);

        return response()->json(['message' => 'View recorded']);
    }

    /** POST /api/analytics/reel-views */
    public function reelViews(Request $request)
    {
        return $this->videoTime($request);
    }

    /** POST /api/analytics/cartcount */
    public function cartCount(Request $request)
    {
        $reelId  = $request->input('reelId');
        $addType = $request->input('addType', 'playlist'); // playlist, story, productPageReel, etc.

        if (!$reelId) return response()->json(['error' => 'reelId required'], 400);

        $columnMap = [
            'playlist'        => 'playlist_add_to_cart',
            'story'           => 'story_add_to_cart',
            'productPageReel' => 'product_page_reel_add_to_cart',
            'ppStory'         => 'product_page_story_add_to_cart',
            'reelPop'         => 'reel_pop_add_to_cart',
        ];
        $col = $columnMap[$addType] ?? 'playlist_add_to_cart';
        Reel::where('id', $reelId)->increment($col);

        return response()->json(['message' => 'Cart count recorded']);
    }

    /** POST /api/analytics/impression */
    public function impression(Request $request)
    {
        $reelId  = $request->input('reelId');
        $impType = $request->input('impType', 'playlist');

        if (!$reelId) return response()->json(['error' => 'reelId required'], 400);

        $columnMap = [
            'playlist'        => 'playlist_impressions',
            'story'           => 'story_impressions',
            'productPageReel' => 'product_page_reel_impressions',
            'ppStory'         => 'product_page_story_impressions',
            'reelPop'         => 'reel_pop_impressions',
        ];
        $col = $columnMap[$impType] ?? 'playlist_impressions';
        Reel::where('id', $reelId)->increment($col);

        return response()->json(['message' => 'Impression recorded']);
    }

    /** GET /api/analytics/revenue-chart */
    public function revenueChart(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $analytics = AnalyticsModel::where('shop', trim($shop))->first();
        if (!$analytics) return response()->json(['data' => []]);

        $daily = AnalyticsDailyRevenue::where('analytics_id', $analytics->id)
            ->orderBy('date')->get();

        return response()->json(['data' => $daily]);
    }

    /** GET /api/analytics/order-chart */
    public function orderChart(Request $request)
    {
        $shop = $request->query('shop', '');
        $analytics = AnalyticsModel::where('shop', trim($shop))->first();
        if (!$analytics) return response()->json(['data' => []]);

        $orders = AnalyticsDailyOrder::where('analytics_id', $analytics->id)->orderBy('date')->get();
        return response()->json(['data' => $orders]);
    }
}

// ═══════════════════════════════════════════════════
// User Controller
// ═══════════════════════════════════════════════════
class UserController extends Controller
{
    /** POST /api/user */
    public function store(Request $request)
    {
        $data = $request->only(['first_name', 'last_name', 'email', 'store_url', 'phone_number', 'designation']);
        if (empty($data['email'])) return response()->json(['error' => 'Email is required'], 400);

        $user = UserInfo::updateOrCreate(['email' => $data['email']], $data);
        return response()->json(['message' => 'User saved', 'data' => $user], 201);
    }

    /** GET /api/user */
    public function show(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $user = UserInfo::where('store_url', trim($shop))->first();
        return response()->json(['data' => $user]);
    }
}

// ═══════════════════════════════════════════════════
// Customize Controller
// ═══════════════════════════════════════════════════
class CustomizeController extends Controller
{
    /** GET /api/customize-design */
    public function show(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);
        return response()->json(['data' => Customize::where('shop_name', trim($shop))->first()]);
    }

    /** POST /api/customize-design */
    public function upsert(Request $request)
    {
        $shop     = $request->query('shop', '');
        $settings = $request->input('settings', []);
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $cust = Customize::updateOrCreate(['shop_name' => trim($shop)], ['settings' => $settings]);
        return response()->json(['message' => 'Settings saved', 'data' => $cust]);
    }
}

// ═══════════════════════════════════════════════════
// Quiz Controller
// ═══════════════════════════════════════════════════
class QuizController extends Controller
{
    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => Quiz::where('shop_name', trim($shop))->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $quiz = Quiz::create(array_merge($request->only(['title', 'questions']), ['shop_name' => trim($shop)]));
        return response()->json(['data' => $quiz], 201);
    }

    public function update(Request $request, string $id)
    {
        $quiz = Quiz::find($id);
        if (!$quiz) return response()->json(['error' => 'Not found'], 404);
        $quiz->update($request->only(['title', 'questions']));
        return response()->json(['data' => $quiz]);
    }

    public function destroy(string $id)
    {
        Quiz::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}

// ═══════════════════════════════════════════════════
// Button Link Controller
// ═══════════════════════════════════════════════════
class ButtonLinkController extends Controller
{
    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => ButtonLink::where('shop_name', trim($shop))->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $bl   = ButtonLink::create(array_merge($request->only(['title', 'url', 'button_text', 'button_color', 'text_color']), ['shop_name' => trim($shop)]));
        return response()->json(['data' => $bl], 201);
    }

    public function update(Request $request, string $id)
    {
        $bl = ButtonLink::find($id);
        if (!$bl) return response()->json(['error' => 'Not found'], 404);
        $bl->update($request->only(['title', 'url', 'button_text', 'button_color', 'text_color']));
        return response()->json(['data' => $bl]);
    }

    public function destroy(string $id)
    {
        ButtonLink::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}

// ═══════════════════════════════════════════════════
// Contact Us Controller
// ═══════════════════════════════════════════════════
class ContactUsController extends Controller
{
    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $data = array_merge($request->only(['name', 'email', 'message']), ['shop_name' => trim($shop)]);
        ContactUs::create($data);
        return response()->json(['message' => 'Message sent'], 201);
    }
}

// ═══════════════════════════════════════════════════
// Reminder Controller
// ═══════════════════════════════════════════════════
class ReminderController extends Controller
{
    public function store(Request $request)
    {
        $shop     = $request->query('shop', '');
        $email    = $request->input('email', '');
        $planType = $request->input('planType', '');

        Reminder::updateOrCreate(
            ['shop_name' => trim($shop), 'plan_type' => $planType],
            ['email' => $email, 'is_sent' => false]
        );

        return response()->json(['message' => 'Reminder set']);
    }

    /** POST /api/app-review */
    public function storeReview(Request $request)
    {
        $shop   = $request->query('shop', '');
        $rating = $request->input('rating');
        $text   = $request->input('reviewText', '');

        Review::create(['shop_name' => trim($shop), 'rating' => $rating, 'review_text' => $text, 'is_submitted' => true]);
        return response()->json(['message' => 'Review saved'], 201);
    }
}

// ═══════════════════════════════════════════════════
// Product Status Controller
// ═══════════════════════════════════════════════════
class ProductStatusController extends Controller
{
    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => ProductStatus::where('shop_name', trim($shop))->get()]);
    }

    public function upsert(Request $request)
    {
        $shop      = $request->query('shop', '');
        $productId = $request->input('productId', '');
        $status    = $request->input('status', '');

        ProductStatus::updateOrCreate(
            ['shop_name' => trim($shop), 'product_id' => $productId],
            ['status' => $status]
        );

        return response()->json(['message' => 'Status updated']);
    }
}

// ═══════════════════════════════════════════════════
// Product Controller (Shopify products proxy)
// ═══════════════════════════════════════════════════
class ProductController extends Controller
{
    public function __construct(private ShopifyService $shopifyService) {}

    /** GET /api/products/get-single-products */
    public function getSingleProducts(Request $request)
    {
        $shop       = $request->query('shop', '');
        $productIds = $request->query('productIds', '');

        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) return response()->json(['error' => 'Shop not found'], 404);

        try {
            $ids      = array_filter(explode(',', $productIds));
            $products = $this->shopifyService->getProducts(trim($shop), $credential->access_token, $ids);
            return response()->json(['data' => $products]);
        } catch (\Exception $e) {
            Log::error('getSingleProducts error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch products'], 500);
        }
    }

    /** GET /api/products/collections */
    public function getCollections(Request $request)
    {
        $shop = $request->query('shop', '');
        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) return response()->json(['error' => 'Shop not found'], 404);

        try {
            $collections = $this->shopifyService->getCollections(trim($shop), $credential->access_token);
            return response()->json(['data' => $collections]);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to fetch collections'], 500);
        }
    }
}