<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Subscription extends Model
{
    protected $fillable = [
        'shop_name', 'name', 'price', 'trial_days', 'recurring_days',
        'plan_type', 'charge_id', 'usage_charge_id', 'status',
        'trial_end_date', 'subscription_end_date', 'video_limit',
        'view_limit', 'analytics', 'additional_view_cost', 'additional_charges',
        'text', 'plan_timestamps', 'total_investment', 'interval',
    ];

    protected $casts = [
        'analytics' => 'boolean',
        'price' => 'float',
        'additional_view_cost' => 'float',
        'additional_charges' => 'float',
        'total_investment' => 'float',
    ];

    public static function findByShop(string $shop): ?self
    {
        return static::where('shop_name', trim($shop))->first();
    }
}