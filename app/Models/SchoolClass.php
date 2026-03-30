<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SchoolClass extends Model
{
    protected $table = 'classes';

    protected $fillable = ['name', 'display_name'];

    public function getStudentCountAttribute(): int
    {
        return Student::query()->where('class', $this->name)->count();
    }
}
