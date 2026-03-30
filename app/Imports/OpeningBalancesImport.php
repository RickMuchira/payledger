<?php

namespace App\Imports;

use App\Models\FeeAssignment;
use App\Models\FeeItem;
use App\Models\Student;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class OpeningBalancesImport implements ToCollection, WithHeadingRow
{
    public int $matched = 0;

    public int $updated = 0;

    public int $skipped = 0;

    /** @var array<int, string> */
    public array $skippedList = [];

    public function collection(Collection $rows): void
    {
        $openingBalanceItem = FeeItem::query()->where('type', 'opening_balance')->first();

        if (! $openingBalanceItem) {
            return;
        }

        foreach ($rows as $row) {
            $admissionNumber = trim((string) ($row['admission_number'] ?? ''));
            $amount = (float) ($row['amount_kes'] ?? $row['opening_balance_kes'] ?? $row['opening_balance'] ?? 0);
            $note = trim((string) ($row['note'] ?? ''));
            $typeRaw = strtolower(trim((string) ($row['type'] ?? 'debit')));
            $obType = in_array($typeRaw, ['credit', 'debit'], true) ? $typeRaw : 'debit';

            if (empty($admissionNumber)) {
                continue;
            }

            $student = Student::query()->where('admission_number', $admissionNumber)->first();

            if (! $student) {
                $this->skipped++;
                $this->skippedList[] = $admissionNumber;

                continue;
            }

            $existing = FeeAssignment::query()
                ->where('fee_item_id', $openingBalanceItem->id)
                ->where('scope', 'individual')
                ->where('student_id', $student->id)
                ->first();

            if ($existing) {
                $existing->update([
                    'amount_override' => $amount,
                    'opening_balance_type' => $obType,
                    'note' => $note ?: null,
                ]);
                $this->updated++;
            } else {
                FeeAssignment::create([
                    'fee_item_id' => $openingBalanceItem->id,
                    'scope' => 'individual',
                    'student_id' => $student->id,
                    'amount_override' => $amount,
                    'opening_balance_type' => $obType,
                    'note' => $note ?: null,
                    'class' => null,
                ]);
                $this->matched++;
            }
        }
    }
}
