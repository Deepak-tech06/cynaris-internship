<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number')->unique();
            $table->string('customer_name')->nullable();
            $table->enum('order_source', ['Walk-in', 'Phone', 'Online', 'Other']);
            $table->foreignId('kitchen_id')->constrained('kitchens')->restrictOnDelete();
            $table->string('table_number')->nullable();
            $table->string('delivery_details')->nullable();
            $table->text('special_instructions')->nullable();
            $table->decimal('total_amount', 10, 2);
            $table->enum('status', ['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'])->default('New');
            $table->string('payment_method')->nullable();
            $table->timestamps();

            $table->index(['kitchen_id', 'status']);
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
