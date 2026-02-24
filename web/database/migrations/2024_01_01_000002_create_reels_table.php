<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Main reels table
        Schema::create('reels', function (Blueprint $table) {
            $table->id();
            $table->string('reel_title')->nullable();
            $table->string('import_from');
            $table->string('reel_status')->default('Active');
            $table->string('reel_link')->nullable();
            $table->string('reel_upload_link')->nullable();
            $table->string('shop_name')->index();
            $table->string('shopify_file_id')->nullable();
            $table->string('thumbnail_url')->nullable();
            $table->string('thumbnail_file_id')->nullable();
            $table->string('trimmed_video_upload_link')->nullable();
            $table->string('trimmed_video_shopify_file_id')->nullable();
            $table->unsignedBigInteger('trial_views')->default(0);
            $table->unsignedBigInteger('billing_views')->default(0);
            $table->unsignedBigInteger('playlist_view')->default(0);
            $table->unsignedBigInteger('story_view')->default(0);
            $table->unsignedBigInteger('product_page_view')->default(0);
            $table->unsignedBigInteger('product_page_story_view')->default(0);
            $table->unsignedBigInteger('reel_pop_view')->default(0);
            $table->unsignedBigInteger('playlist_add_to_cart')->default(0);
            $table->unsignedBigInteger('story_add_to_cart')->default(0);
            $table->unsignedBigInteger('product_page_reel_add_to_cart')->default(0);
            $table->unsignedBigInteger('product_page_story_add_to_cart')->default(0);
            $table->unsignedBigInteger('reel_pop_add_to_cart')->default(0);
            $table->unsignedBigInteger('playlist_impressions')->default(0);
            $table->unsignedBigInteger('story_impressions')->default(0);
            $table->unsignedBigInteger('product_page_reel_impressions')->default(0);
            $table->unsignedBigInteger('product_page_story_impressions')->default(0);
            $table->unsignedBigInteger('reel_pop_impressions')->default(0);
            $table->decimal('total_revenue', 12, 2)->default(0);
            $table->integer('start_time')->default(0);
            $table->integer('end_time')->default(0);
            $table->json('product_ids')->nullable(); // replaces [Number] array
            $table->unsignedBigInteger('button_link_id')->nullable();
            $table->unsignedBigInteger('quiz_id')->nullable();
            $table->string('interaction')->default('noAction');
            $table->string('full_video_poster_url')->nullable();
            $table->string('full_video_poster_file_id')->nullable();
            $table->string('trim_video_poster_url')->nullable();
            $table->string('trim_video_poster_file_id')->nullable();
            $table->string('creator_status')->default('false');
            $table->string('creator_name')->nullable();
            $table->string('creator_profile_link')->nullable();
            $table->string('creator_thumbnail_url')->nullable();
            $table->string('creator_thumbnail_file_id')->nullable();
            $table->timestamps();
        });

        // Daily views (replaces embedded dailyViews[])
        Schema::create('reel_daily_views', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('reel_id')->index();
            $table->date('date')->index();
            $table->unsignedBigInteger('count')->default(0);
            $table->foreign('reel_id')->references('id')->on('reels')->onDelete('cascade');
        });

        // Daily impressions (replaces embedded dailyImpressions[])
        Schema::create('reel_daily_impressions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('reel_id')->index();
            $table->date('date')->index();
            $table->unsignedBigInteger('count')->default(0);
            $table->foreign('reel_id')->references('id')->on('reels')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reel_daily_impressions');
        Schema::dropIfExists('reel_daily_views');
        Schema::dropIfExists('reels');
    }
};