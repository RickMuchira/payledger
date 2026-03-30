import { Check, Copy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { api } from '@/lib/api';
import { useClasses } from '@/contexts/ClassesContext';
import { formatKES, today } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface Student {
    id: number;
    name: string;
    admission_number: string;
    class: string;
}

interface ResolvedFeeRow {
    name: string;
    expected_amount: number;
    source: string;
}

interface SessionEntry {
    id: number;
    studentId: number;
    studentName: string;
    studentClass: string;
    feeType: string;
    amount: number;
    datePaid: string;
    receiptNumber: string | null;
    note: string | null;
    savedAt: string;
}

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

function currentTerm(): string {
    const month = new Date().getMonth() + 1;
    if (month <= 4) return 'Term 1';
    if (month <= 8) return 'Term 2';
    return 'Term 3';
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'Batch Entry', href: '/batch-entry' },
];

export default function BatchEntryIndex() {
    const { displayName } = useClasses();

    // Session state
    const [sessionActive, setSessionActive] = useState(false);
    const [sessionDate, setSessionDate] = useState(today());
    const [sessionTerm, setSessionTerm] = useState(currentTerm());
    const [sessionLog, setSessionLog] = useState<SessionEntry[]>([]);
    const [showEndModal, setShowEndModal] = useState(false);

    // Student search
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Student[]>([]);
    const [searching, setSearching] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

    // Payment form
    const [fees, setFees] = useState<ResolvedFeeRow[]>([]);
    const [feeType, setFeeType] = useState('');
    const [amount, setAmount] = useState('');
    const [receiptNumber, setReceiptNumber] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);
    const [savedFlash, setSavedFlash] = useState(false);

    const searchRef = useRef<HTMLInputElement>(null);
    const feeTypeRef = useRef<HTMLSelectElement>(null);
    const entryIdRef = useRef(0);

    // Auto-focus search when session starts
    useEffect(() => {
        if (sessionActive) {
            setTimeout(() => searchRef.current?.focus(), 50);
        }
    }, [sessionActive]);

    // Debounced search
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            setShowDropdown(false);
            return;
        }

        const timer = setTimeout(() => {
            setSearching(true);
            api.get<{ data?: Student[]; 0?: Student[] }>(`/api/students?search=${encodeURIComponent(searchQuery)}`)
                .then((res) => {
                    const list = Array.isArray(res) ? (res as unknown as Student[]) : [];
                    setSearchResults(list.slice(0, 8));
                    setShowDropdown(list.length > 0);
                })
                .catch(console.error)
                .finally(() => setSearching(false));
        }, 200);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const selectStudent = useCallback((student: Student) => {
        setSelectedStudent(student);
        setSearchQuery('');
        setSearchResults([]);
        setShowDropdown(false);
        setFeeType('');
        setAmount('');
        setReceiptNumber('');
        setNote('');

        // Load resolved fees for this student
        api.get<{ fees: ResolvedFeeRow[] }>(`/api/students/${student.id}`)
            .then((data) => {
                const regularFees = (data.fees ?? []).filter((f) => f.source !== 'opening_balance');
                setFees(regularFees);
                setTimeout(() => feeTypeRef.current?.focus(), 50);
            })
            .catch(console.error);
    }, []);

    const handleFeeTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value;
        setFeeType(val);
        if (val) {
            const row = fees.find((f) => f.name === val);
            if (row) setAmount(String(row.expected_amount));
        }
    };

    const handleSave = async () => {
        if (!selectedStudent || !feeType || !amount) return;
        setSaving(true);
        try {
            await api.post('/api/payments/batch', {
                payments: [{
                    student_id: selectedStudent.id,
                    fee_type: feeType,
                    amount: parseFloat(amount),
                    date_paid: sessionDate,
                    receipt_number: receiptNumber || null,
                    note: note || null,
                }],
            });

            entryIdRef.current += 1;
            const entry: SessionEntry = {
                id: entryIdRef.current,
                studentId: selectedStudent.id,
                studentName: selectedStudent.name,
                studentClass: selectedStudent.class,
                feeType,
                amount: parseFloat(amount),
                datePaid: sessionDate,
                receiptNumber: receiptNumber || null,
                note: note || null,
                savedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            };

            setSessionLog((prev) => [entry, ...prev]);
            setSavedFlash(true);
            setTimeout(() => setSavedFlash(false), 1200);

            // Reset form, clear student, focus search
            setSelectedStudent(null);
            setFees([]);
            setFeeType('');
            setAmount('');
            setReceiptNumber('');
            setNote('');
            setTimeout(() => searchRef.current?.focus(), 50);
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSaving(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void handleSave();
        }
    };

    const copyLog = () => {
        const header = 'Student,Class,Fee Type,Amount,Date,Receipt No';
        const rows = [...sessionLog].map(
            (e) =>
                `${e.studentName},${displayName(e.studentClass)},${e.feeType},${formatKES(e.amount)},${e.datePaid},${e.receiptNumber ?? ''}`,
        );
        void navigator.clipboard.writeText([header, ...rows].join('\n'));
    };

    const totalAmount = sessionLog.reduce((s, e) => s + e.amount, 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-0">
                {/* Saved flash */}
                {savedFlash && (
                    <div className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
                        <Check className="size-4" /> Payment saved ✓
                    </div>
                )}

                {/* Top bar */}
                <div className="sticky top-0 z-30 border-b border-border bg-background/95 px-6 py-4 backdrop-blur">
                    {!sessionActive ? (
                        <div className="flex flex-wrap items-end gap-4">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-medium text-muted-foreground">Entry Date</label>
                                <input
                                    type="date"
                                    value={sessionDate}
                                    onChange={(e) => setSessionDate(e.target.value)}
                                    className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-medium text-muted-foreground">Term</label>
                                <select
                                    value={sessionTerm}
                                    onChange={(e) => setSessionTerm(e.target.value)}
                                    className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                >
                                    {TERMS.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <button
                                onClick={() => setSessionActive(true)}
                                className="rounded-md bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                            >
                                Start Session
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                                <span>🔒</span>
                                <span>
                                    {sessionDate} · {sessionTerm}
                                </span>
                                <span className="text-amber-600 dark:text-amber-400">· {sessionLog.length} entries</span>
                            </div>
                            <button
                                onClick={() => setShowEndModal(true)}
                                className="ml-auto rounded-md border border-red-300 bg-red-50 px-4 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
                            >
                                End Session
                            </button>
                        </div>
                    )}
                </div>

                {sessionActive && (
                    <div className="border-b border-amber-200 bg-amber-50/60 px-6 py-2 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                        Session active — {sessionDate} · {sessionTerm} · {sessionLog.length}{' '}
                        {sessionLog.length === 1 ? 'entry' : 'entries'} this session
                    </div>
                )}

                {sessionActive && (
                    <div className="grid gap-0 p-6 lg:grid-cols-2 lg:gap-6">
                        {/* LEFT — Search + Form */}
                        <div className="flex flex-col gap-4">
                            <div className="relative">
                                <label className="mb-1 block text-xs font-medium text-muted-foreground">Find student</label>
                                <input
                                    ref={searchRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                                    onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                                    placeholder="Type name or admission number…"
                                    className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                />
                                {searching && (
                                    <div className="absolute right-3 top-1/2 mt-2 size-4 animate-spin rounded-full border-2 border-ring border-t-transparent" />
                                )}
                                {showDropdown && searchResults.length > 0 && (
                                    <div className="absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-lg border border-border bg-background shadow-lg">
                                        {searchResults.map((s) => (
                                            <button
                                                key={s.id}
                                                onMouseDown={() => selectStudent(s)}
                                                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                                            >
                                                <div>
                                                    <p className="font-medium text-foreground">{s.name}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {displayName(s.class)} · <span className="font-mono">{s.admission_number}</span>
                                                    </p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {selectedStudent ? (
                                <div className="rounded-xl border border-border bg-card shadow-sm">
                                    <div className="border-b border-border bg-muted/50 px-4 py-3">
                                        <p className="font-semibold text-foreground">{selectedStudent.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {displayName(selectedStudent.class)} · <span className="font-mono">{selectedStudent.admission_number}</span>
                                        </p>
                                    </div>
                                    <div className="flex flex-col gap-3 p-4">
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Fee Type</label>
                                            <select
                                                ref={feeTypeRef}
                                                value={feeType}
                                                onChange={handleFeeTypeChange}
                                                onKeyDown={handleKeyDown}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                required
                                            >
                                                <option value="">Select fee type…</option>
                                                {fees.map((f) => (
                                                    <option key={f.name} value={f.name}>
                                                        {f.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Amount (KES)</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={amount}
                                                onChange={(e) => setAmount(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                placeholder="0.00"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Receipt Number (optional)</label>
                                            <input
                                                type="text"
                                                value={receiptNumber}
                                                onChange={(e) => setReceiptNumber(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                placeholder="e.g. RCP-0042"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Note (optional)</label>
                                            <input
                                                type="text"
                                                value={note}
                                                onChange={(e) => setNote(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                placeholder="Any additional note…"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Date</label>
                                            <input
                                                type="date"
                                                value={sessionDate}
                                                onChange={(e) => setSessionDate(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                className="w-full rounded-md border border-amber-400 bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-600"
                                            />
                                        </div>
                                        <button
                                            onClick={() => void handleSave()}
                                            disabled={saving || !feeType || !amount}
                                            className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                        >
                                            {saving ? 'Saving…' : 'Save Payment (Enter)'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                                    Search for a student above to record a payment
                                </div>
                            )}
                        </div>

                        {/* RIGHT — Session log */}
                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <h2 className="font-semibold text-foreground">
                                    Session log{' '}
                                    <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                        {sessionLog.length}
                                    </span>
                                </h2>
                                {sessionLog.length > 0 && (
                                    <button
                                        onClick={copyLog}
                                        className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                                    >
                                        <Copy className="size-3.5" /> Copy log
                                    </button>
                                )}
                            </div>

                            {sessionLog.length > 0 && (
                                <div className="flex gap-4 rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm">
                                    <div>
                                        <span className="text-muted-foreground">Entries: </span>
                                        <span className="font-semibold text-foreground">{sessionLog.length}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Total: </span>
                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatKES(totalAmount)}</span>
                                    </div>
                                </div>
                            )}

                            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                                {sessionLog.length === 0 ? (
                                    <div className="py-12 text-center text-sm text-muted-foreground">
                                        No entries yet — payments will appear here
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead className="border-b border-border bg-muted/50">
                                                <tr>
                                                    <th className="px-4 py-2.5 text-left font-medium text-muted-foreground">Student</th>
                                                    <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Fee Type</th>
                                                    <th className="px-3 py-2.5 text-right font-medium text-muted-foreground">Amount</th>
                                                    <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Receipt</th>
                                                    <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Time</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {sessionLog.map((entry) => (
                                                    <tr key={entry.id} className="transition-colors hover:bg-muted/30">
                                                        <td className="px-4 py-2">
                                                            <p className="font-medium text-foreground">{entry.studentName}</p>
                                                            <p className="text-xs text-muted-foreground">{displayName(entry.studentClass)}</p>
                                                        </td>
                                                        <td className="px-3 py-2 text-muted-foreground">{entry.feeType}</td>
                                                        <td className="px-3 py-2 text-right font-medium text-emerald-600 dark:text-emerald-400">
                                                            {formatKES(entry.amount)}
                                                        </td>
                                                        <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                                                            {entry.receiptNumber ?? '—'}
                                                        </td>
                                                        <td className="px-3 py-2 text-xs text-muted-foreground">{entry.savedAt}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => setShowEndModal(true)}
                                className="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
                            >
                                End Session
                            </button>
                        </div>
                    </div>
                )}

                {!sessionActive && (
                    <div className="flex items-center justify-center p-16 text-muted-foreground">
                        <div className="text-center">
                            <p className="text-lg font-semibold text-foreground">Set a date and start a session</p>
                            <p className="mt-1 text-sm">The session locks the date so you can enter payments quickly from a receipt book.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* End session modal */}
            {showEndModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="w-full max-w-sm rounded-2xl bg-background p-6 shadow-2xl">
                        <h3 className="text-lg font-semibold text-foreground">End Session</h3>
                        <div className="mt-4 flex flex-col gap-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Date</span>
                                <span className="font-medium">{sessionDate}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Term</span>
                                <span className="font-medium">{sessionTerm}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Total entries</span>
                                <span className="font-medium">{sessionLog.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Total amount</span>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatKES(totalAmount)}</span>
                            </div>
                        </div>
                        <div className="mt-6 flex gap-3">
                            <button
                                onClick={() => setShowEndModal(false)}
                                className="flex-1 rounded-md border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={copyLog}
                                className="flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm text-foreground hover:bg-muted"
                            >
                                <Copy className="size-3.5" /> Copy log
                            </button>
                            <button
                                onClick={() => {
                                    setSessionActive(false);
                                    setSessionLog([]);
                                    setSelectedStudent(null);
                                    setShowEndModal(false);
                                    setSessionDate(today());
                                }}
                                className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                            >
                                End & Clear
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
