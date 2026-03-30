<?php

use App\Models\FeeAssignment;
use App\Models\FeeItem;
use App\Models\FeePayment;
use App\Models\SchoolClass;
use App\Models\Student;

uses(\Illuminate\Foundation\Testing\RefreshDatabase::class);

// ---- Students ----

it('can create a student via API', function () {
    $response = $this->postJson('/api/students', [
        'name' => 'Jane Muthoni',
        'class' => 'Grade 3',
    ]);

    $response->assertStatus(201)
        ->assertJsonFragment(['name' => 'Jane Muthoni', 'class' => 'Grade 3']);

    $student = Student::first();
    expect($student->admission_number)->toMatch('/^CSA-\d{4}-\d{4}$/');
});

it('auto-generates admission number in CSA format', function () {
    $student = Student::create(['name' => 'Test Student', 'class' => 'PP1']);
    $student->refresh();

    expect($student->admission_number)->toStartWith('CSA-');
    expect(strlen($student->admission_number))->toBe(13);
});

it('can list students with search', function () {
    Student::create(['name' => 'Alice Kamau', 'class' => 'Grade 1']);
    Student::create(['name' => 'Bob Otieno', 'class' => 'Grade 2']);

    $response = $this->getJson('/api/students?search=Alice');

    $response->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'Alice Kamau']);
});

it('can list students filtered by class', function () {
    Student::create(['name' => 'Alice Kamau', 'class' => 'Grade 1']);
    Student::create(['name' => 'Bob Otieno', 'class' => 'Grade 2']);

    $response = $this->getJson('/api/students?class=Grade+1');

    $response->assertOk()
        ->assertJsonCount(1)
        ->assertJsonFragment(['name' => 'Alice Kamau']);
});

it('can delete a student and cascade payments', function () {
    $student = Student::create(['name' => 'Delete Me', 'class' => 'Grade 3']);
    FeePayment::create([
        'student_id' => $student->id,
        'fee_type' => 'School Fees',
        'amount' => 5000,
        'date_paid' => now()->toDateString(),
    ]);

    $this->deleteJson("/api/students/{$student->id}")->assertOk();
    expect(Student::find($student->id))->toBeNull();
    expect(FeePayment::where('student_id', $student->id)->count())->toBe(0);
});

it('returns prev and next student ids in show response', function () {
    $s1 = Student::create(['name' => 'Alpha', 'class' => 'Grade 1']);
    $s2 = Student::create(['name' => 'Beta', 'class' => 'Grade 1']);
    $s3 = Student::create(['name' => 'Gamma', 'class' => 'Grade 1']);

    $response = $this->getJson("/api/students/{$s2->id}");

    $response->assertOk()
        ->assertJsonPath('prev_student_id', $s1->id)
        ->assertJsonPath('next_student_id', $s3->id);
});

// ---- Fee Items ----

it('can create a fee item', function () {
    $response = $this->postJson('/api/fee-items', [
        'name' => 'School Fees',
        'category' => 'Tuition',
        'type' => 'standard',
        'default_amount' => 15000,
        'term' => 'Term 1',
        'year' => 2026,
    ]);

    $response->assertStatus(201)
        ->assertJsonFragment(['name' => 'School Fees']);

    expect((float) $response->json('default_amount'))->toBe(15000.0);
});

it('can assign a fee item to a class', function () {
    $feeItem = FeeItem::create([
        'name' => 'Tuition', 'category' => 'Tuition', 'type' => 'standard',
        'default_amount' => 15000, 'term' => 'Term 1', 'year' => 2026, 'is_system' => false,
    ]);
    Student::create(['name' => 'Alice', 'class' => 'Grade 3']);

    $response = $this->postJson('/api/fee-assignments/assign-class', [
        'fee_item_id' => $feeItem->id,
        'classes' => ['Grade 3'],
        'amount_override' => null,
    ]);

    $response->assertStatus(201)
        ->assertJsonPath('student_count', 1)
        ->assertJsonPath('class_count', 1);
});

// ---- Payments ----

it('can create a payment and get updated fees', function () {
    $student = Student::create(['name' => 'John Kamau', 'class' => 'Grade 3']);
    $feeItem = FeeItem::create([
        'name' => 'School Fees', 'category' => 'Tuition', 'type' => 'standard',
        'default_amount' => 15000, 'term' => 'Term 1', 'year' => 2026, 'is_system' => false,
    ]);
    FeeAssignment::create([
        'fee_item_id' => $feeItem->id, 'scope' => 'class', 'class' => 'Grade 3', 'student_id' => null,
    ]);

    $response = $this->postJson('/api/payments', [
        'student_id' => $student->id,
        'fee_type' => 'School Fees',
        'amount' => 5000,
        'date_paid' => now()->toDateString(),
        'receipt_number' => 'RCP-001',
    ]);

    $response->assertStatus(201);
    expect((float) $response->json('payment.amount'))->toBe(5000.0);
    expect((float) $response->json('grand_total'))->toBe(5000.0);

    $fees = collect($response->json('fees'));
    $schoolFees = $fees->firstWhere('name', 'School Fees');
    expect((float) $schoolFees['paid_so_far'])->toBe(5000.0);
    expect((float) $schoolFees['expected_amount'])->toBe(15000.0);
});

it('can delete a payment and recalculates balance', function () {
    $student = Student::create(['name' => 'Peter Otieno', 'class' => 'Grade 4']);

    $payment = FeePayment::create([
        'student_id' => $student->id,
        'fee_type' => 'School Fees',
        'amount' => 12000,
        'date_paid' => now()->toDateString(),
    ]);

    $response = $this->deleteJson("/api/payments/{$payment->id}");

    $response->assertOk();
    expect((float) $response->json('grand_total'))->toBe(0.0);
    expect(FeePayment::find($payment->id))->toBeNull();
});

// ---- Summary ----

it('returns correct summary stats', function () {
    $student = Student::create(['name' => 'Summary Student', 'class' => 'Grade 5']);
    $feeItem = FeeItem::create([
        'name' => 'School Fees', 'category' => 'Tuition', 'type' => 'standard',
        'default_amount' => 10000, 'term' => 'Term 1', 'year' => 2026, 'is_system' => false,
    ]);
    FeeAssignment::create([
        'fee_item_id' => $feeItem->id, 'scope' => 'class', 'class' => 'Grade 5', 'student_id' => null,
    ]);
    FeePayment::create(['student_id' => $student->id, 'fee_type' => 'School Fees', 'amount' => 10000, 'date_paid' => now()->toDateString()]);

    $response = $this->getJson('/api/summary');

    $response->assertOk()
        ->assertJsonPath('stats.total_students', 1)
        ->assertJsonPath('stats.fully_paid', 1)
        ->assertJsonPath('stats.outstanding', 0);

    expect((float) $response->json('stats.total_collected'))->toBe(10000.0);
});

// ---- Classes ----

it('can list classes', function () {
    SchoolClass::create(['name' => 'Grade 1', 'display_name' => 'Grade One']);

    $response = $this->getJson('/api/classes');

    $response->assertOk()->assertJsonFragment(['name' => 'Grade 1', 'display_name' => 'Grade One']);
});

it('can update a class display name', function () {
    $cls = SchoolClass::create(['name' => 'G1', 'display_name' => 'G1']);

    $response = $this->putJson("/api/classes/{$cls->id}", ['display_name' => 'Grade 1 Green']);

    $response->assertOk()->assertJsonPath('display_name', 'Grade 1 Green');
    expect($cls->fresh()->display_name)->toBe('Grade 1 Green');
});

// ---- Web Routes ----

it('renders dashboard page', function () {
    $this->get('/')->assertOk()->assertInertia(fn ($page) => $page->component('dashboard'));
});

it('renders students page', function () {
    $this->get('/students')->assertOk()->assertInertia(fn ($page) => $page->component('students/index'));
});

it('renders payments page with id prop', function () {
    $student = Student::create(['name' => 'Test', 'class' => 'Grade 1']);
    $this->get("/students/{$student->id}/payments")
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('students/payments')->where('id', (string) $student->id));
});

it('renders batch entry page', function () {
    $this->get('/batch-entry')->assertOk()->assertInertia(fn ($page) => $page->component('batch-entry/index'));
});

it('renders classes page', function () {
    $this->get('/classes')->assertOk()->assertInertia(fn ($page) => $page->component('classes/index'));
});

it('renders fee items page', function () {
    $this->get('/fee-items')->assertOk()->assertInertia(fn ($page) => $page->component('fee-items/index'));
});

it('renders summary page', function () {
    $this->get('/summary')->assertOk()->assertInertia(fn ($page) => $page->component('summary/index'));
});
