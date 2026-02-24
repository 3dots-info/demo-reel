<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlayList extends Model
{
    protected $table = 'play_lists';

    protected $fillable = [
        'play_list_type', 'play_list_name', 'shop_name', 'video_details',
        'display_on', 'other_page', 'playlist_widget_id', 'is_publish',
        'priority', 'layout', 'display_device', 'is_full_video_visible',
    ];

    protected $casts = [
        'video_details' => 'array',
        'display_on' => 'array',
        'other_page' => 'array',
        'is_publish' => 'boolean',
        'is_full_video_visible' => 'boolean',
    ];
}