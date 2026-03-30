<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClassController extends Controller
{
    public function index(): JsonResponse
    {
        $classes = SchoolClass::query()
            ->orderBy('display_name')
            ->get(['id', 'name', 'display_name'])
            ->map(function (SchoolClass $cls) {
                $cls->student_count = Student::query()->where('class', $cls->name)->count();

                return $cls;
            });

        return response()->json($classes);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $class = SchoolClass::findOrFail($id);

        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:150'],
        ]);

        $class->update(['display_name' => $validated['display_name']]);
        $class->student_count = Student::query()->where('class', $class->name)->count();

        return response()->json($class);
    }
}
