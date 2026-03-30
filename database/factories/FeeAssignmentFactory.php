<?php

namespace Database\Factories;

use App\Models\FeeAssignment;
use App\Models\FeeItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FeeAssignment>
 */
class FeeAssignmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'fee_item_id' => FeeItem::factory(),
            'scope' => 'class',
            'class' => null,
            'student_id' => null,
            'amount_override' => null,
            'note' => null,
            'as_of_date' => null,
        ];
    }
}
