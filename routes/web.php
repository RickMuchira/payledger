<?php

use App\Http\Controllers\StudentPaymentViewController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'dashboard')->name('dashboard');
Route::inertia('/students', 'students/index')->name('students.index');
Route::get('/students/{id}/payments', StudentPaymentViewController::class)->name('students.payments');
Route::inertia('/batch-entry', 'batch-entry/index')->name('batch-entry.index');
Route::inertia('/classes', 'classes/index')->name('classes.index');
Route::inertia('/fee-items', 'fee-items/index')->name('fee-items.index');
Route::inertia('/summary', 'summary/index')->name('summary.index');
Route::inertia('/help', 'help/index')->name('help.index');

require __DIR__.'/settings.php';
