<?php

use App\Models\FeeAssignment;
use App\Models\FeeItem;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const CATEGORY_MAP = [
        'School Fees' => 'Tuition',
        'Tuition' => 'Tuition',
        'Transport' => 'Transport',
        'Meals' => 'Meals',
        'Lunch' => 'Meals',
        'Uniform' => 'Uniform',
        'Trips & Events' => 'Trips & Events',
    ];

    public function up(): void
    {
        $structures = DB::table('fee_structures')->get();

        if ($structures->isEmpty()) {
            return;
        }

        $migratedFeeItems = 0;
        $migratedAssignments = 0;

        foreach ($structures as $structure) {
            $name = $structure->fee_type;
            $category = self::CATEGORY_MAP[$name] ?? 'Other';

            $feeItem = FeeItem::query()
                ->where('name', $name)
                ->where('term', $structure->term)
                ->where('year', $structure->year)
                ->first();

            if (! $feeItem) {
                $feeItem = FeeItem::create([
                    'name' => $name,
                    'default_amount' => (float) $structure->amount,
                    'category' => $category,
                    'type' => 'standard',
                    'term' => $structure->term,
                    'year' => (int) $structure->year,
                    'is_system' => false,
                ]);
                $migratedFeeItems++;
            }

            $exists = FeeAssignment::query()
                ->where('fee_item_id', $feeItem->id)
                ->where('scope', 'class')
                ->where('class', $structure->class)
                ->exists();

            if (! $exists) {
                FeeAssignment::create([
                    'fee_item_id' => $feeItem->id,
                    'scope' => 'class',
                    'class' => $structure->class,
                    'student_id' => null,
                    'amount_override' => null,
                    'note' => null,
                    'as_of_date' => null,
                ]);
                $migratedAssignments++;
            }
        }

        $structureCount = $structures->count();
        $assignmentCount = FeeAssignment::query()->where('scope', 'class')->count();

        if ($structureCount > 0 && $assignmentCount === 0) {
            throw new \RuntimeException("Migration check failed: fee_structures had {$structureCount} rows but no class fee_assignments were created.");
        }
    }

    public function down(): void
    {
        // Irreversible data migration — down is intentionally empty
    }
};
