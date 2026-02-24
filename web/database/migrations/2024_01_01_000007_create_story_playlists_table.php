<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('story_playlists', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('title');
            $table->json('display_on');
            $table->json('other_page')->nullable();
            $table->string('priority');
            $table->boolean('is_publish')->default(false);
            $table->json('stories')->nullable(); // array of mixed
            $table->string('story_widget_id')->nullable();
            $table->enum('display_device', ['Mobile', 'Desktop', 'Both'])->default('Both');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('story_playlists');
    }
};