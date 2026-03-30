<?php

namespace App\Models;

use Database\Factories\FeeAssignmentFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeeAssignment extends Model
{
    /** @use HasFactory<FeeAssignmentFactory> */
    use HasFactory;

    protected $fillable = [
        'fee_item_id',
        'scope',
        'class',
        'student_id',
        'amount_override',
        'note',
        'as_of_date',
        'opening_balance_type',
    ];

    protected $casts = [
        'amount_override' => 'float',
        'as_of_date' => 'date',
    ];

    public function feeItem(): BelongsTo
    {
        return $this->belongsTo(FeeItem::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }
}
