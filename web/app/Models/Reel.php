<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Reel extends Model
{
    protected $fillable = [
        'reel_title', 'import_from', 'reel_status', 'reel_link', 'reel_upload_link',
        'shop_name', 'shopify_file_id', 'thumbnail_url', 'thumbnail_file_id',
        'trimmed_video_upload_link', 'trimmed_video_shopify_file_id',
        'trial_views', 'billing_views', 'playlist_view', 'story_view',
        'product_page_view', 'product_page_story_view', 'reel_pop_view',
        'playlist_add_to_cart', 'story_add_to_cart', 'product_page_reel_add_to_cart',
        'product_page_story_add_to_cart', 'reel_pop_add_to_cart',
        'playlist_impressions', 'story_impressions', 'product_page_reel_impressions',
        'product_page_story_impressions', 'reel_pop_impressions',
        'total_revenue', 'start_time', 'end_time', 'product_ids',
        'button_link_id', 'quiz_id', 'interaction',
        'full_video_poster_url', 'full_video_poster_file_id',
        'trim_video_poster_url', 'trim_video_poster_file_id',
        'creator_status', 'creator_name', 'creator_profile_link',
        'creator_thumbnail_url', 'creator_thumbnail_file_id',
    ];

    protected $casts = [
        'product_ids' => 'array',
        'trial_views' => 'integer',
        'billing_views' => 'integer',
        'total_revenue' => 'float',
        'start_time' => 'integer',
        'end_time' => 'integer',
    ];

    public function dailyViews(): HasMany
    {
        return $this->hasMany(ReelDailyView::class);
    }

    public function dailyImpressions(): HasMany
    {
        return $this->hasMany(ReelDailyImpression::class);
    }

    public function buttonLink()
    {
        return $this->belongsTo(ButtonLink::class , 'button_link_id');
    }

    public function quiz()
    {
        return $this->belongsTo(Quiz::class , 'quiz_id');
    }
}

class ReelDailyView extends Model
{
    public $timestamps = false;
    protected $fillable = ['reel_id', 'date', 'count'];
    protected $casts = ['date' => 'date'];
}

class ReelDailyImpression extends Model
{
    public $timestamps = false;
    protected $fillable = ['reel_id', 'date', 'count'];
    protected $casts = ['date' => 'date'];
}