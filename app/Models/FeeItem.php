<?php

namespace App\Models;

use Database\Factories\FeeItemFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FeeItem extends Model
{
    /** @use HasFactory<FeeItemFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'default_amount',
        'category',
        'type',
        'term',
        'year',
        'is_system',
    ];

    protected $casts = [
        'default_amount' => 'float',
        'year' => 'integer',
        'is_system' => 'boolean',
    ];

    public function assignments(): HasMany
    {
        return $this->hasMany(FeeAssignment::class);
    }
}
