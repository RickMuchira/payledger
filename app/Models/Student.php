<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Student extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'class', 'admission_number'];

    protected static function boot(): void
    {
        parent::boot();

        static::created(function (Student $student) {
            $year = date('Y');
            $padded = str_pad((string) $student->id, 4, '0', STR_PAD_LEFT);
            $student->admission_number = "CSA-{$year}-{$padded}";
            $student->saveQuietly();
        });
    }

    public function payments(): HasMany
    {
        return $this->hasMany(FeePayment::class);
    }

    public function getTotalPaidAttribute(): float
    {
        return (float) $this->payments()->sum('amount');
    }

    public function getPaymentCountAttribute(): int
    {
        return $this->payments()->count();
    }
}
