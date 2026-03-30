<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeeAssignment;
use App\Models\FeePayment;
use App\Models\Student;
use App\Services\FeeCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private readonly FeeCalculationService $calculator) {}

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'student_id' => ['required', 'integer', 'exists:students,id'],
        ]);

        $payments = FeePayment::query()
            ->where('student_id', $request->integer('student_id'))
            ->orderByDesc('date_paid')
            ->orderByDesc('created_at')
            ->get();

        $grandTotal = $payments->sum('amount');

        $subtotals = $payments->groupBy('fee_type')->map(function ($group, $feeType) {
            return [
                'fee_type' => $feeType,
                'total' => (float) $group->sum('amount'),
                'count' => $group->count(),
            ];
        })->values();

        $student = Student::findOrFail($request->integer('student_id'));
        $resolvedFees = $this->calculator->resolveStudentFees($student, $payments);
        $expectedTotal = $this->calculator->calculateExpectedTotal($resolvedFees);

        // Fee type options: names from resolved fee assignments
        $classAssignedTypes = FeeAssignment::query()
            ->with('feeItem:id,name,type')
            ->where('scope', 'class')
            ->where('class', $student->class)
            ->get()
            ->pluck('feeItem.name')
            ->filter();

        $individualAssignedTypes = FeeAssignment::query()
            ->with('feeItem:id,name,type')
            ->where('scope', 'individual')
            ->where('student_id', $student->id)
            ->get()
            ->pluck('feeItem.name')
            ->filter();

        $feeTypeOptions = $classAssignedTypes
            ->merge($individualAssignedTypes)
            ->unique()
            ->values();

        return response()->json([
            'payments' => $payments,
            'grand_total' => (float) $grandTotal,
            'subtotals' => $subtotals,
            'fees' => $resolvedFees->values(),
            'expected_total' => $expectedTotal,
            'balance' => $expectedTotal - (float) $grandTotal,
            'fee_type_options' => $feeTypeOptions,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'integer', 'exists:students,id'],
            'fee_type' => ['required', 'string', 'max:100'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'date_paid' => ['required', 'date'],
            'receipt_number' => ['nullable', 'string', 'max:100'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $payment = FeePayment::create($validated);

        $student = Student::findOrFail($validated['student_id']);
        $allPayments = $student->payments()->orderByDesc('date_paid')->orderByDesc('created_at')->get();
        $resolvedFees = $this->calculator->resolveStudentFees($student, $allPayments);
        $expectedTotal = $this->calculator->calculateExpectedTotal($resolvedFees);
        $totalPaid = (float) $allPayments->sum('amount');

        return response()->json([
            'payment' => $payment,
            'fees' => $resolvedFees->values(),
            'expected_total' => $expectedTotal,
            'grand_total' => $totalPaid,
            'balance' => $expectedTotal - $totalPaid,
        ], 201);
    }

    public function destroy(string $id): JsonResponse
    {
        $payment = FeePayment::findOrFail($id);
        $studentId = $payment->student_id;
        $payment->delete();

        $student = Student::findOrFail($studentId);
        $allPayments = $student->payments()->orderByDesc('date_paid')->orderByDesc('created_at')->get();
        $resolvedFees = $this->calculator->resolveStudentFees($student, $allPayments);
        $expectedTotal = $this->calculator->calculateExpectedTotal($resolvedFees);
        $totalPaid = (float) $allPayments->sum('amount');

        return response()->json([
            'message' => 'Payment deleted.',
            'fees' => $resolvedFees->values(),
            'expected_total' => $expectedTotal,
            'grand_total' => $totalPaid,
            'balance' => $expectedTotal - $totalPaid,
        ]);
    }
}
