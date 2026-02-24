<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ShopifyCredential extends Model
{
    protected $table = 'shopify_credentials';

    protected $fillable = [
        'shop',
        'access_token',
        'currency_code',
        'email',
        'phone',
    ];

    protected $hidden = ['access_token'];

    /**
     * Find credential by shop domain.
     */
    public static function findByShop(string $shop): ?self
    {
        return static::where('shop', trim($shop))->first();
    }
}