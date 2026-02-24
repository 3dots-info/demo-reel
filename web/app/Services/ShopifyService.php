<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * ShopifyService
 * Handles all Shopify Admin API and GraphQL interactions.
 * Replaces: utils/Shopify.js, utils/ReelApiValidation.js (Shopify file parts),
 *           utils/PlaylistHelper.js (product fetching), utils/WebsiteHelper.js
 */
class ShopifyService
{
    private function apiUrl(string $shop, string $path): string
    {
        $version = env('SHOPIFY_API_VERSION', '2025-10');
        return "https://{$shop}/admin/api/{$version}/{$path}";
    }

    private function headers(string $token): array
    {
        return [
            'X-Shopify-Access-Token' => $token,
            'Content-Type'           => 'application/json',
        ];
    }

    /**
     * Upload a video file to Shopify Files (using staged uploads + GraphQL).
     * Returns ['id' => '...', 'url' => '...'] or null on failure.
     */
    public function uploadVideoFile(string $shop, string $token, string $localPath): ?array
    {
        try {
            // Step 1: Create staged upload target
            $mutation = <<<'GQL'
            mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
                stagedUploadsCreate(input: $input) {
                    stagedTargets { url parameters { name value } resourceUrl }
                    userErrors { field message }
                }
            }
            GQL;

            $fileSize = filesize($localPath);
            $mimeType = mime_content_type($localPath) ?: 'video/mp4';
            $fileName = basename($localPath);

            $response = Http::withHeaders(['X-Shopify-Access-Token' => $token])
                ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                    'query' => $mutation,
                    'variables' => [
                        'input' => [[
                            'filename'   => $fileName,
                            'mimeType'   => $mimeType,
                            'fileSize'   => (string)$fileSize,
                            'httpMethod' => 'POST',
                            'resource'   => 'FILE',
                        ]],
                    ],
                ])->json();

            $target = $response['data']['stagedUploadsCreate']['stagedTargets'][0] ?? null;
            if (!$target) return null;

            // Step 2: Upload file to staged URL
            $params = collect($target['parameters'])->pluck('value', 'name')->toArray();
            Http::attach($params + ['file' => fopen($localPath, 'r')])
                ->post($target['url']);

            // Step 3: Create Shopify File from resourceUrl
            $createMutation = <<<'GQL'
            mutation fileCreate($files: [FileCreateInput!]!) {
                fileCreate(files: $files) {
                    files { id ... on Video { originalSource { url } } }
                    userErrors { field message }
                }
            }
            GQL;

            $createResponse = Http::withHeaders(['X-Shopify-Access-Token' => $token])
                ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                    'query'     => $createMutation,
                    'variables' => ['files' => [['originalSource' => $target['resourceUrl'], 'contentType' => 'VIDEO']]],
                ])->json();

            $file = $createResponse['data']['fileCreate']['files'][0] ?? null;
            if (!$file) return null;

            return [
                'id'  => $file['id'],
                'url' => $file['originalSource']['url'] ?? $target['resourceUrl'],
            ];
        } catch (\Exception $e) {
            Log::error('uploadVideoFile error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Upload an image file to Shopify Files.
     */
    public function uploadImageFile(string $shop, string $token, string $localPath): ?array
    {
        try {
            $mutation = <<<'GQL'
            mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
                stagedUploadsCreate(input: $input) {
                    stagedTargets { url parameters { name value } resourceUrl }
                    userErrors { field message }
                }
            }
            GQL;

            $fileSize = filesize($localPath);
            $mimeType = mime_content_type($localPath) ?: 'image/jpeg';
            $fileName = basename($localPath);

            $response = Http::withHeaders(['X-Shopify-Access-Token' => $token])
                ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                    'query'     => $mutation,
                    'variables' => ['input' => [[
                        'filename'   => $fileName,
                        'mimeType'   => $mimeType,
                        'fileSize'   => (string)$fileSize,
                        'httpMethod' => 'POST',
                        'resource'   => 'FILE',
                    ]]],
                ])->json();

            $target = $response['data']['stagedUploadsCreate']['stagedTargets'][0] ?? null;
            if (!$target) return null;

            $params = collect($target['parameters'])->pluck('value', 'name')->toArray();
            Http::attach($params + ['file' => fopen($localPath, 'r')])->post($target['url']);

            $createMutation = <<<'GQL'
            mutation fileCreate($files: [FileCreateInput!]!) {
                fileCreate(files: $files) {
                    files { id ... on MediaImage { image { url } } }
                    userErrors { field message }
                }
            }
            GQL;

            $createResponse = Http::withHeaders(['X-Shopify-Access-Token' => $token])
                ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                    'query'     => $createMutation,
                    'variables' => ['files' => [['originalSource' => $target['resourceUrl'], 'contentType' => 'IMAGE']]],
                ])->json();

            $file = $createResponse['data']['fileCreate']['files'][0] ?? null;
            if (!$file) return null;

            return [
                'id'  => $file['id'],
                'url' => $file['image']['url'] ?? $target['resourceUrl'],
            ];
        } catch (\Exception $e) {
            Log::error('uploadImageFile error: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Delete a file from Shopify Files.
     */
    public function deleteFile(string $shop, string $token, string $fileId): bool
    {
        try {
            $mutation = <<<'GQL'
            mutation fileDelete($fileIds: [ID!]!) {
                fileDelete(fileIds: $fileIds) {
                    deletedFileIds
                    userErrors { field message }
                }
            }
            GQL;

            Http::withHeaders(['X-Shopify-Access-Token' => $token])
                ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                    'query'     => $mutation,
                    'variables' => ['fileIds' => [$fileId]],
                ]);

            return true;
        } catch (\Exception $e) {
            Log::error('deleteFile error: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Fetch video files from Shopify Files (for content-files endpoint).
     */
    public function getContentFiles(string $shop, string $token, ?string $afterCursor = null): array
    {
        $afterClause = $afterCursor ? ", after: \"{$afterCursor}\"" : '';
        $query = <<<GQL
        {
            files(first: 20, query: "media_type:VIDEO"{$afterClause}) {
                edges {
                    cursor
                    node {
                        id
                        ... on Video { originalSource { url } preview { image { url } } }
                    }
                }
                pageInfo { hasNextPage }
            }
        }
        GQL;

        $response = Http::withHeaders(['X-Shopify-Access-Token' => $token])
            ->post("https://{$shop}/admin/api/" . env('SHOPIFY_API_VERSION') . "/graphql.json", [
                'query' => $query,
            ])->json();

        return $response['data']['files'] ?? [];
    }

    /**
     * Get products by IDs from Shopify Admin API.
     */
    public function getProducts(string $shop, string $token, array $productIds): array
    {
        $idsParam = implode(',', $productIds);
        $response = Http::withHeaders($this->headers($token))
            ->get($this->apiUrl($shop, "products.json?ids={$idsParam}"))
            ->json();

        return $response['products'] ?? [];
    }

    /**
     * Get collections from Shopify Admin API.
     */
    public function getCollections(string $shop, string $token): array
    {
        $response = Http::withHeaders($this->headers($token))
            ->get($this->apiUrl($shop, 'custom_collections.json'))
            ->json();

        return $response['custom_collections'] ?? [];
    }

    /**
     * Fetch Instagram user reels (public API scraping via Guzzle).
     * Replaces puppeteer-based Instagram scraping from instaUserData.
     */
    public function fetchInstagramUserReels(string $username): array
    {
        try {
            $client   = new \GuzzleHttp\Client(['timeout' => 15]);
            $response = $client->get("https://www.instagram.com/{$username}/?__a=1&__d=dis", [
                'headers' => [
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept'     => 'application/json',
                ],
            ]);

            $data  = json_decode($response->getBody()->getContents(), true);
            $media = $data['graphql']['user']['edge_owner_to_timeline_media']['edges'] ?? [];

            return array_filter(array_map(function ($edge) {
                $node = $edge['node'];
                if ($node['__typename'] !== 'GraphVideo') return null;
                return [
                    'id'           => $node['id'],
                    'thumbnail'    => $node['thumbnail_src'],
                    'download_url' => $node['video_url'],
                    'caption'      => $node['edge_media_to_caption']['edges'][0]['node']['text'] ?? '',
                ];
            }, $media));
        } catch (\Exception $e) {
            Log::error('fetchInstagramUserReels error: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Fetch Instagram reel by URL.
     */
    public function fetchInstagramReelByUrl(string $url): array
    {
        try {
            $client   = new \GuzzleHttp\Client(['timeout' => 15]);
            $response = $client->get('https://www.instagram.com/api/graphql', [
                'query'   => ['variables' => json_encode(['shortcode' => $this->extractShortcode($url)]), 'doc_id' => '8845758582119845'],
                'headers' => ['User-Agent' => 'Mozilla/5.0'],
            ]);

            $data = json_decode($response->getBody()->getContents(), true);
            return $data['data'] ?? [];
        } catch (\Exception $e) {
            Log::error('fetchInstagramReelByUrl error: ' . $e->getMessage());
            return [];
        }
    }

    private function extractShortcode(string $url): string
    {
        preg_match('/(?:reel|p)\/([A-Za-z0-9_-]+)/', $url, $m);
        return $m[1] ?? '';
    }
}