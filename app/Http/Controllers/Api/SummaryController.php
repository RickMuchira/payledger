<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeeAssignment;
use App\Models\FeeDiscount;
use App\Models\FeeItem;
use App\Models\FeePayment;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Services\FeeCalculationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Collection;

class SummaryController extends Controller
{
    public function __construct(private readonly FeeCalculationService $calculator) {}

    public function index(Request $request): JsonResponse
    {
        $query = Student::query()
            ->withSum('payments as total_paid', 'amount')
            ->withCount('payments as payment_count')
            ->orderBy('class')
            ->orderBy('name');

        if ($request->filled('class')) {
            $query->where('class', $request->string('class'));
        }

        $students = $query->get();

        // Build class display name map
        $classDisplayMap = SchoolClass::query()->pluck('display_name', 'name');

        $rows = $students->map(function (Student $student) use ($classDisplayMap) {
            $payments = $student->payments()->get();
            $resolvedFees = $this->calculator->resolveStudentFees($student, $payments);
            $expectedTotal = $this->calculator->calculateExpectedTotal($resolvedFees);
            $totalPaid = (float) ($student->total_paid ?? 0);
            $balance = $expectedTotal - $totalPaid;

            return [
                'id' => $student->id,
                'name' => $student->name,
                'admission_number' => $student->admission_number,
                'class' => $student->class,
                'display_class' => $classDisplayMap->get($student->class, $student->class),
                'payment_count' => (int) ($student->payment_count ?? 0),
                'total_paid' => $totalPaid,
                'expected_total' => $expectedTotal,
                'balance' => $balance,
            ];
        });

        $totalStudents = $rows->count();
        $totalCollected = $rows->sum('total_paid');
        $totalEntries = $rows->sum('payment_count');
        $fullyPaid = $rows->filter(fn ($r) => $r['expected_total'] > 0 && abs($r['balance']) < 0.01)->count();
        $outstanding = $rows->filter(fn ($r) => $r['balance'] > 0.01)->count();

        return response()->json([
            'rows' => $rows->values(),
            'stats' => [
                'total_students' => $totalStudents,
                'total_collected' => $totalCollected,
                'total_entries' => $totalEntries,
                'fully_paid' => $fullyPaid,
                'outstanding' => $outstanding,
            ],
        ]);
    }

    public function exportCsv(Request $request): Response
    {
        $query = FeePayment::query()
            ->with('student')
            ->join('students', 'fee_payments.student_id', '=', 'students.id')
            ->select('fee_payments.*', 'students.name as student_name', 'students.admission_number', 'students.class as student_class')
            ->orderBy('students.class')
            ->orderBy('students.name')
            ->orderBy('fee_payments.date_paid');

        if ($request->filled('class')) {
            $query->where('students.class', $request->string('class'));
        }

        $payments = $query->get();

        $csv = "Student Name,Admission No,Class,Fee Type,Amount (KES),Date Paid,Receipt No,Note\n";

        foreach ($payments as $p) {
            $csv .= implode(',', [
                '"'.str_replace('"', '""', (string) $p->student_name).'"',
                '"'.str_replace('"', '""', (string) $p->admission_number).'"',
                '"'.str_replace('"', '""', (string) $p->student_class).'"',
                '"'.str_replace('"', '""', (string) $p->fee_type).'"',
                number_format((float) $p->amount, 2, '.', ''),
                '"'.($p->date_paid instanceof \Illuminate\Support\Carbon ? $p->date_paid->format('Y-m-d') : (string) $p->date_paid).'"',
                '"'.str_replace('"', '""', (string) ($p->receipt_number ?? '')).'"',
                '"'.str_replace('"', '""', (string) ($p->note ?? '')).'"',
            ])."\n";
        }

        return response($csv, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="payledger-payments.csv"',
        ]);
    }

    public function dashboard(Request $request): JsonResponse
    {
        $term = $request->string('term', '');
        $year = $request->integer('year', (int) date('Y'));

        $totalStudents = Student::count();
        $classDisplayMap = SchoolClass::query()->pluck('display_name', 'name');
        $allClasses = SchoolClass::query()->orderBy('display_name')->get();

        $students = Student::query()
            ->withSum('payments as total_paid', 'amount')
            ->get();

        $totalCollectedTerm = 0.0;
        $totalOutstandingTerm = 0.0;

        // ── Class breakdown ───────────────────────────────────────────────────
        $classTotals = [];

        foreach ($allClasses as $cls) {
            $classTotals[$cls->name] = [
                'class' => $cls->name,
                'display_name' => $cls->display_name,
                'student_count' => 0,
                'expected' => 0.0,
                'paid' => 0.0,
                'balance' => 0.0,
            ];
        }

        foreach ($students as $student) {
            $payments = $student->payments()->get();
            $resolvedFees = $this->calculator->resolveStudentFees($student, $payments);

            // Filter by term if requested
            $filteredFees = $term
                ? $resolvedFees->filter(fn ($row) => $row['source'] === 'opening_balance'
                    || $this->feeMatchesTerm($row['fee_item_id'], $term))
                : $resolvedFees;

            $expected = $this->calculator->calculateExpectedTotal($filteredFees);
            $paid = (float) ($student->total_paid ?? 0);
            $balance = $expected - $paid;

            $totalCollectedTerm += $paid;
            if ($balance > 0) {
                $totalOutstandingTerm += $balance;
            }

            $cls = $student->class;
            if (! isset($classTotals[$cls])) {
                $classTotals[$cls] = [
                    'class' => $cls,
                    'display_name' => $classDisplayMap->get($cls, $cls),
                    'student_count' => 0,
                    'expected' => 0.0,
                    'paid' => 0.0,
                    'balance' => 0.0,
                ];
            }

            $classTotals[$cls]['student_count']++;
            $classTotals[$cls]['expected'] += $expected;
            $classTotals[$cls]['paid'] += $paid;
            $classTotals[$cls]['balance'] += $balance;
        }

        $classBreakdown = collect($classTotals)
            ->filter(fn ($c) => $c['student_count'] > 0)
            ->map(function ($c) {
                $c['progress_pct'] = $c['expected'] > 0
                    ? round(min(100, ($c['paid'] / $c['expected']) * 100), 1)
                    : 0;

                return $c;
            })
            ->sortByDesc('balance')
            ->values();

        // ── Category breakdown ─────────────────────────────────────────────────
        $categories = ['Tuition', 'Transport', 'Meals', 'Uniform', 'Trips & Events', 'Other'];
        $categoryTotals = array_fill_keys($categories, ['expected' => 0.0, 'collected' => 0.0, 'outstanding' => 0.0]);

        $openingDebit = ['expected' => 0.0, 'collected' => 0.0, 'outstanding' => 0.0];
        $openingCreditTotal = 0.0;
        $discountsTotal = 0.0;

        foreach ($students as $student) {
            $payments = $student->payments()->get();
            $resolvedFees = $this->calculator->resolveStudentFees($student, $payments);

            foreach ($resolvedFees as $row) {
                if ($row['source'] === 'opening_balance') {
                    if (($row['opening_balance_type'] ?? 'debit') === 'credit') {
                        $openingCreditTotal += (float) $row['expected_amount'];
                    } else {
                        $openingDebit['expected'] += (float) $row['expected_amount'];
                        $openingDebit['collected'] += (float) $row['paid_so_far'];
                        $openingDebit['outstanding'] += max(0, (float) $row['expected_amount'] - (float) $row['paid_so_far']);
                    }
                } else {
                    $cat = $row['category'] ?? 'Other';
                    if (! isset($categoryTotals[$cat])) {
                        $cat = 'Other';
                    }

                    $categoryTotals[$cat]['expected'] += (float) $row['expected_amount'];
                    $categoryTotals[$cat]['collected'] += (float) $row['paid_so_far'];
                    $categoryTotals[$cat]['outstanding'] += max(0, (float) $row['expected_amount'] - (float) $row['paid_so_far']);

                    if ($row['discounted_amount'] !== null) {
                        $discountsTotal += (float) $row['discounted_amount'];
                    }
                }
            }
        }

        $categoryBreakdown = collect($categories)->map(fn ($cat) => array_merge(['category' => $cat], $categoryTotals[$cat]))->values();

        return response()->json([
            'total_students' => $totalStudents,
            'total_classes' => $allClasses->count(),
            'total_collected_term' => $totalCollectedTerm,
            'total_outstanding_term' => $totalOutstandingTerm,
            'class_breakdown' => $classBreakdown,
            'category_breakdown' => $categoryBreakdown,
            'opening_balance_debit' => $openingDebit,
            'opening_balance_credit' => ['total' => $openingCreditTotal],
            'discounts_total' => $discountsTotal,
        ]);
    }

    /** @param  int|null  $feeItemId */
    private function feeMatchesTerm(?int $feeItemId, string $term): bool
    {
        if (! $feeItemId) {
            return true;
        }

        $item = FeeItem::find($feeItemId);

        return $item === null || $item->term === null || $item->term === $term;
    }
}
