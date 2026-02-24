<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * VerifyShopifyWebhook
 * HMAC-SHA256 signature verification for Shopify webhooks.
 * Replaces: server/src/middlewares/verifyWebhook.middleware.js
 */
class VerifyShopifyWebhook
{
    public function handle(Request $request, Closure $next)
    {
        $hmacHeader = $request->header('X-Shopify-Hmac-Sha256', '');
        $secret = env('SHOPIFY_API_SECRET', '');
        $body = $request->getContent();

        if (empty($hmacHeader) || empty($secret)) {
            return response()->json(['error' => 'Unauthorized webhook'], 401);
        }

        // Generate HMAC-SHA256 digest in Base64
        $generatedHmac = base64_encode(hash_hmac('sha256', $body, $secret, true));

        // Constant-time comparison to prevent timing attacks
        if (!hash_equals(trim($generatedHmac), trim($hmacHeader))) {
            Log::warning('Webhook HMAC mismatch', [
                'shop' => $request->header('X-Shopify-Shop-Domain'),
                'generated' => $generatedHmac,
                'received' => $hmacHeader,
            ]);
            return response()->json(['error' => 'Unauthorized webhook'], 401);
        }

        return $next($request);
    }
}