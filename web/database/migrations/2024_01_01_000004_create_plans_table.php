<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->nullable();
            $table->string('name')->nullable();
            $table->decimal('price', 10, 2)->nullable();
            $table->decimal('annual_price', 10, 2)->nullable();
            $table->integer('trial_days')->default(7);
            $table->integer('recurring_days')->default(30);
            $table->string('plan_type')->nullable();
            $table->string('status')->nullable();
            $table->integer('video_limit')->nullable();
            $table->integer('view_limit')->nullable();
            $table->boolean('analytics')->default(false);
            $table->decimal('additional_view_cost', 10, 2)->nullable();
            $table->json('text')->nullable(); // replaces [String] array
            $table->integer('level')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};