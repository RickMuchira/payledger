<?php

namespace App\Imports;

use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class StudentsImport implements ToCollection, WithHeadingRow
{
    public int $importedCount = 0;

    public int $skippedCount = 0;

    /** @var array<int, array<string, mixed>> */
    public array $importedStudents = [];

    public function collection(Collection $rows): void
    {
        foreach ($rows as $row) {
            $name = trim((string) ($row['name'] ?? ''));
            $class = trim((string) ($row['class'] ?? ''));

            if (empty($name) || empty($class)) {
                continue;
            }

            $exists = Student::query()
                ->where('name', $name)
                ->where('class', $class)
                ->exists();

            if ($exists) {
                $this->skippedCount++;
                continue;
            }

            $student = Student::create([
                'name' => $name,
                'class' => $class,
            ]);

            $student->refresh();

            // Ensure a classes record exists for this class name
            SchoolClass::firstOrCreate(
                ['name' => $class],
                ['display_name' => $class]
            );

            $this->importedCount++;
            $this->importedStudents[] = $student->toArray();
        }
    }
}
