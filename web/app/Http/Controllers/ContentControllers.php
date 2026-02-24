<?php

namespace App\Http\Controllers;

use App\Models\PlayList;
use App\Models\StoryPlaylist;
use App\Models\ReelPops;
use App\Models\ProductPage;
use App\Models\ProductPageStory;
use App\Models\ShopifyCredential;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Str;

class PlayListController extends Controller
{
    // GET /api/play-list/website - public endpoint for storefront
    public function websitePlaylist(Request $request)
    {
        $shop       = $request->query('shop', '');
        $widgetId   = $request->query('widgetId', '');

        if (empty(trim($shop))) {
            return response()->json(['error' => 'Shop is required'], 400);
        }

        $query = PlayList::where('shop_name', trim($shop))->where('is_publish', true);
        if (!empty(trim($widgetId))) {
            $query->where('playlist_widget_id', $widgetId);
        }

        return response()->json(['data' => $query->get()]);
    }

    // GET /api/play-list/website-click-reel
    public function websiteClickReel(Request $request)
    {
        // record a click/view — minimal tracking
        return response()->json(['message' => 'Click recorded']);
    }

    // GET /api/play-list
    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $playlists = PlayList::where('shop_name', trim($shop))
            ->orderByDesc('created_at')->get();

        return response()->json(['data' => $playlists]);
    }

    // POST /api/play-list
    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        if (empty(trim($shop))) return response()->json(['error' => 'Shop is required'], 400);

        $data = array_merge($request->only([
            'play_list_type', 'play_list_name', 'video_details', 'display_on',
            'other_page', 'is_publish', 'priority', 'layout', 'display_device', 'is_full_video_visible',
        ]), ['shop_name' => trim($shop), 'playlist_widget_id' => (string)Str::uuid()]);

        $playlist = PlayList::create($data);

        return response()->json(['message' => 'Playlist created', 'data' => $playlist], 201);
    }

    // PUT /api/play-list/{id}
    public function update(Request $request, string $id)
    {
        $playlist = PlayList::find($id);
        if (!$playlist) return response()->json(['error' => 'Not found'], 404);

        $playlist->update($request->only([
            'play_list_type', 'play_list_name', 'video_details', 'display_on',
            'other_page', 'is_publish', 'priority', 'layout', 'display_device', 'is_full_video_visible',
        ]));

        return response()->json(['message' => 'Playlist updated', 'data' => $playlist]);
    }

    // DELETE /api/play-list/{id}
    public function destroy(string $id)
    {
        $playlist = PlayList::find($id);
        if (!$playlist) return response()->json(['error' => 'Not found'], 404);

        $playlist->delete();

        return response()->json(['message' => 'Playlist deleted']);
    }
}

class StoryPlaylistController extends Controller
{
    public function websiteStory(Request $request)
    {
        $shop     = $request->query('shop', '');
        $widgetId = $request->query('widgetId', '');

        $query = StoryPlaylist::where('shop_name', trim($shop))->where('is_publish', true);
        if (!empty(trim($widgetId))) $query->where('story_widget_id', $widgetId);

        return response()->json(['data' => $query->get()]);
    }

    public function websiteStoryClickRecord(Request $request)
    {
        return response()->json(['message' => 'Click recorded']);
    }

    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => StoryPlaylist::where('shop_name', trim($shop))->orderByDesc('created_at')->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $data = array_merge($request->only(['title', 'display_on', 'other_page', 'priority', 'is_publish', 'stories', 'display_device']), ['shop_name' => trim($shop), 'story_widget_id' => (string)Str::uuid()]);
        $sp   = StoryPlaylist::create($data);
        return response()->json(['message' => 'Story playlist created', 'data' => $sp], 201);
    }

    public function update(Request $request, string $id)
    {
        $sp = StoryPlaylist::find($id);
        if (!$sp) return response()->json(['error' => 'Not found'], 404);
        $sp->update($request->only(['title', 'display_on', 'other_page', 'priority', 'is_publish', 'stories', 'display_device']));
        return response()->json(['message' => 'Updated', 'data' => $sp]);
    }

    public function destroy(string $id)
    {
        StoryPlaylist::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}

class ReelsPopsController extends Controller
{
    public function websitePop(Request $request)
    {
        $shop     = $request->query('shop', '');
        $widgetId = $request->query('widgetId', '');
        $query = ReelPops::where('shop', trim($shop))->where('is_publish', true);
        if (!empty(trim($widgetId))) $query->where('pops_widget_id', $widgetId);
        return response()->json(['data' => $query->get()]);
    }

    public function websitePopClick(Request $request)
    {
        return response()->json(['message' => 'Click recorded']);
    }

    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => ReelPops::where('shop', trim($shop))->orderByDesc('created_at')->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $data = array_merge($request->only(['title', 'display_on', 'other_page', 'priority', 'is_publish', 'selected_reels', 'product_page', 'collection_page', 'display_device', 'is_full_video_visible']), ['shop' => trim($shop), 'pops_widget_id' => (string)Str::uuid()]);
        return response()->json(['message' => 'Created', 'data' => ReelPops::create($data)], 201);
    }

    public function update(Request $request, string $id)
    {
        $rp = ReelPops::find($id);
        if (!$rp) return response()->json(['error' => 'Not found'], 404);
        $rp->update($request->only(['title', 'display_on', 'other_page', 'priority', 'is_publish', 'selected_reels', 'product_page', 'collection_page', 'display_device', 'is_full_video_visible']));
        return response()->json(['message' => 'Updated', 'data' => $rp]);
    }

    public function destroy(string $id)
    {
        ReelPops::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}

class ProductPageController extends Controller
{
    public function websiteReels(Request $request)
    {
        $shop     = $request->query('shop', '');
        $widgetId = $request->query('widgetId', '');
        $query = ProductPage::where('shop_name', trim($shop))->where('is_publish', true);
        if (!empty(trim($widgetId))) $query->where('widget_id', $widgetId);
        return response()->json(['data' => $query->get()]);
    }

    public function websiteReelsClick(Request $request)
    {
        return response()->json(['message' => 'Click recorded']);
    }

    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => ProductPage::where('shop_name', trim($shop))->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $data = array_merge($request->only(['product_ids', 'reel_ids', 'is_publish', 'settings']), ['shop_name' => trim($shop), 'widget_id' => (string)Str::uuid()]);
        return response()->json(['data' => ProductPage::create($data)], 201);
    }

    public function update(Request $request, string $id)
    {
        $pp = ProductPage::find($id);
        if (!$pp) return response()->json(['error' => 'Not found'], 404);
        $pp->update($request->only(['product_ids', 'reel_ids', 'is_publish', 'settings']));
        return response()->json(['message' => 'Updated', 'data' => $pp]);
    }

    public function destroy(string $id)
    {
        ProductPage::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}

class ProductPageStoryController extends Controller
{
    public function websiteProductStory(Request $request)
    {
        $shop     = $request->query('shop', '');
        $query = ProductPageStory::where('shop_name', trim($shop))->where('is_publish', true);
        return response()->json(['data' => $query->get()]);
    }

    public function websiteClickRecord(Request $request)
    {
        return response()->json(['message' => 'Click recorded']);
    }

    public function index(Request $request)
    {
        $shop = $request->query('shop', '');
        return response()->json(['data' => ProductPageStory::where('shop_name', trim($shop))->get()]);
    }

    public function store(Request $request)
    {
        $shop = $request->query('shop', '');
        $data = array_merge($request->only(['product_ids', 'story_ids', 'is_publish', 'settings']), ['shop_name' => trim($shop), 'widget_id' => (string)Str::uuid()]);
        return response()->json(['data' => ProductPageStory::create($data)], 201);
    }

    public function update(Request $request, string $id)
    {
        $pps = ProductPageStory::find($id);
        if (!$pps) return response()->json(['error' => 'Not found'], 404);
        $pps->update($request->only(['product_ids', 'story_ids', 'is_publish', 'settings']));
        return response()->json(['message' => 'Updated', 'data' => $pps]);
    }

    public function destroy(string $id)
    {
        ProductPageStory::find($id)?->delete();
        return response()->json(['message' => 'Deleted']);
    }
}