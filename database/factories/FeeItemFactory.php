<?php

namespace Database\Factories;

use App\Models\FeeItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FeeItem>
 */
class FeeItemFactory extends Factory
{
    public function definition(): array
    {
        $type = fake()->randomElement(['standard', 'adhoc']);

        return [
            'name' => fake()->words(2, true),
            'default_amount' => fake()->randomFloat(2, 500, 20000),
            'category' => fake()->randomElement(['Tuition', 'Transport', 'Meals', 'Uniform', 'Trips & Events', 'Other']),
            'type' => $type,
            'term' => $type === 'standard' ? fake()->randomElement(['Term 1', 'Term 2', 'Term 3']) : null,
            'year' => (int) date('Y'),
            'is_system' => false,
        ];
    }
}
