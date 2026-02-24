<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Main analytics table (totals per shop)
        Schema::create('analytics', function (Blueprint $table) {
            $table->id();
            $table->string('shop')->index();
            $table->unsignedBigInteger('playlist_order')->default(0);
            $table->decimal('playlist_revenue', 12, 2)->default(0);
            $table->unsignedBigInteger('story_order')->default(0);
            $table->decimal('story_revenue', 12, 2)->default(0);
            $table->unsignedBigInteger('product_page_reel_order')->default(0);
            $table->decimal('product_page_reel_revenue', 12, 2)->default(0);
            $table->unsignedBigInteger('product_page_story_order')->default(0);
            $table->decimal('product_page_story_revenue', 12, 2)->default(0);
            $table->unsignedBigInteger('reel_pop_order')->default(0);
            $table->decimal('reel_pop_revenue', 12, 2)->default(0);
            $table->timestamps();
        });

        // Daily revenue (replaces embedded dailyRevenue[])
        Schema::create('analytics_daily_revenues', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('analytics_id')->index();
            $table->date('date')->index();
            $table->decimal('playlist_revenue', 12, 2)->default(0);
            $table->decimal('story_revenue', 12, 2)->default(0);
            $table->decimal('product_page_reel_revenue', 12, 2)->default(0);
            $table->decimal('product_page_story_revenue', 12, 2)->default(0);
            $table->decimal('reel_pop_revenue', 12, 2)->default(0);
            $table->json('product_revenues')->nullable(); // [{productId, revenue, addToCartCount}]
            $table->foreign('analytics_id')->references('id')->on('analytics')->onDelete('cascade');
        });

        // Daily orders (replaces embedded dailyOrders[])
        Schema::create('analytics_daily_orders', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('analytics_id')->index();
            $table->date('date')->index();
            $table->unsignedBigInteger('count')->default(0);
            $table->foreign('analytics_id')->references('id')->on('analytics')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analytics_daily_orders');
        Schema::dropIfExists('analytics_daily_revenues');
        Schema::dropIfExists('analytics');
    }
};