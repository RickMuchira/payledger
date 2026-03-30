<?php

use App\Http\Controllers\Api\BatchPaymentController;
use App\Http\Controllers\Api\ClassController;
use App\Http\Controllers\Api\FeeAssignmentController;
use App\Http\Controllers\Api\FeeDiscountController;
use App\Http\Controllers\Api\FeeItemController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\StudentController;
use App\Http\Controllers\Api\SummaryController;
use Illuminate\Support\Facades\Route;

Route::prefix('students')->group(function () {
    Route::get('/', [StudentController::class, 'index'])->name('api.students.index');
    Route::post('/', [StudentController::class, 'store'])->name('api.students.store');
    Route::get('/classes', [StudentController::class, 'classes'])->name('api.students.classes');
    Route::post('/import', [StudentController::class, 'import'])->name('api.students.import');
    Route::post('/import-opening-balances', [StudentController::class, 'importOpeningBalances'])->name('api.students.import-opening-balances');
    Route::get('/{id}', [StudentController::class, 'show'])->name('api.students.show');
    Route::delete('/{id}', [StudentController::class, 'destroy'])->name('api.students.destroy');
});

Route::prefix('classes')->group(function () {
    Route::get('/', [ClassController::class, 'index'])->name('api.classes.index');
    Route::put('/{id}', [ClassController::class, 'update'])->name('api.classes.update');
});

Route::prefix('fee-items')->group(function () {
    Route::get('/', [FeeItemController::class, 'index'])->name('api.fee-items.index');
    Route::post('/', [FeeItemController::class, 'store'])->name('api.fee-items.store');
    Route::put('/{id}', [FeeItemController::class, 'update'])->name('api.fee-items.update');
    Route::delete('/{id}', [FeeItemController::class, 'destroy'])->name('api.fee-items.destroy');
});

Route::prefix('fee-assignments')->group(function () {
    Route::get('/', [FeeAssignmentController::class, 'index'])->name('api.fee-assignments.index');
    Route::post('/assign-class', [FeeAssignmentController::class, 'assignClass'])->name('api.fee-assignments.assign-class');
    Route::post('/assign-students', [FeeAssignmentController::class, 'assignStudents'])->name('api.fee-assignments.assign-students');
    Route::post('/opening-balance', [FeeAssignmentController::class, 'openingBalance'])->name('api.fee-assignments.opening-balance');
    Route::delete('/{id}', [FeeAssignmentController::class, 'destroy'])->name('api.fee-assignments.destroy');
});

Route::prefix('fee-discounts')->group(function () {
    Route::post('/', [FeeDiscountController::class, 'store'])->name('api.fee-discounts.store');
    Route::delete('/{id}', [FeeDiscountController::class, 'destroy'])->name('api.fee-discounts.destroy');
});

Route::prefix('payments')->group(function () {
    Route::get('/', [PaymentController::class, 'index'])->name('api.payments.index');
    Route::post('/', [PaymentController::class, 'store'])->name('api.payments.store');
    Route::post('/batch', [BatchPaymentController::class, 'store'])->name('api.payments.batch');
    Route::delete('/{id}', [PaymentController::class, 'destroy'])->name('api.payments.destroy');
});

Route::prefix('summary')->group(function () {
    Route::get('/', [SummaryController::class, 'index'])->name('api.summary.index');
    Route::get('/export-csv', [SummaryController::class, 'exportCsv'])->name('api.summary.export-csv');
    Route::get('/dashboard', [SummaryController::class, 'dashboard'])->name('api.summary.dashboard');
});
