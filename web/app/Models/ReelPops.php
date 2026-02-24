<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReelPops extends Model
{
    protected $table = 'reels_pops';

    protected $fillable = [
        'shop', 'title', 'display_on', 'other_page', 'priority', 'is_publish',
        'selected_reels', 'pops_widget_id', 'product_page', 'collection_page',
        'display_device', 'is_full_video_visible',
    ];
    protected $casts = [
        'display_on' => 'array',
        'other_page' => 'array',
        'selected_reels' => 'array',
        'product_page' => 'array',
        'collection_page' => 'array',
        'is_publish' => 'boolean',
        'is_full_video_visible' => 'boolean',
    ];
}