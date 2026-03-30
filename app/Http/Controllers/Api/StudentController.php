<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Imports\OpeningBalancesImport;
use App\Imports\StudentsImport;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Services\FeeCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class StudentController extends Controller
{
    public function __construct(private readonly FeeCalculationService $calculator) {}

    public function index(Request $request): JsonResponse
    {
        $query = Student::query()
            ->withSum('payments as total_paid', 'amount')
            ->withCount('payments as payment_count');

        if ($request->filled('search')) {
            $search = $request->string('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('admission_number', 'like', "%{$search}%")
                    ->orWhere('class', 'like', "%{$search}%");
            });
        }

        if ($request->filled('class')) {
            $query->where('class', $request->string('class'));
        }

        $students = $query->orderBy('class')->orderBy('name')->get();

        // Build class display name map
        $classDisplayMap = SchoolClass::query()->pluck('display_name', 'name');

        $students->each(function (Student $student) use ($classDisplayMap) {
            $payments = $student->payments()->get();
            $calc = $this->calculator->calculateStudentBalance($student, $payments);

            $student->total_paid = $calc['total_paid'];
            $student->expected_total = $calc['expected_total'];
            $student->balance = $calc['balance'];
            $student->payment_count = (int) ($student->payment_count ?? 0);
            $student->display_class = $classDisplayMap->get($student->class, $student->class);
        });

        return response()->json($students);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'class' => ['required', 'string', 'max:100'],
        ]);

        $student = Student::create($validated);
        $student->refresh();

        // Ensure the class exists in the classes table
        SchoolClass::firstOrCreate(
            ['name' => $validated['class']],
            ['display_name' => $validated['class']]
        );

        return response()->json($student, 201);
    }

    public function show(string $id): JsonResponse
    {
        $student = Student::findOrFail($id);

        $allStudents = Student::query()->orderBy('class')->orderBy('name')->pluck('id')->toArray();
        $currentIndex = array_search($student->id, $allStudents);

        $student->prev_student_id = $currentIndex > 0 ? $allStudents[$currentIndex - 1] : null;
        $student->next_student_id = $currentIndex < count($allStudents) - 1 ? $allStudents[$currentIndex + 1] : null;

        $payments = $student->payments()->orderByDesc('date_paid')->orderByDesc('created_at')->get();

        $resolvedFees = $this->calculator->resolveStudentFees($student, $payments);
        $expectedTotal = $this->calculator->calculateExpectedTotal($resolvedFees);
        $totalPaid = (float) $payments->sum('amount');

        // Resolve display_name for student's class
        $classRecord = SchoolClass::query()->where('name', $student->class)->first();
        $student->display_class = $classRecord?->display_name ?? $student->class;

        return response()->json([
            'student' => $student,
            'fees' => $resolvedFees->values(),
            'total_paid' => $totalPaid,
            'expected_total' => $expectedTotal,
            'balance' => $expectedTotal - $totalPaid,
            'prev_student_id' => $student->prev_student_id,
            'next_student_id' => $student->next_student_id,
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $student = Student::findOrFail($id);
        $student->delete();

        return response()->json(['message' => 'Student deleted.']);
    }

    public function import(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $import = new StudentsImport;
        Excel::import($import, $request->file('file'));

        return response()->json([
            'imported' => $import->importedCount,
            'skipped' => $import->skippedCount,
            'students' => $import->importedStudents,
        ]);
    }

    public function importOpeningBalances(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv'],
        ]);

        $import = new OpeningBalancesImport;
        Excel::import($import, $request->file('file'));

        return response()->json([
            'matched' => $import->matched,
            'updated' => $import->updated,
            'skipped' => $import->skipped,
            'skipped_list' => $import->skippedList,
        ]);
    }

    public function classes(): JsonResponse
    {
        $classes = SchoolClass::query()
            ->orderBy('display_name')
            ->get(['id', 'name', 'display_name']);

        return response()->json($classes);
    }
}
