<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserInfo extends Model
{
    protected $table = 'user_infos';
    protected $fillable = ['first_name', 'last_name', 'email', 'store_url', 'phone_number', 'designation'];
}

class Customize extends Model
{
    protected $fillable = ['shop_name', 'settings'];
    protected $casts = ['settings' => 'array'];
}

class ButtonLink extends Model
{
    protected $fillable = ['shop_name', 'title', 'url', 'button_text', 'button_color', 'text_color'];
}

class Quiz extends Model
{
    protected $table = 'quizzes';
    protected $fillable = ['shop_name', 'title', 'questions'];
    protected $casts = ['questions' => 'array'];
}

class ProductStatus extends Model
{
    protected $fillable = ['shop_name', 'product_id', 'status'];
}

class Reminder extends Model
{
    protected $fillable = ['shop_name', 'email', 'plan_type', 'is_sent'];
    protected $casts = ['is_sent' => 'boolean'];
}

class ContactUs extends Model
{
    protected $table = 'contact_us';
    protected $fillable = ['shop_name', 'name', 'email', 'message'];
}

class Review extends Model
{
    protected $fillable = ['shop_name', 'rating', 'review_text', 'is_submitted'];
    protected $casts = ['is_submitted' => 'boolean'];
}

class MonthlyView extends Model
{
    protected $fillable = ['shop_name', 'month', 'view_count'];
}

class ViewsOverTime extends Model
{
    protected $fillable = ['shop_name', 'date', 'count', 'widget_type'];
    protected $casts = ['date' => 'date'];
}

class ProductPage extends Model
{
    protected $fillable = ['shop_name', 'product_ids', 'reel_ids', 'is_publish', 'widget_id', 'settings'];
    protected $casts = [
        'product_ids' => 'array',
        'reel_ids' => 'array',
        'settings' => 'array',
        'is_publish' => 'boolean',
    ];
}

class ProductPageStory extends Model
{
    protected $fillable = ['shop_name', 'product_ids', 'story_ids', 'is_publish', 'widget_id', 'settings'];
    protected $casts = [
        'product_ids' => 'array',
        'story_ids' => 'array',
        'settings' => 'array',
        'is_publish' => 'boolean',
    ];
}