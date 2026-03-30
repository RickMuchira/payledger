import { Link } from '@inertiajs/react';
import { Download, Search, Trash2, Upload, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useClasses } from '@/contexts/ClassesContext';
import { api } from '@/lib/api';
import { formatKES } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface Student {
    id: number;
    name: string;
    admission_number: string;
    class: string;
    display_class?: string;
    total_paid: number;
    expected_total: number;
    balance: number;
    payment_count: number;
}

interface ImportResult {
    imported: number;
    skipped: number;
    students: Student[];
}

interface OpeningBalanceImportResult {
    matched: number;
    updated: number;
    skipped: number;
    skipped_list: string[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'Students', href: '/students' },
];


export default function StudentsIndex() {
    const { classes: classRecords, displayName } = useClasses();
    const [students, setStudents] = useState<Student[]>([]);
    const [search, setSearch] = useState('');
    const [classFilter, setClassFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [importResult, setImportResult] = useState<ImportResult | null>(null);
    const [uploading, setUploading] = useState(false);
    const [addName, setAddName] = useState('');
    const [addClass, setAddClass] = useState('');
    const [adding, setAdding] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
    const [showObModal, setShowObModal] = useState(false);
    const [obImportResult, setObImportResult] = useState<OpeningBalanceImportResult | null>(null);
    const [uploadingOb, setUploadingOb] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const obFileInputRef = useRef<HTMLInputElement>(null);

    const fetchStudents = useCallback(() => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (classFilter) params.set('class', classFilter);
        setLoading(true);
        api.get<Student[]>(`/api/students?${params}`)
            .then(setStudents)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [search, classFilter]);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);


    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'SELECT') {
                e.preventDefault();
                searchRef.current?.focus();
            }
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, []);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const result = await api.upload<ImportResult>('/api/students/import', formData);
            setImportResult(result);
            fetchStudents();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleAddStudent = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!addName.trim() || !addClass.trim()) return;
        setAdding(true);
        try {
            await api.post('/api/students', { name: addName.trim(), class: addClass.trim() });
            setAddName('');
            setAddClass('');
            fetchStudents();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setAdding(false);
        }
    };

    const handleObFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingOb(true);
        const formData = new FormData();
        formData.append('file', file);
        try {
            const result = await api.upload<OpeningBalanceImportResult>('/api/students/import-opening-balances', formData);
            setObImportResult(result);
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setUploadingOb(false);
            if (obFileInputRef.current) obFileInputRef.current.value = '';
        }
    };

    const handleDownloadObTemplate = () => {
        const csv = 'Admission Number,Opening Balance (KES),Note\n';
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'opening-balances-template.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleDelete = async (id: number) => {
        try {
            await api.delete(`/api/students/${id}`);
            setStudents((prev) => prev.filter((s) => s.id !== id));
            setDeleteConfirm(null);
        } catch (err) {
            alert((err as Error).message);
        }
    };

    const allClasses = classRecords;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Students</h1>
                        <p className="text-sm text-muted-foreground">{students.length} student{students.length !== 1 ? 's' : ''} found</p>
                    </div>
                </div>

                {/* Opening balance import modal */}
                {showObModal && (
                    <>
                        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => { setShowObModal(false); setObImportResult(null); }} />
                        <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-background p-6 shadow-2xl">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="font-semibold text-foreground">Import Opening Balances</h2>
                                <button onClick={() => { setShowObModal(false); setObImportResult(null); }} className="rounded p-1 text-muted-foreground hover:bg-muted">✕</button>
                            </div>

                            {!obImportResult ? (
                                <div className="flex flex-col gap-4">
                                    <p className="text-sm text-muted-foreground">
                                        Upload a spreadsheet with student opening balances.
                                        Students are matched by <strong>Admission Number</strong>.
                                    </p>
                                    <button
                                        onClick={handleDownloadObTemplate}
                                        className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                                    >
                                        <Download className="size-3.5" /> Download template
                                    </button>
                                    <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                                        <strong>Required columns:</strong> Admission Number · Opening Balance (KES)<br />
                                        <strong>Optional:</strong> Note
                                    </div>
                                    <input
                                        ref={obFileInputRef}
                                        type="file"
                                        accept=".xlsx,.xls,.csv"
                                        onChange={handleObFileUpload}
                                        className="hidden"
                                        id="ob-upload"
                                    />
                                    <label
                                        htmlFor="ob-upload"
                                        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 ${uploadingOb ? 'cursor-wait opacity-60' : ''}`}
                                    >
                                        <Upload className="size-4" />
                                        {uploadingOb ? 'Importing…' : 'Choose File (.xlsx / .csv)'}
                                    </label>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-4">
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="rounded-lg bg-emerald-50 p-3 text-center dark:bg-emerald-950/40">
                                            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{obImportResult.matched}</p>
                                            <p className="text-xs text-muted-foreground">Matched & saved</p>
                                        </div>
                                        <div className="rounded-lg bg-blue-50 p-3 text-center dark:bg-blue-950/40">
                                            <p className="text-lg font-bold text-blue-700 dark:text-blue-300">{obImportResult.updated}</p>
                                            <p className="text-xs text-muted-foreground">Updated</p>
                                        </div>
                                        <div className="rounded-lg bg-red-50 p-3 text-center dark:bg-red-950/40">
                                            <p className="text-lg font-bold text-red-700 dark:text-red-300">{obImportResult.skipped}</p>
                                            <p className="text-xs text-muted-foreground">Skipped</p>
                                        </div>
                                    </div>
                                    {obImportResult.skipped_list.length > 0 && (
                                        <div className="rounded-lg bg-red-50 p-3 dark:bg-red-950/40">
                                            <p className="mb-1 text-xs font-medium text-red-700 dark:text-red-300">Admission numbers not found:</p>
                                            <div className="max-h-32 overflow-auto text-xs font-mono text-red-600 dark:text-red-400">
                                                {obImportResult.skipped_list.map((n) => <div key={n}>{n}</div>)}
                                            </div>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => { setShowObModal(false); setObImportResult(null); }}
                                        className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                                    >
                                        Done
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Import + Add */}
                <div className="grid gap-4 md:grid-cols-2">
                    {/* XLSX Upload */}
                    <div className="rounded-xl border border-border bg-card p-5">
                        <h2 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
                            <Upload className="size-4" /> Import from XLSX
                        </h2>
                        <p className="mb-3 text-xs text-muted-foreground">
                            Upload a spreadsheet with columns: <strong>Name</strong>, <strong>Class</strong>. Duplicates are skipped.
                        </p>
                        <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" id="xlsx-upload" />
                        <div className="flex flex-wrap gap-2">
                        <label
                            htmlFor="xlsx-upload"
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 ${uploading ? 'cursor-wait opacity-60' : ''}`}
                        >
                            <Upload className="size-4" />
                            {uploading ? 'Importing…' : 'Choose XLSX File'}
                        </label>
                        <button
                            onClick={() => setShowObModal(true)}
                            className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        >
                            <Upload className="size-4" /> Import opening balances
                        </button>
                        </div>

                        {importResult && (
                            <div className="mt-4 rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/40">
                                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                    ✓ Imported {importResult.imported} · Skipped {importResult.skipped} duplicates
                                </p>
                                {importResult.students.length > 0 && (
                                    <div className="mt-2 max-h-40 overflow-auto">
                                        <table className="w-full text-xs">
                                            <thead>
                                                <tr className="text-left text-muted-foreground">
                                                    <th className="pb-1 pr-3">Name</th>
                                                    <th className="pb-1 pr-3">Class</th>
                                                    <th className="pb-1">Admission No</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {importResult.students.map((s) => (
                                                    <tr key={s.id} className="border-t border-border/50">
                                                        <td className="py-0.5 pr-3">{s.name}</td>
                                                        <td className="py-0.5 pr-3">{s.class}</td>
                                                        <td className="py-0.5 font-mono text-emerald-700 dark:text-emerald-300">{s.admission_number}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Add Single Student */}
                    <div className="rounded-xl border border-border bg-card p-5">
                        <h2 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
                            <UserPlus className="size-4" /> Add Single Student
                        </h2>
                        <form onSubmit={handleAddStudent} className="flex flex-col gap-3">
                            <input
                                type="text"
                                placeholder="Full name"
                                value={addName}
                                onChange={(e) => setAddName(e.target.value)}
                                className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                required
                            />
                            <select
                                value={addClass}
                                onChange={(e) => setAddClass(e.target.value)}
                                className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                required
                            >
                                <option value="">Select class…</option>
                                {allClasses.map((c) => (
                                    <option key={c.name} value={c.name}>{c.display_name}</option>
                                ))}
                            </select>
                            <button
                                type="submit"
                                disabled={adding}
                                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                            >
                                {adding ? 'Adding…' : 'Add Student'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Search + Filter */}
                <div className="flex flex-wrap gap-3">
                    <div className="relative flex-1 min-w-48">
                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            ref={searchRef}
                            type="text"
                            placeholder='Search by name, admission no, class… (press "/" to focus)'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                    </div>
                    <select
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All Classes</option>
                        {allClasses.map((c) => (
                            <option key={c.name} value={c.name}>{c.display_name}</option>
                        ))}
                    </select>
                </div>

                {/* Students Table */}
                <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-border bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Admission No</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Class</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Total Paid</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Entries</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Balance</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i}>
                                            {Array.from({ length: 7 }).map((__, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : students.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                                            No students found. Import an XLSX file or add a student above.
                                        </td>
                                    </tr>
                                ) : (
                                    students.map((student) => (
                                        <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                                            <td className="px-4 py-3 font-medium text-foreground">{student.name}</td>
                                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{student.admission_number}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{student.display_class ?? displayName(student.class)}</td>
                                            <td className="px-4 py-3 text-right font-medium">{formatKES(student.total_paid)}</td>
                                            <td className="px-4 py-3 text-center text-muted-foreground">{student.payment_count}</td>
                                            <td className="px-4 py-3 text-right">
                                                {student.expected_total > 0 ? (
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                                            student.balance === 0
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                                                : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                                        }`}
                                                    >
                                                        {student.balance === 0 ? '✓ Paid' : formatKES(student.balance)}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">—</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <Link
                                                        href={`/students/${student.id}/payments`}
                                                        className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                                    >
                                                        Open
                                                    </Link>
                                                    {deleteConfirm === student.id ? (
                                                        <div className="flex gap-1">
                                                            <button
                                                                onClick={() => handleDelete(student.id)}
                                                                className="rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                                                            >
                                                                Confirm
                                                            </button>
                                                            <button
                                                                onClick={() => setDeleteConfirm(null)}
                                                                className="rounded-md bg-muted px-2 py-1 text-xs text-foreground hover:bg-muted/80"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => setDeleteConfirm(student.id)}
                                                            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950"
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
