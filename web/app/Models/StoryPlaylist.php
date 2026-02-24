<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoryPlaylist extends Model
{
    protected $fillable = [
        'shop_name', 'title', 'display_on', 'other_page', 'priority',
        'is_publish', 'stories', 'story_widget_id', 'display_device',
    ];
    protected $casts = [
        'display_on' => 'array',
        'other_page' => 'array',
        'stories' => 'array',
        'is_publish' => 'boolean',
    ];
}