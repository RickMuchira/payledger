<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fee_discounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('fee_item_id')->constrained('fee_items')->cascadeOnDelete();
            $table->string('discount_type');
            $table->decimal('value', 10, 2);
            $table->string('reason')->nullable();
            $table->timestamps();

            $table->unique(['student_id', 'fee_item_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fee_discounts');
    }
};
