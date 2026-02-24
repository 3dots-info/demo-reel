<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ReelController;
use App\Http\Controllers\PlayListController;
use App\Http\Controllers\StoryPlaylistController;
use App\Http\Controllers\ProductPageController;
use App\Http\Controllers\ProductPageStoryController;
use App\Http\Controllers\ReelsPopsController;
use App\Http\Controllers\SubscriptionController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\CustomizeController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\WebhookController;
use App\Http\Controllers\ContactUsController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\ButtonLinkController;
use App\Http\Controllers\ProductStatusController;
use App\Http\Controllers\ReminderController;
use App\Http\Controllers\ProductController;
use App\Http\Middleware\VerifyShopifyWebhook;

/*
 |--------------------------------------------------------------------------
 | API Routes — /api/*
 | Mirrors all 18 Express route files from server/src/routes/
 |--------------------------------------------------------------------------
 */

// ─── Auth Routes ──────────────────────────────────────────────────────────────
// Replaces: routes/auth.route.js  →  GET/POST /auth, GET /auth/callback
Route::get('/auth', [AuthController::class , 'initiateAuth']);
Route::post('/auth', [AuthController::class , 'initiateAuth']);
Route::get('/auth/callback', [AuthController::class , 'handleAuthCallback']);

// ─── Webhook Routes ────────────────────────────────────────────────────────────
// Replaces: routes/webhook.route.js
// These routes use HMAC verification middleware (not standard auth)
Route::prefix('webhooks')->middleware(VerifyShopifyWebhook::class)->group(function () {
    Route::post('/app_uninstalled', [WebhookController::class , 'handleUninstall']);
    Route::post('/order-created', [WebhookController::class , 'handleOrderCreated']);
    Route::post('/customers/data_request', [WebhookController::class , 'dataRequest']);
    Route::post('/customers/redact', [WebhookController::class , 'customerRedact']);
    Route::post('/shop/redact', [WebhookController::class , 'shopRedact']);
});

// ─── Public Storefront Endpoints (no auth required) ──────────────────────────
// Replaces excluded routes from verifySession middleware in app.js

// Analytics public events
Route::post('/analytics/video-time', [AnalyticsController::class , 'videoTime']);
Route::post('/analytics/reel-views', [AnalyticsController::class , 'reelViews']);
Route::post('/analytics/cartcount', [AnalyticsController::class , 'cartCount']);
Route::post('/analytics/impression', [AnalyticsController::class , 'impression']);

// Subscription plan confirmation (Shopify redirect callback)
Route::get('/sub-scription/plan-confirmation', [SubscriptionController::class , 'planConfirmation']);

// Product proxy (public)
Route::get('/products/get-single-products', [ProductController::class , 'getSingleProducts']);

// Playlist / Story / ProductPage / ProductPageStory / ReelPops — website-facing public endpoints
Route::get('/play-list/website', [PlayListController::class , 'websitePlaylist']);
Route::get('/play-list/website-click-reel', [PlayListController::class , 'websiteClickReel']);
Route::get('/story-playlist/website-story', [StoryPlaylistController::class , 'websiteStory']);
Route::get('/story-playlist/website-story/click-record', [StoryPlaylistController::class , 'websiteStoryClickRecord']);
Route::get('/product-page-story/website-product-story', [ProductPageStoryController::class , 'websiteProductStory']);
Route::get('/product-page-story/website-click-record', [ProductPageStoryController::class , 'websiteClickRecord']);
Route::get('/product-page-reels/website-reels', [ProductPageController::class , 'websiteReels']);
Route::get('/product-page-reels/website-reels-click', [ProductPageController::class , 'websiteReelsClick']);
Route::get('/reel-pops/website-pop', [ReelsPopsController::class , 'websitePop']);
Route::get('/reel-pops/website-Pop-click', [ReelsPopsController::class , 'websitePopClick']);

// ─── Protected App Routes (require shop auth) ─────────────────────────────────
// Add your auth middleware here once Shopify session validation is set up
// Route::middleware('shopify.auth')->group(function () {

// ── Reels Library ──────────────────────────────────────────────────────
// Replaces: routes/reel.route.js
Route::prefix('reels-library')->group(function () {
    Route::post('/reel', [ReelController::class , 'addReel']);
    Route::get('/reels/{path}', [ReelController::class , 'getAllReels']);
    Route::get('/reel/{id}', [ReelController::class , 'getReelById']);
    Route::put('/edit-reel/{id}', [ReelController::class , 'editReel']);
    Route::delete('/delete', [ReelController::class , 'deleteReels']);
    Route::post('/duplicate-reels', [ReelController::class , 'duplicateReels']);
    Route::post('/set-action', [ReelController::class , 'setAnAction']);
    Route::get('/attach-reels-list', [ReelController::class , 'attachReelList']);
    Route::get('/content-files', [ReelController::class , 'shopifyContentFiles']);
    Route::get('/ig/{username}/reels', [ReelController::class , 'instaUserData']);
    Route::get('/byurl/ig/reels', [ReelController::class , 'instaUrlData']);
});

// ── Playlists ──────────────────────────────────────────────────────────
// Replaces: routes/playList.route.js
Route::prefix('play-list')->group(function () {
    Route::get('/', [PlayListController::class , 'index']);
    Route::post('/', [PlayListController::class , 'store']);
    Route::put('/{id}', [PlayListController::class , 'update']);
    Route::delete('/{id}', [PlayListController::class , 'destroy']);
});

// ── Story Playlists ────────────────────────────────────────────────────
// Replaces: routes/storyplaylist.route.js
Route::prefix('story-playlist')->group(function () {
    Route::get('/', [StoryPlaylistController::class , 'index']);
    Route::post('/', [StoryPlaylistController::class , 'store']);
    Route::put('/{id}', [StoryPlaylistController::class , 'update']);
    Route::delete('/{id}', [StoryPlaylistController::class , 'destroy']);
});

// ── Product Page Reels ─────────────────────────────────────────────────
// Replaces: routes/productPage.route.js
Route::prefix('product-page-reels')->group(function () {
    Route::get('/', [ProductPageController::class , 'index']);
    Route::post('/', [ProductPageController::class , 'store']);
    Route::put('/{id}', [ProductPageController::class , 'update']);
    Route::delete('/{id}', [ProductPageController::class , 'destroy']);
});

// ── Product Page Stories ───────────────────────────────────────────────
// Replaces: routes/productPageStory.route.js
Route::prefix('product-page-story')->group(function () {
    Route::get('/', [ProductPageStoryController::class , 'index']);
    Route::post('/', [ProductPageStoryController::class , 'store']);
    Route::put('/{id}', [ProductPageStoryController::class , 'update']);
    Route::delete('/{id}', [ProductPageStoryController::class , 'destroy']);
});

// ── Reel Pops ──────────────────────────────────────────────────────────
// Replaces: routes/reelsPops.route.js
Route::prefix('reel-pops')->group(function () {
    Route::get('/', [ReelsPopsController::class , 'index']);
    Route::post('/', [ReelsPopsController::class , 'store']);
    Route::put('/{id}', [ReelsPopsController::class , 'update']);
    Route::delete('/{id}', [ReelsPopsController::class , 'destroy']);
});

// ── Subscriptions ──────────────────────────────────────────────────────
// Replaces: routes/subScription.route.js
Route::prefix('sub-scription')->group(function () {
    Route::get('/plans', [SubscriptionController::class , 'getPlans']);
    Route::get('/status', [SubscriptionController::class , 'getStatus']);
    Route::post('/create-charge', [SubscriptionController::class , 'createCharge']);
    Route::post('/cancel', [SubscriptionController::class , 'cancelSubscription']);
});

// ── Analytics ──────────────────────────────────────────────────────────
// Replaces: routes/analytics.route.js
Route::prefix('analytics')->group(function () {
    Route::get('/dashboard', [AnalyticsController::class , 'dashboard']);
    Route::get('/revenue-chart', [AnalyticsController::class , 'revenueChart']);
    Route::get('/order-chart', [AnalyticsController::class , 'orderChart']);
});

// ── Customize Design ───────────────────────────────────────────────────
// Replaces: routes/customize.route.js
Route::prefix('customize-design')->group(function () {
    Route::get('/', [CustomizeController::class , 'show']);
    Route::post('/', [CustomizeController::class , 'upsert']);
});

// ── User ───────────────────────────────────────────────────────────────
// Replaces: routes/user.route.js
Route::prefix('user')->group(function () {
    Route::get('/', [UserController::class , 'show']);
    Route::post('/', [UserController::class , 'store']);
});

// ── Products ───────────────────────────────────────────────────────────
// Replaces: routes/product.route.js
Route::prefix('products')->group(function () {
    Route::get('/collections', [ProductController::class , 'getCollections']);
});

// ── Quiz ───────────────────────────────────────────────────────────────
// Replaces: routes/quize.route.js
Route::prefix('quize')->group(function () {
    Route::get('/', [QuizController::class , 'index']);
    Route::post('/', [QuizController::class , 'store']);
    Route::put('/{id}', [QuizController::class , 'update']);
    Route::delete('/{id}', [QuizController::class , 'destroy']);
});

// ── Button Links ───────────────────────────────────────────────────────
// Replaces: routes/buttonLink.route.js
Route::prefix('link')->group(function () {
    Route::get('/', [ButtonLinkController::class , 'index']);
    Route::post('/', [ButtonLinkController::class , 'store']);
    Route::put('/{id}', [ButtonLinkController::class , 'update']);
    Route::delete('/{id}', [ButtonLinkController::class , 'destroy']);
});

// ── Contact Us ─────────────────────────────────────────────────────────
// Replaces: routes/contactUs.route.js
Route::post('/contact-us', [ContactUsController::class , 'store']);

// ── Reminders & Reviews ────────────────────────────────────────────────
// Replaces: routes/reminder.route.js (also handles /app-review)
Route::post('/reminder-subscription', [ReminderController::class , 'store']);
Route::post('/app-review', [ReminderController::class , 'storeReview']);

// ── Product Status ─────────────────────────────────────────────────────
// Replaces: routes/productStatus.route.js
Route::prefix('change-product-staus')->group(function () {
    Route::get('/', [ProductStatusController::class , 'index']);
    Route::post('/', [ProductStatusController::class , 'upsert']);
});

// }); // end middleware group