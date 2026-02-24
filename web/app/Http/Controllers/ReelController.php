<?php

namespace App\Http\Controllers;

use App\Models\Reel;
use App\Models\Subscription;
use App\Models\ShopifyCredential;
use App\Services\ShopifyService;
use App\Services\VideoService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ReelController extends Controller
{
    public function __construct(
        private ShopifyService $shopifyService,
        private VideoService   $videoService,
    ) {}

    /**
     * POST /api/reels-library/reel
     * Upload one or more reels. Handles device, instagram, tiktok, shopify, instagram_user sources.
     */
    public function addReel(Request $request)
    {
        $shop        = $request->query('shop', '');
        $importFrom  = $request->input('importFrom', '');
        $reelLink    = $request->input('reelLink', '');
        $contentFiles = $request->input('contentFiles');
        $reelsList   = $request->input('reelsList');

        if (empty(trim($shop))) {
            return response()->json(['error' => 'Shop query parameter is required!'], 400);
        }
        if (empty(trim($importFrom))) {
            return response()->json(['error' => 'importFrom is required'], 400);
        }

        $cleanedImportFrom = strtolower(trim($importFrom, '"'));
        $parsedContentFiles = is_string($contentFiles)
            ? json_decode($contentFiles, true)
            : $contentFiles;

        if ($cleanedImportFrom === 'shopify' && empty($parsedContentFiles)) {
            return response()->json(['error' => 'Please select the content files'], 400);
        }
        if ($cleanedImportFrom === 'shopify' && count($parsedContentFiles) > 5) {
            return response()->json(['error' => 'Only 5 content files can be selected at a time'], 400);
        }

        $trimShop = trim($shop);

        $credential   = ShopifyCredential::findByShop($trimShop);
        $subscription = Subscription::where('shop_name', $trimShop)->first();

        if (!$subscription || $subscription->status !== 'active') {
            return response()->json(['error' => 'Please activate your subscription plan'], 400);
        }
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        // Check upload limit
        $uploadedCount = Reel::where('shop_name', $trimShop)->count();
        $newFilesCount = match ($cleanedImportFrom) {
            'shopify'        => count($parsedContentFiles ?? []),
            'instagram_user' => count($reelsList ?? []),
            default          => 1,
        };

        if ($uploadedCount + $newFilesCount > $subscription->video_limit) {
            return response()->json([
                'error' => "Upload limit reached. You can only upload {$subscription->video_limit} videos with the {$subscription->plan_type}.",
            ], 400);
        }

        $accessToken = $credential->access_token;
        $startTime   = 0;
        $endTime     = 4;

        try {
            $uploadedVideos = [];

            if ($cleanedImportFrom === 'shopify') {
                foreach ($parsedContentFiles as $file) {
                    $result = $this->processShopifyFile($file, $trimShop, $accessToken, $startTime, $endTime, $cleanedImportFrom);
                    if ($result) $uploadedVideos[] = $result;
                }
            } elseif ($cleanedImportFrom === 'instagram_user') {
                foreach (array_chunk($reelsList, 3) as $chunk) {
                    foreach ($chunk as $reel) {
                        try {
                            $localFile = $this->videoService->downloadFromUrl($reel['download_url']);
                            if ($localFile) {
                                $result = $this->processLocalFile($localFile, $trimShop, $accessToken, $startTime, $endTime, 'instagram', $reelLink);
                                if ($result) $uploadedVideos[] = $result;
                            }
                        } catch (\Exception $e) {
                            Log::warning('Instagram reel download failed: ' . $e->getMessage());
                        }
                    }
                }
            } else {
                // device / instagram / tiktok — file uploaded via multipart
                $file = $request->file('video');
                if (!$file) {
                    return response()->json(['error' => 'No video file uploaded'], 400);
                }
                $localPath = $file->store('tmp_uploads');
                $result = $this->processLocalFile(
                    storage_path("app/{$localPath}"),
                    $trimShop, $accessToken, $startTime, $endTime, $cleanedImportFrom, $reelLink,
                    $file->getClientOriginalName()
                );
                if ($result) $uploadedVideos[] = $result;
            }

            if (count($uploadedVideos) > 0) {
                return response()->json(['message' => 'Videos uploaded successfully'], 201);
            }

            return response()->json(['error' => 'No videos were successfully uploaded'], 500);
        } catch (\Exception $e) {
            Log::error('addReel error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to upload videos'], 500);
        }
    }

    private function processShopifyFile(array $file, string $shop, string $token, int $start, int $end, string $source): ?array
    {
        try {
            $trimmedPath = $this->videoService->trimVideo($file['url'], $start, $end);
            if (!$trimmedPath) return null;

            $trimUpload = $this->shopifyService->uploadVideoFile($shop, $token, $trimmedPath);
            $fullPoster = $this->shopifyService->uploadImageFile($shop, $token, $this->videoService->generatePoster($file['url']));
            $trimPoster = $this->shopifyService->uploadImageFile($shop, $token, $this->videoService->generatePoster($trimUpload['url']));

            @unlink($trimmedPath);

            if (!$trimUpload || !$fullPoster || !$trimPoster) return null;

            return Reel::create([
                'reel_title'                     => basename($file['url']),
                'import_from'                    => $source,
                'reel_link'                      => '',
                'shop_name'                      => $shop,
                'shopify_file_id'                => $file['id'],
                'reel_upload_link'               => $file['url'],
                'trimmed_video_shopify_file_id'  => $trimUpload['id'],
                'trimmed_video_upload_link'      => $trimUpload['url'],
                'full_video_poster_url'          => $fullPoster['url'],
                'full_video_poster_file_id'      => $fullPoster['id'],
                'trim_video_poster_url'          => $trimPoster['url'],
                'trim_video_poster_file_id'      => $trimPoster['id'],
                'start_time'                     => $start,
                'end_time'                       => $end,
            ])->toArray();
        } catch (\Exception $e) {
            Log::error('processShopifyFile error: ' . $e->getMessage());
            return null;
        }
    }

    private function processLocalFile(
        string $localPath, string $shop, string $token, int $start, int $end,
        string $source, string $reelLink = '', string $originalName = ''
    ): ?array {
        try {
            $videoUpload = $this->shopifyService->uploadVideoFile($shop, $token, $localPath);
            if (!$videoUpload) return null;

            $trimmedPath = $this->videoService->trimVideo($videoUpload['url'], $start, $end);
            if (!$trimmedPath) {
                $this->shopifyService->deleteFile($shop, $token, $videoUpload['id']);
                return null;
            }

            $trimUpload = $this->shopifyService->uploadVideoFile($shop, $token, $trimmedPath);
            $fullPoster = $this->shopifyService->uploadImageFile($shop, $token, $this->videoService->generatePoster($videoUpload['url']));
            $trimPoster = $this->shopifyService->uploadImageFile($shop, $token, $this->videoService->generatePoster($trimUpload['url']));

            @unlink($trimmedPath);
            @unlink($localPath);

            if (!$trimUpload || !$fullPoster || !$trimPoster) return null;

            return Reel::create([
                'reel_title'                     => $originalName ?: basename($localPath),
                'import_from'                    => $source,
                'reel_link'                      => $reelLink,
                'shop_name'                      => $shop,
                'shopify_file_id'                => $videoUpload['id'],
                'reel_upload_link'               => $videoUpload['url'],
                'trimmed_video_shopify_file_id'  => $trimUpload['id'],
                'trimmed_video_upload_link'      => $trimUpload['url'],
                'full_video_poster_url'          => $fullPoster['url'],
                'full_video_poster_file_id'      => $fullPoster['id'],
                'trim_video_poster_url'          => $trimPoster['url'],
                'trim_video_poster_file_id'      => $trimPoster['id'],
                'start_time'                     => $start,
                'end_time'                       => $end,
            ])->toArray();
        } catch (\Exception $e) {
            Log::error('processLocalFile error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * GET /api/reels-library/reels/{path}
     * Get paginated list of reels with optional filters.
     */
    public function getAllReels(Request $request, string $path)
    {
        $shop   = $request->query('shop', '');
        $status = $request->query('status', 'all');
        $limit  = (int)($request->query('limit', 10));
        $page   = (int)($request->query('page', 1));
        $sortBy = $request->query('sortBy', '');
        $search = $request->query('search', '');

        if (empty(trim($shop))) {
            return response()->json(['error' => 'Shop query parameter is required!'], 400);
        }

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        $query = Reel::where('shop_name', trim($shop));

        if ($path !== 'all') {
            $query->where('import_from', 'LIKE', $path);
        }
        if ($status !== 'all') {
            $query->where('reel_status', $status);
        }
        if (!empty(trim($search))) {
            $query->where('reel_title', 'LIKE', "%{$search}%");
        }

        // Sorting
        $sortableFields = ['Most Viewed' => ['trial_views', 'desc'], 'Least Viewed' => ['trial_views', 'asc'], 'Oldest First' => ['created_at', 'asc']];
        [$col, $dir] = $sortableFields[$sortBy] ?? ['created_at', 'desc'];
        $query->orderBy($col, $dir);

        $total = $query->count();
        $reels = $query->skip(($page - 1) * $limit)->take($limit)
            ->select([
                'id', 'reel_title', 'import_from', 'reel_status', 'trimmed_video_upload_link',
                'reel_upload_link', 'total_revenue', 'billing_views', 'trial_views',
                'created_at', 'thumbnail_url', 'interaction', 'product_ids',
            ])->get()
            ->map(function ($reel) use ($credential) {
                $arr = $reel->toArray();
                $arr['currency_code'] = $credential->currency_code;
                $arr['total_views']   = ($reel->billing_views + $reel->trial_views);
                return $arr;
            });

        return response()->json([
            'message' => 'Records retrieved successfully',
            'data'    => $reels,
            'pagination' => [
                'totalRecords' => $total,
                'totalPages'   => (int)ceil($total / $limit),
                'currentPage'  => $page,
                'itemsPerPage' => $limit,
            ],
        ]);
    }

    /**
     * GET /api/reels-library/reel/{id}
     * Get a single reel by ID.
     */
    public function getReelById(Request $request, string $id)
    {
        $reel = Reel::find($id);
        if (!$reel) {
            return response()->json(['error' => 'Record not found'], 404);
        }

        $credential = ShopifyCredential::findByShop($reel->shop_name);
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        $data = $reel->toArray();

        // Attach quiz / button link details if interaction type matches
        if ($reel->interaction === 'quiz' && $reel->quiz_id) {
            $data['quiz_details'] = \App\Models\Quiz::find($reel->quiz_id)?->toArray();
        }
        if ($reel->interaction === 'buttonLink' && $reel->button_link_id) {
            $data['button_link_details'] = \App\Models\ButtonLink::find($reel->button_link_id)?->toArray();
        }

        return response()->json(['message' => 'Reel fetched successfully', 'data' => $data]);
    }

    /**
     * PUT /api/reels-library/edit-reel/{id}
     * Edit reel metadata, re-trim video if timestamps changed, update thumbnail.
     */
    public function editReel(Request $request, string $id)
    {
        $shop         = $request->query('shop', '');
        $reelTitle    = $request->input('reelTitle', '');
        $reelStatus   = $request->input('reelStatus', '');
        $interaction  = $request->input('interaction', '');
        $startTime    = $request->input('startTime', 0);
        $endTime      = $request->input('endTime', 4);
        $productIds   = $request->input('productIds', '[]');
        $removeThumbnail = $request->input('removeThumbnail', 'false');

        if (empty(trim($shop)) || empty(trim($reelTitle)) || empty(trim($interaction))) {
            return response()->json(['error' => 'Missing required fields'], 400);
        }

        $reel = Reel::find($id);
        if (!$reel) {
            return response()->json(['error' => 'Video record not found'], 404);
        }

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        $parsedProductIds = is_string($productIds) ? json_decode($productIds, true) : $productIds;
        $updateData = [
            'reel_title'   => $reelTitle,
            'reel_status'  => $reelStatus,
            'interaction'  => $interaction,
            'product_ids'  => $interaction === 'noAction' ? [] : ($parsedProductIds ?? []),
            'start_time'   => (int)$startTime,
            'end_time'     => (int)$endTime,
        ];

        // Re-trim video if timestamps changed
        if ((int)$startTime !== $reel->start_time || (int)$endTime !== $reel->end_time) {
            try {
                $trimmedPath = $this->videoService->trimVideo($reel->reel_upload_link, (int)$startTime, (int)$endTime);
                if ($trimmedPath) {
                    // Delete old trimmed video
                    if ($reel->trimmed_video_shopify_file_id) {
                        $this->shopifyService->deleteFile($shop, $credential->access_token, $reel->trimmed_video_shopify_file_id);
                    }
                    $trimUpload = $this->shopifyService->uploadVideoFile($shop, $credential->access_token, $trimmedPath);
                    $trimPoster = $this->shopifyService->uploadImageFile($shop, $credential->access_token, $this->videoService->generatePoster($trimUpload['url']));
                    @unlink($trimmedPath);

                    $updateData['trimmed_video_upload_link']     = $trimUpload['url'];
                    $updateData['trimmed_video_shopify_file_id'] = $trimUpload['id'];
                    $updateData['trim_video_poster_url']         = $trimPoster['url'];
                    $updateData['trim_video_poster_file_id']     = $trimPoster['id'];
                }
            } catch (\Exception $e) {
                Log::error('Re-trim error: ' . $e->getMessage());
            }
        }

        // Handle thumbnail upload
        $thumbnailFile = $request->file('thumbnail');
        if ($thumbnailFile) {
            $thumbPath   = $thumbnailFile->store('tmp_thumbnails');
            $thumbUpload = $this->shopifyService->uploadImageFile($shop, $credential->access_token, storage_path("app/{$thumbPath}"));
            if ($thumbUpload) {
                if ($reel->thumbnail_file_id) {
                    $this->shopifyService->deleteFile($shop, $credential->access_token, $reel->thumbnail_file_id);
                }
                $updateData['thumbnail_url']     = $thumbUpload['url'];
                $updateData['thumbnail_file_id'] = $thumbUpload['id'];
            }
            @unlink(storage_path("app/{$thumbPath}"));
        } elseif ($removeThumbnail === 'true' && $reel->thumbnail_file_id) {
            $this->shopifyService->deleteFile($shop, $credential->access_token, $reel->thumbnail_file_id);
            $updateData['thumbnail_url']     = null;
            $updateData['thumbnail_file_id'] = null;
        }

        $reel->update($updateData);

        return response()->json(['message' => 'Record updated successfully!']);
    }

    /**
     * DELETE /api/reels-library/delete
     * Delete one or more reels and their Shopify files.
     */
    public function deleteReels(Request $request)
    {
        $shop = $request->query('shop', '');
        $ids  = $request->input('ids', []);

        if (empty(trim($shop)) || empty($ids)) {
            return response()->json(['error' => 'Missing required parameters!'], 400);
        }

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        $reels = Reel::whereIn('id', $ids)->where('shop_name', trim($shop))->get();

        foreach ($reels as $reel) {
            foreach ([
                $reel->shopify_file_id,
                $reel->trimmed_video_shopify_file_id,
                $reel->thumbnail_file_id,
                $reel->full_video_poster_file_id,
                $reel->trim_video_poster_file_id,
            ] as $fileId) {
                if ($fileId) {
                    try {
                        $this->shopifyService->deleteFile(trim($shop), $credential->access_token, $fileId);
                    } catch (\Exception $e) {
                        Log::warning("Failed to delete Shopify file {$fileId}: " . $e->getMessage());
                    }
                }
            }
            $reel->delete();
        }

        return response()->json(['message' => 'Reels deleted successfully']);
    }

    /**
     * POST /api/reels-library/duplicate-reels
     * Duplicate one or more reels.
     */
    public function duplicateReels(Request $request)
    {
        $shop = $request->query('shop', '');
        $ids  = $request->input('ids', []);

        if (empty(trim($shop)) || empty($ids)) {
            return response()->json(['error' => 'Missing required parameters!'], 400);
        }

        $subscription = Subscription::where('shop_name', trim($shop))->first();
        if (!$subscription) {
            return response()->json(['error' => 'Please activate your subscription plan'], 400);
        }

        $uploadedCount = Reel::where('shop_name', trim($shop))->count();
        $leftCount     = $subscription->video_limit - $uploadedCount;

        if ($uploadedCount >= $subscription->video_limit || count($ids) > $leftCount) {
            return response()->json([
                'error' => "Upload limit reached. You can only upload {$subscription->video_limit} videos with the {$subscription->plan_type}.",
            ], 400);
        }

        $duplicated = [];
        foreach ($ids as $id) {
            $original = Reel::find($id);
            if (!$original) continue;

            $newReel = $original->replicate();
            $newReel->reel_title         = $original->reel_title . ' (Copy)';
            $newReel->trial_views        = 0;
            $newReel->billing_views      = 0;
            $newReel->total_revenue      = 0;
            $newReel->button_link_id     = null;
            $newReel->quiz_id            = null;
            $newReel->product_ids        = [];
            $newReel->interaction        = 'noAction';
            $newReel->save();
            $duplicated[] = $newReel->id;
        }

        return response()->json(['message' => 'Reels duplicated successfully', 'data' => $duplicated], 201);
    }

    /**
     * POST /api/reels-library/set-action
     * Set interaction action on a reel (quiz, buttonLink, tagProduct, noAction).
     */
    public function setAnAction(Request $request)
    {
        $id          = $request->input('id');
        $interaction = $request->input('interaction');

        if (empty($id) || empty($interaction)) {
            return response()->json(['error' => 'Missing required fields'], 400);
        }

        $reel = Reel::find($id);
        if (!$reel) {
            return response()->json(['error' => 'Reel not found'], 404);
        }

        $reel->update(['interaction' => $interaction]);

        return response()->json(['message' => 'Action set successfully']);
    }

    /**
     * GET /api/reels-library/attach-reels-list
     * Get a slim list of reels for playlist attachment.
     */
    public function attachReelList(Request $request)
    {
        $shop = $request->query('shop', '');

        if (empty(trim($shop))) {
            return response()->json(['error' => 'Shop query parameter is required'], 400);
        }

        $reels = Reel::where('shop_name', trim($shop))
            ->where('reel_status', 'Active')
            ->select(['id', 'reel_title', 'thumbnail_url', 'trimmed_video_upload_link', 'import_from'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['message' => 'Reels fetched', 'data' => $reels]);
    }

    /**
     * GET /api/reels-library/content-files
     * Fetch Shopify Content Files (videos) via Admin API.
     */
    public function shopifyContentFiles(Request $request)
    {
        $shop  = $request->query('shop', '');
        $after = $request->query('after');

        if (empty(trim($shop))) {
            return response()->json(['error' => 'Shop query parameter is required'], 400);
        }

        $credential = ShopifyCredential::findByShop(trim($shop));
        if (!$credential) {
            return response()->json(['error' => 'Shop not found'], 404);
        }

        try {
            $data = $this->shopifyService->getContentFiles(trim($shop), $credential->access_token, $after);
            return response()->json(['message' => 'Content files fetched', 'data' => $data]);
        } catch (\Exception $e) {
            Log::error('shopifyContentFiles error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch content files'], 500);
        }
    }

    /**
     * GET /api/reels-library/ig/{username}/reels
     * Fetch Instagram user reels via Puppeteer-equivalent (HTTP scraping).
     */
    public function instaUserData(Request $request, string $username)
    {
        try {
            // PHP equivalent: scrape Instagram public data via Guzzle
            $data = $this->shopifyService->fetchInstagramUserReels($username);
            return response()->json(['message' => 'Instagram data fetched', 'data' => $data]);
        } catch (\Exception $e) {
            Log::error('instaUserData error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch Instagram data'], 500);
        }
    }

    /**
     * GET /api/reels-library/byurl/ig/reels
     * Fetch Instagram reel data by URL.
     */
    public function instaUrlData(Request $request)
    {
        $url = $request->query('url', '');
        if (empty($url)) {
            return response()->json(['error' => 'URL is required'], 400);
        }
        try {
            $data = $this->shopifyService->fetchInstagramReelByUrl($url);
            return response()->json(['message' => 'Instagram reel data fetched', 'data' => $data]);
        } catch (\Exception $e) {
            Log::error('instaUrlData error: ' . $e->getMessage());
            return response()->json(['error' => 'Failed to fetch Instagram reel data'], 500);
        }
    }
}