<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('user_infos', function (Blueprint $table) {
            $table->id();
            $table->string('first_name');
            $table->string('last_name');
            $table->string('email')->unique()->index();
            $table->string('store_url');
            $table->string('phone_number')->unique();
            $table->string('designation');
            $table->timestamps();
        });

        Schema::create('customizes', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->json('settings')->nullable(); // flexible JSON for all customize settings
            $table->timestamps();
        });

        Schema::create('button_links', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('title')->nullable();
            $table->string('url')->nullable();
            $table->string('button_text')->nullable();
            $table->string('button_color')->nullable();
            $table->string('text_color')->nullable();
            $table->timestamps();
        });

        Schema::create('quizzes', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('title')->nullable();
            $table->json('questions')->nullable(); // array of {question, options, correctAnswer}
            $table->timestamps();
        });

        Schema::create('product_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('product_id')->nullable();
            $table->string('status')->nullable();
            $table->timestamps();
        });

        Schema::create('reminders', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('email')->nullable();
            $table->string('plan_type')->nullable();
            $table->boolean('is_sent')->default(false);
            $table->timestamps();
        });

        Schema::create('contact_us', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('name')->nullable();
            $table->string('email')->nullable();
            $table->text('message')->nullable();
            $table->timestamps();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->integer('rating')->nullable();
            $table->text('review_text')->nullable();
            $table->boolean('is_submitted')->default(false);
            $table->timestamps();
        });

        Schema::create('monthly_views', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('month'); // YYYY-MM
            $table->unsignedBigInteger('view_count')->default(0);
            $table->timestamps();
        });

        Schema::create('views_over_time', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->date('date')->index();
            $table->unsignedBigInteger('count')->default(0);
            $table->string('widget_type')->nullable(); // playlist, story, etc.
            $table->timestamps();
        });

        Schema::create('product_pages', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->json('product_ids')->nullable();
            $table->json('reel_ids')->nullable();
            $table->boolean('is_publish')->default(false);
            $table->string('widget_id')->nullable();
            $table->json('settings')->nullable();
            $table->timestamps();
        });

        Schema::create('product_page_stories', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->json('product_ids')->nullable();
            $table->json('story_ids')->nullable();
            $table->boolean('is_publish')->default(false);
            $table->string('widget_id')->nullable();
            $table->json('settings')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_page_stories');
        Schema::dropIfExists('product_pages');
        Schema::dropIfExists('views_over_time');
        Schema::dropIfExists('monthly_views');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('contact_us');
        Schema::dropIfExists('reminders');
        Schema::dropIfExists('product_statuses');
        Schema::dropIfExists('quizzes');
        Schema::dropIfExists('button_links');
        Schema::dropIfExists('customizes');
        Schema::dropIfExists('user_infos');
    }
};