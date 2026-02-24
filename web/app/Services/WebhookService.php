<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * WebhookService
 * Registers Shopify webhooks on OAuth callback.
 * Thin wrapper used by AuthController.
 */
class WebhookService
{
    public function registerWebhooks(string $shop, string $accessToken): bool
    {
        try {
            $appUrl = env('SHOPIFY_APP_URL');
            $version = env('SHOPIFY_API_VERSION', '2025-10');
            $headers = ['X-Shopify-Access-Token' => $accessToken, 'Content-Type' => 'application/json'];

            $webhooks = [
                ['address' => "{$appUrl}/api/webhooks/app_uninstalled", 'topic' => 'app/uninstalled'],
                ['address' => "{$appUrl}/api/webhooks/order-created", 'topic' => 'orders/create'],
                ['address' => "{$appUrl}/api/webhooks/customers/data_request", 'topic' => 'customers/data_request'],
                ['address' => "{$appUrl}/api/webhooks/customers/redact", 'topic' => 'customers/redact'],
                ['address' => "{$appUrl}/api/webhooks/shop/redact", 'topic' => 'shop/redact'],
            ];

            foreach ($webhooks as $wh) {
                Http::withHeaders($headers)
                    ->post(
                    "https://{$shop}/admin/api/{$version}/webhooks.json",
                ['webhook' => array_merge($wh, ['format' => 'json'])]
                );
            }

            return true;
        }
        catch (\Exception $e) {
            Log::error('registerWebhooks error: ' . $e->getMessage());
            return false;
        }
    }
}