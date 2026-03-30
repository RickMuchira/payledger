<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('fee_structures');
    }

    public function down(): void
    {
        Schema::create('fee_structures', function (Blueprint $table) {
            $table->id();
            $table->string('class');
            $table->string('fee_type');
            $table->decimal('amount', 10, 2);
            $table->string('term');
            $table->unsignedSmallInteger('year');
            $table->timestamps();
        });
    }
};
