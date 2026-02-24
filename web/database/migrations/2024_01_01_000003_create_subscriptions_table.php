<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->string('shop_name')->index();
            $table->string('name')->nullable();
            $table->decimal('price', 10, 2)->nullable();
            $table->integer('trial_days')->default(7);
            $table->integer('recurring_days')->default(30);
            $table->string('plan_type')->nullable();
            $table->string('charge_id')->nullable();
            $table->string('usage_charge_id')->nullable();
            $table->string('status')->nullable();
            $table->bigInteger('trial_end_date')->default(0);
            $table->bigInteger('subscription_end_date')->nullable();
            $table->integer('video_limit')->nullable();
            $table->integer('view_limit')->nullable();
            $table->boolean('analytics')->default(false);
            $table->decimal('additional_view_cost', 10, 2)->nullable();
            $table->decimal('additional_charges', 10, 2)->nullable();
            $table->text('text')->nullable();
            $table->bigInteger('plan_timestamps')->nullable();
            $table->decimal('total_investment', 12, 2)->default(0);
            $table->enum('interval', ['ANNUAL', 'EVERY_30_DAYS'])->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
    }
};