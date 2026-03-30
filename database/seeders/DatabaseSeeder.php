<?php

namespace Database\Seeders;

use App\Models\FeeItem;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        FeeItem::firstOrCreate(
            ['type' => 'opening_balance'],
            [
                'name' => 'Opening Balance',
                'category' => 'Opening Balance',
                'type' => 'opening_balance',
                'default_amount' => 0,
                'is_system' => true,
                'term' => null,
                'year' => (int) date('Y'),
            ]
        );
    }
}
