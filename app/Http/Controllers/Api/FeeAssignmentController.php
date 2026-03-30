<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeeAssignment;
use App\Models\FeeItem;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeAssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'fee_item_id' => ['required', 'integer', 'exists:fee_items,id'],
        ]);

        $assignments = FeeAssignment::query()
            ->with('student:id,name,admission_number,class')
            ->where('fee_item_id', $request->integer('fee_item_id'))
            ->orderBy('scope')
            ->orderBy('class')
            ->get();

        return response()->json($assignments);
    }

    public function assignClass(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fee_item_id' => ['required', 'integer', 'exists:fee_items,id'],
            'classes' => ['required', 'array', 'min:1'],
            'classes.*' => ['string', 'max:100'],
            'amount_override' => ['nullable', 'numeric', 'min:0'],
        ]);

        $feeItem = FeeItem::findOrFail($validated['fee_item_id']);

        if ($feeItem->type === 'opening_balance') {
            return response()->json(['message' => 'Opening balance fees must be assigned to individual students only.'], 422);
        }

        $totalStudents = 0;

        foreach ($validated['classes'] as $class) {
            FeeAssignment::updateOrCreate(
                [
                    'fee_item_id' => $validated['fee_item_id'],
                    'scope' => 'class',
                    'class' => $class,
                ],
                [
                    'amount_override' => $validated['amount_override'] ?? null,
                    'student_id' => null,
                ]
            );

            $totalStudents += Student::query()->where('class', $class)->count();
        }

        return response()->json([
            'student_count' => $totalStudents,
            'class_count' => count($validated['classes']),
        ], 201);
    }

    public function assignStudents(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fee_item_id' => ['required', 'integer', 'exists:fee_items,id'],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer', 'exists:students,id'],
            'amount_override' => ['nullable', 'numeric', 'min:0'],
        ]);

        $feeItem = FeeItem::findOrFail($validated['fee_item_id']);

        if ($feeItem->type === 'opening_balance') {
            return response()->json(['message' => 'Use the opening balance endpoint to assign opening balances.'], 422);
        }

        $created = 0;
        $updated = 0;

        foreach ($validated['student_ids'] as $studentId) {
            $existing = FeeAssignment::query()
                ->where('fee_item_id', $validated['fee_item_id'])
                ->where('scope', 'individual')
                ->where('student_id', $studentId)
                ->first();

            if ($existing) {
                $existing->update(['amount_override' => $validated['amount_override'] ?? null]);
                $updated++;
            } else {
                FeeAssignment::create([
                    'fee_item_id' => $validated['fee_item_id'],
                    'scope' => 'individual',
                    'student_id' => $studentId,
                    'amount_override' => $validated['amount_override'] ?? null,
                    'class' => null,
                ]);
                $created++;
            }
        }

        return response()->json([
            'created' => $created,
            'updated' => $updated,
            'total' => $created + $updated,
        ], 201);
    }

    public function openingBalance(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'opening_balance_type' => ['sometimes', 'string', 'in:debit,credit'],
            'note' => ['nullable', 'string', 'max:500'],
            'as_of_date' => ['nullable', 'date'],
        ]);

        $openingBalanceItem = FeeItem::query()->where('type', 'opening_balance')->firstOrFail();

        $assignment = FeeAssignment::updateOrCreate(
            [
                'fee_item_id' => $openingBalanceItem->id,
                'scope' => 'individual',
                'student_id' => $validated['student_id'],
            ],
            [
                'amount_override' => $validated['amount'],
                'opening_balance_type' => $validated['opening_balance_type'] ?? 'debit',
                'note' => $validated['note'] ?? null,
                'as_of_date' => $validated['as_of_date'] ?? null,
                'class' => null,
            ]
        );

        return response()->json($assignment, 201);
    }

    public function destroy(string $id): JsonResponse
    {
        $assignment = FeeAssignment::findOrFail($id);
        $assignment->delete();

        return response()->json(['message' => 'Assignment removed.']);
    }
}
