<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeeAssignment;
use App\Models\FeeItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeeItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = FeeItem::query()
            ->where('type', '!=', 'opening_balance')
            ->withCount('assignments as assignment_count');

        if ($request->filled('category')) {
            $query->where('category', $request->string('category'));
        }

        if ($request->filled('type')) {
            $query->where('type', $request->string('type'));
        }

        $items = $query->orderBy('category')->orderBy('name')->get();

        $items->each(function (FeeItem $item) {
            $classAssignments = FeeAssignment::query()
                ->where('fee_item_id', $item->id)
                ->where('scope', 'class')
                ->distinct()
                ->pluck('class')
                ->filter()
                ->values();

            $individualCount = FeeAssignment::query()
                ->where('fee_item_id', $item->id)
                ->where('scope', 'individual')
                ->count();

            $item->assigned_classes = $classAssignments;
            $item->individual_count = $individualCount;
        });

        return response()->json($items);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'default_amount' => ['required', 'numeric', 'min:0'],
            'category' => ['required', 'string', 'in:Tuition,Transport,Meals,Uniform,Trips & Events,Other'],
            'type' => ['required', 'string', 'in:standard,adhoc'],
            'term' => ['nullable', 'string', 'in:Term 1,Term 2,Term 3'],
            'year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
        ]);

        $validated['year'] = $validated['year'] ?? (int) date('Y');
        $validated['is_system'] = false;

        if ($validated['type'] === 'adhoc') {
            $validated['term'] = null;
        }

        $item = FeeItem::create($validated);

        return response()->json($item, 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $item = FeeItem::findOrFail($id);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:200'],
            'default_amount' => ['sometimes', 'numeric', 'min:0'],
            'category' => ['sometimes', 'string', 'in:Tuition,Transport,Meals,Uniform,Trips & Events,Other'],
            'type' => ['sometimes', 'string', 'in:standard,adhoc'],
            'term' => ['nullable', 'string', 'in:Term 1,Term 2,Term 3'],
            'year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
        ]);

        if ($item->is_system) {
            unset($validated['name'], $validated['type'], $validated['category']);
        }

        if (isset($validated['type']) && $validated['type'] === 'adhoc') {
            $validated['term'] = null;
        }

        $item->update($validated);

        return response()->json($item);
    }

    public function destroy(string $id): JsonResponse
    {
        $item = FeeItem::findOrFail($id);

        if ($item->is_system) {
            return response()->json(['message' => 'System fee items cannot be deleted.'], 422);
        }

        $item->delete();

        return response()->json(['message' => 'Fee item deleted.']);
    }
}
