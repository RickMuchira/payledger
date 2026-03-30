<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classes', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('display_name');
            $table->timestamps();
        });

        // Seed from existing students.class values
        $distinctClasses = DB::table('students')
            ->distinct()
            ->orderBy('class')
            ->pluck('class');

        foreach ($distinctClasses as $className) {
            DB::table('classes')->insertOrIgnore([
                'name' => $className,
                'display_name' => $className,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('classes');
    }
};
