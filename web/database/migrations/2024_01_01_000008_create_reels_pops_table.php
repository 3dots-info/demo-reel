<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('reels_pops', function (Blueprint $table) {
            $table->id();
            $table->string('shop')->index();
            $table->string('title');
            $table->json('display_on');
            $table->json('other_page')->nullable();
            $table->string('priority');
            $table->boolean('is_publish')->default(false);
            $table->json('selected_reels')->nullable();
            $table->string('pops_widget_id')->nullable();
            $table->json('product_page')->nullable(); // {playlist, selectProductId, selectCollectionId}
            $table->json('collection_page')->nullable(); // {collection, selectCollectionId}
            $table->enum('display_device', ['Mobile', 'Desktop', 'Both'])->default('Both');
            $table->boolean('is_full_video_visible')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reels_pops');
    }
};