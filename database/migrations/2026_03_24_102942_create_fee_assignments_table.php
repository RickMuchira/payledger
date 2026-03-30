<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fee_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fee_item_id')->constrained('fee_items')->cascadeOnDelete();
            $table->string('scope');
            $table->string('class')->nullable();
            $table->foreignId('student_id')->nullable()->constrained('students')->cascadeOnDelete();
            $table->decimal('amount_override', 10, 2)->nullable();
            $table->text('note')->nullable();
            $table->date('as_of_date')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fee_assignments');
    }
};
