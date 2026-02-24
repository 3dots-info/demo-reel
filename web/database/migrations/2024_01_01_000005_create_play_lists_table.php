<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('play_lists', function (Blueprint $table) {
            $table->id();
            $table->string('play_list_type')->nullable();
            $table->string('play_list_name')->nullable();
            $table->string('shop_name')->index();
            $table->json('video_details')->nullable(); // replaces [Mixed] array
            $table->json('display_on'); // replaces [String] required
            $table->json('other_page')->nullable(); // replaces [String]
            $table->string('playlist_widget_id')->nullable();
            $table->boolean('is_publish')->default(false);
            $table->string('priority');
            $table->string('layout')->nullable();
            $table->enum('display_device', ['Mobile', 'Desktop', 'Both'])->default('Both');
            $table->boolean('is_full_video_visible')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('play_lists');
    }
};