<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FeePayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BatchPaymentController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'payments' => ['required', 'array', 'min:1'],
            'payments.*.student_id' => ['required', 'integer', 'exists:students,id'],
            'payments.*.fee_type' => ['required', 'string', 'max:100'],
            'payments.*.amount' => ['required', 'numeric', 'min:0.01'],
            'payments.*.date_paid' => ['required', 'date'],
            'payments.*.receipt_number' => ['nullable', 'string', 'max:100'],
            'payments.*.note' => ['nullable', 'string', 'max:500'],
        ]);

        $created = DB::transaction(function () use ($request) {
            $result = [];

            foreach ($request->input('payments') as $data) {
                $result[] = FeePayment::create([
                    'student_id' => $data['student_id'],
                    'fee_type' => $data['fee_type'],
                    'amount' => $data['amount'],
                    'date_paid' => $data['date_paid'],
                    'receipt_number' => $data['receipt_number'] ?? null,
                    'note' => $data['note'] ?? null,
                ]);
            }

            return $result;
        });

        return response()->json(['payments' => $created], 201);
    }
}
