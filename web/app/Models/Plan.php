<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Plan extends Model
{
    protected $fillable = [
        'shop_name', 'name', 'price', 'annual_price', 'trial_days', 'recurring_days',
        'plan_type', 'status', 'video_limit', 'view_limit',
        'analytics', 'additional_view_cost', 'text', 'level',
    ];

    protected $casts = [
        'analytics' => 'boolean',
        'price' => 'float',
        'annual_price' => 'float',
        'text' => 'array',
    ];
}