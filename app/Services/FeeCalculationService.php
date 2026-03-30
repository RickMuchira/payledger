<?php

namespace App\Services;

use App\Models\FeeAssignment;
use App\Models\FeeDiscount;
use App\Models\FeeItem;
use App\Models\Student;
use Illuminate\Support\Collection;

class FeeCalculationService
{
    /**
     * Resolve the full fee list for a student with discounts applied.
     *
     * Returns a collection of rows. Each row includes:
     *  - name, category, expected_amount (net after discount), original_amount,
     *    paid_so_far, balance, source, is_override, note, as_of_date, assignment_id,
     *    fee_item_id, opening_balance_type,
     *    discount_type, discount_value, discount_reason, discounted_amount
     *
     * @param  Collection<int, \App\Models\FeePayment>  $payments
     * @return Collection<int, array<string, mixed>>
     */
    public function resolveStudentFees(Student $student, Collection $payments): Collection
    {
        $fees = collect();

        // ── Regular fee assignments (class + individual, individual wins) ──────
        $classAssignments = FeeAssignment::query()
            ->with('feeItem')
            ->where('scope', 'class')
            ->where('class', $student->class)
            ->whereHas('feeItem', fn ($q) => $q->where('type', '!=', 'opening_balance'))
            ->get();

        $individualAssignments = FeeAssignment::query()
            ->with('feeItem')
            ->where('scope', 'individual')
            ->where('student_id', $student->id)
            ->whereHas('feeItem', fn ($q) => $q->where('type', '!=', 'opening_balance'))
            ->get();

        /** @var array<int, FeeAssignment> $assignmentMap keyed by fee_item_id */
        $assignmentMap = [];

        foreach ($classAssignments as $ca) {
            $assignmentMap[$ca->fee_item_id] = $ca;
        }

        foreach ($individualAssignments as $ia) {
            $assignmentMap[$ia->fee_item_id] = $ia;
        }

        // Load discounts for this student in one query
        $discounts = FeeDiscount::query()
            ->where('student_id', $student->id)
            ->get()
            ->keyBy('fee_item_id');

        foreach ($assignmentMap as $assignment) {
            $feeItem = $assignment->feeItem;

            if (! $feeItem) {
                continue;
            }

            $originalAmount = (float) ($assignment->amount_override ?? $feeItem->default_amount);
            $paid = (float) $payments->where('fee_type', $feeItem->name)->sum('amount');

            // Apply discount
            $discount = $discounts->get($feeItem->id);
            $discountedAmount = $originalAmount;
            $discountType = null;
            $discountValue = null;
            $discountReason = null;

            if ($discount) {
                $discountType = $discount->discount_type;
                $discountValue = (float) $discount->value;
                $discountReason = $discount->reason;

                if ($discountType === 'fixed') {
                    $discountedAmount = max(0, $originalAmount - $discountValue);
                } elseif ($discountType === 'percentage') {
                    $discountedAmount = max(0, $originalAmount * (1 - $discountValue / 100));
                }
            }

            if ($assignment->scope === 'class') {
                $source = 'class_assignment';
            } elseif ($assignment->amount_override !== null) {
                $source = 'override';
            } else {
                $source = 'individual';
            }

            $fees->push([
                'fee_item_id' => $feeItem->id,
                'name' => $feeItem->name,
                'category' => $feeItem->category,
                'original_amount' => $originalAmount,
                'expected_amount' => $discountedAmount,
                'paid_so_far' => $paid,
                'balance' => $discountedAmount - $paid,
                'source' => $source,
                'is_override' => $assignment->amount_override !== null,
                'note' => $assignment->note,
                'as_of_date' => $assignment->as_of_date instanceof \Illuminate\Support\Carbon
                    ? $assignment->as_of_date->format('Y-m-d')
                    : $assignment->as_of_date,
                'assignment_id' => $assignment->id,
                'opening_balance_type' => null,
                'discount_type' => $discountType,
                'discount_value' => $discountValue,
                'discount_reason' => $discountReason,
                'discounted_amount' => $discount ? $originalAmount - $discountedAmount : null,
            ]);
        }

        // ── Opening balance assignment ──────────────────────────────────────────
        $obAssignment = FeeAssignment::query()
            ->with('feeItem')
            ->where('scope', 'individual')
            ->where('student_id', $student->id)
            ->whereHas('feeItem', fn ($q) => $q->where('type', 'opening_balance'))
            ->first();

        if ($obAssignment && $obAssignment->feeItem) {
            $obType = $obAssignment->opening_balance_type ?? 'debit';
            $obAmount = (float) ($obAssignment->amount_override ?? 0);
            $paid = (float) $payments->where('fee_type', $obAssignment->feeItem->name)->sum('amount');

            $fees->push([
                'fee_item_id' => $obAssignment->feeItem->id,
                'name' => $obAssignment->feeItem->name,
                'category' => 'Opening Balance',
                'original_amount' => $obAmount,
                'expected_amount' => $obAmount,
                'paid_so_far' => $paid,
                'balance' => $obAmount - $paid,
                'source' => 'opening_balance',
                'is_override' => true,
                'note' => $obAssignment->note,
                'as_of_date' => $obAssignment->as_of_date instanceof \Illuminate\Support\Carbon
                    ? $obAssignment->as_of_date->format('Y-m-d')
                    : $obAssignment->as_of_date,
                'assignment_id' => $obAssignment->id,
                'opening_balance_type' => $obType,
                'discount_type' => null,
                'discount_value' => null,
                'discount_reason' => null,
                'discounted_amount' => null,
            ]);
        }

        return $fees;
    }

    /**
     * Compute the total expected amount for a student using the canonical formula:
     *
     *   Expected = resolved fee amounts (after discounts)
     *              + debit opening balance
     *              - credit opening balance
     */
    public function calculateExpectedTotal(Collection $resolvedFees): float
    {
        $total = 0.0;

        foreach ($resolvedFees as $row) {
            if ($row['source'] === 'opening_balance') {
                if (($row['opening_balance_type'] ?? 'debit') === 'credit') {
                    $total -= (float) $row['expected_amount'];
                } else {
                    $total += (float) $row['expected_amount'];
                }
            } else {
                $total += (float) $row['expected_amount'];
            }
        }

        return $total;
    }

    /**
     * Lightweight expected total for a student — used in list/summary views.
     * Avoids loading all payment data; just needs the resolved fee list.
     *
     * @param  Collection<int, \App\Models\FeePayment>  $payments
     */
    public function calculateStudentBalance(Student $student, Collection $payments): array
    {
        $resolvedFees = $this->resolveStudentFees($student, $payments);
        $expectedTotal = $this->calculateExpectedTotal($resolvedFees);
        $totalPaid = (float) $payments->sum('amount');

        return [
            'expected_total' => $expectedTotal,
            'total_paid' => $totalPaid,
            'balance' => $expectedTotal - $totalPaid,
        ];
    }
}
