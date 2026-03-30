<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeeDiscount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeDiscountController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'fee_item_id' => ['required', 'integer', 'exists:fee_items,id'],
            'discount_type' => ['required', 'string', 'in:fixed,percentage'],
            'value' => ['required', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validated['discount_type'] === 'percentage' && $validated['value'] > 100) {
            return response()->json(['message' => 'Percentage discount cannot exceed 100%.'], 422);
        }

        $discount = FeeDiscount::updateOrCreate(
            [
                'student_id' => $validated['student_id'],
                'fee_item_id' => $validated['fee_item_id'],
            ],
            [
                'discount_type' => $validated['discount_type'],
                'value' => $validated['value'],
                'reason' => $validated['reason'] ?? null,
            ]
        );

        return response()->json($discount, 201);
    }

    public function destroy(string $id): JsonResponse
    {
        $discount = FeeDiscount::findOrFail($id);
        $discount->delete();

        return response()->json(['message' => 'Discount removed.']);
    }
}
