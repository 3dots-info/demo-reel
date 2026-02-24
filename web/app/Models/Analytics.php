<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Analytics extends Model
{
    protected $fillable = [
        'shop', 'playlist_order', 'playlist_revenue', 'story_order', 'story_revenue',
        'product_page_reel_order', 'product_page_reel_revenue',
        'product_page_story_order', 'product_page_story_revenue',
        'reel_pop_order', 'reel_pop_revenue',
    ];

    protected $casts = [
        'playlist_revenue' => 'float',
        'story_revenue' => 'float',
        'product_page_reel_revenue' => 'float',
        'product_page_story_revenue' => 'float',
        'reel_pop_revenue' => 'float',
    ];

    public function dailyRevenues(): HasMany
    {
        return $this->hasMany(AnalyticsDailyRevenue::class);
    }

    public function dailyOrders(): HasMany
    {
        return $this->hasMany(AnalyticsDailyOrder::class);
    }
}

class AnalyticsDailyRevenue extends Model
{
    protected $table = 'analytics_daily_revenues';
    public $timestamps = false;
    protected $fillable = [
        'analytics_id', 'date', 'playlist_revenue', 'story_revenue',
        'product_page_reel_revenue', 'product_page_story_revenue',
        'reel_pop_revenue', 'product_revenues',
    ];
    protected $casts = [
        'date' => 'date',
        'product_revenues' => 'array',
    ];
}

class AnalyticsDailyOrder extends Model
{
    protected $table = 'analytics_daily_orders';
    public $timestamps = false;
    protected $fillable = ['analytics_id', 'date', 'count'];
    protected $casts = ['date' => 'date'];
}