<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class StudentPaymentViewController extends Controller
{
    public function __invoke(string $id): Response
    {
        return Inertia::render('students/payments', [
            'id' => $id,
        ]);
    }
}
