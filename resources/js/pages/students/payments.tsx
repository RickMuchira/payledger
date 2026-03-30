import React from 'react';
import { router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ChevronLeft, Scissors, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useClasses } from '@/contexts/ClassesContext';
import { api } from '@/lib/api';
import { formatKES, today } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ResolvedFeeRow {
    fee_item_id: number | null;
    name: string;
    category: string | null;
    original_amount: number;
    expected_amount: number;
    paid_so_far: number;
    balance: number;
    source: 'class_assignment' | 'individual' | 'override' | 'opening_balance';
    is_override: boolean;
    note: string | null;
    as_of_date: string | null;
    assignment_id: number | null;
    opening_balance_type: string | null;
    discount_type: string | null;
    discount_value: number | null;
    discount_reason: string | null;
    discounted_amount: number | null;
}

interface Payment {
    id: number;
    fee_type: string;
    amount: number;
    date_paid: string;
    receipt_number: string | null;
    note: string | null;
    created_at: string;
}

interface Subtotal {
    fee_type: string;
    total: number;
    count: number;
}

interface StudentDetail {
    id: number;
    name: string;
    admission_number: string;
    class: string;
    display_class?: string;
}

interface FeeItem {
    id: number;
    name: string;
    default_amount: number;
    type: string;
}

const SOURCE_TAG: Record<string, { label: string; className: string }> = {
    class_assignment: { label: 'class fee', className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
    individual: { label: 'individual', className: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
    override: { label: 'override', className: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' },
    opening_balance: { label: 'opening balance', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function StudentPayments({ id }: { id: string }) {
    const studentId = Number(id);
    const { displayName } = useClasses();

    const [student, setStudent] = useState<StudentDetail | null>(null);
    const [fees, setFees] = useState<ResolvedFeeRow[]>([]);
    const [payments, setPayments] = useState<Payment[]>([]);
    const [subtotals, setSubtotals] = useState<Subtotal[]>([]);
    const [grandTotal, setGrandTotal] = useState(0);
    const [expectedTotal, setExpectedTotal] = useState(0);
    const [prevId, setPrevId] = useState<number | null>(null);
    const [nextId, setNextId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [feeTypeOptions, setFeeTypeOptions] = useState<string[]>([]);

    // Add payment form
    const [feeType, setFeeType] = useState('');
    const [amount, setAmount] = useState('');
    const [datePaid, setDatePaid] = useState(today());
    const [receiptNumber, setReceiptNumber] = useState('');
    const [paymentNote, setPaymentNote] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

    // Add individual fee form
    const [showAddFee, setShowAddFee] = useState(false);
    const [availableFeeItems, setAvailableFeeItems] = useState<FeeItem[]>([]);
    const [addFeeItemId, setAddFeeItemId] = useState('');
    const [addFeeOverride, setAddFeeOverride] = useState('');
    const [savingFee, setSavingFee] = useState(false);

    // Opening balance form
    const [showOpeningBalance, setShowOpeningBalance] = useState(false);
    const [obAmount, setObAmount] = useState('');
    const [obType, setObType] = useState<'debit' | 'credit'>('debit');
    const [obDate, setObDate] = useState(today());
    const [obNote, setObNote] = useState('');
    const [savingOb, setSavingOb] = useState(false);
    const [existingObAssignmentId, setExistingObAssignmentId] = useState<number | null>(null);

    // Discount form
    const [showDiscount, setShowDiscount] = useState(false);
    const [discountFeeItemId, setDiscountFeeItemId] = useState('');
    const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
    const [discountValue, setDiscountValue] = useState('');
    const [discountReason, setDiscountReason] = useState('');
    const [savingDiscount, setSavingDiscount] = useState(false);

    const feeTypeRef = useRef<HTMLSelectElement>(null);

    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(''), 1500);
    };

    const loadStudent = useCallback(() => {
        setLoading(true);
        Promise.all([
            api.get<{
                student: StudentDetail;
                fees: ResolvedFeeRow[];
                total_paid: number;
                expected_total: number;
                balance: number;
                prev_student_id: number | null;
                next_student_id: number | null;
            }>(`/api/students/${studentId}`),
            api.get<{
                payments: Payment[];
                grand_total: number;
                subtotals: Subtotal[];
                fee_type_options: string[];
                expected_total: number;
            }>(`/api/payments?student_id=${studentId}`),
        ])
            .then(([detail, paymentData]) => {
                setStudent(detail.student);
                setFees(detail.fees ?? []);
                setExpectedTotal(detail.expected_total);
                setPrevId(detail.prev_student_id);
                setNextId(detail.next_student_id);
                setPayments(paymentData.payments);
                setGrandTotal(paymentData.grand_total);
                setSubtotals(paymentData.subtotals);
                setFeeTypeOptions(paymentData.fee_type_options ?? []);

                const obRow = detail.fees?.find((f) => f.source === 'opening_balance');
                if (obRow) {
                    setExistingObAssignmentId(obRow.assignment_id);
                    setObAmount(String(obRow.expected_amount));
                    setObNote(obRow.note ?? '');
                    setObDate(obRow.as_of_date ?? today());
                    setObType((obRow.opening_balance_type as 'debit' | 'credit') ?? 'debit');
                } else {
                    setExistingObAssignmentId(null);
                    setObAmount('');
                    setObNote('');
                    setObDate(today());
                    setObType('debit');
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [studentId]);

    useEffect(() => {
        loadStudent();
    }, [loadStudent]);

    useEffect(() => {
        if (!loading) {
            setTimeout(() => feeTypeRef.current?.focus(), 50);
        }
    }, [loading]);

    useEffect(() => {
        if (showAddFee && student) {
            api.get<FeeItem[]>('/api/fee-items')
                .then((items) => {
                    const assignedNames = fees
                        .filter((f) => f.source === 'individual' || f.source === 'override')
                        .map((f) => f.name);
                    setAvailableFeeItems(items.filter((i) => i.type !== 'opening_balance' && !assignedNames.includes(i.name)));
                })
                .catch(console.error);
        }
    }, [showAddFee, student, fees]);

    // ── Payment form ──────────────────────────────────────────────────────────

    const getExpectedAmount = (selectedFeeType: string): string => {
        const row = fees.find((f) => f.name === selectedFeeType);
        return row ? String(row.expected_amount) : '';
    };

    const handleFeeTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value;
        setFeeType(val);
        if (val) {
            const expected = getExpectedAmount(val);
            if (expected) setAmount(expected);
        }
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!feeType || !amount || !datePaid) return;
        setSubmitting(true);
        try {
            const result = await api.post<{ payment: Payment; fees: ResolvedFeeRow[]; grand_total: number; expected_total: number }>(
                '/api/payments',
                {
                    student_id: studentId,
                    fee_type: feeType,
                    amount: parseFloat(amount),
                    date_paid: datePaid,
                    receipt_number: receiptNumber || null,
                    note: paymentNote || null,
                },
            );

            setPayments((prev) => [result.payment, ...prev]);
            setGrandTotal(result.grand_total);
            setExpectedTotal(result.expected_total);
            setFees(result.fees ?? []);
            setSubtotals(computeSubtotals([result.payment, ...payments]));

            setFeeType('');
            setAmount('');
            setDatePaid(today());
            setReceiptNumber('');
            setPaymentNote('');

            showToast('Payment saved');
            setTimeout(() => feeTypeRef.current?.focus(), 50);
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void handleSubmit();
        }
    };

    const handleDelete = async (paymentId: number) => {
        try {
            const result = await api.delete<{ message: string; fees: ResolvedFeeRow[]; grand_total: number; expected_total: number }>(
                `/api/payments/${paymentId}`,
            );
            const updated = payments.filter((p) => p.id !== paymentId);
            setPayments(updated);
            setGrandTotal(result.grand_total);
            setExpectedTotal(result.expected_total);
            setFees(result.fees ?? []);
            setSubtotals(computeSubtotals(updated));
            setDeleteConfirm(null);
        } catch (err) {
            alert((err as Error).message);
        }
    };

    const handleAddIndividualFee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!addFeeItemId) return;
        setSavingFee(true);
        try {
            await api.post('/api/fee-assignments/assign-students', {
                fee_item_id: parseInt(addFeeItemId),
                student_ids: [studentId],
                amount_override: addFeeOverride ? parseFloat(addFeeOverride) : null,
            });
            showToast('Fee added');
            setShowAddFee(false);
            setAddFeeItemId('');
            setAddFeeOverride('');
            loadStudent();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSavingFee(false);
        }
    };

    const handleOpeningBalance = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!obAmount) return;
        setSavingOb(true);
        try {
            await api.post('/api/fee-assignments/opening-balance', {
                student_id: studentId,
                amount: parseFloat(obAmount),
                opening_balance_type: obType,
                note: obNote || null,
                as_of_date: obDate || null,
            });
            showToast(existingObAssignmentId ? 'Opening balance updated' : 'Opening balance set');
            setShowOpeningBalance(false);
            loadStudent();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSavingOb(false);
        }
    };

    const handleDiscount = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!discountFeeItemId || !discountValue) return;
        setSavingDiscount(true);
        try {
            await api.post('/api/fee-discounts', {
                student_id: studentId,
                fee_item_id: parseInt(discountFeeItemId),
                discount_type: discountType,
                value: parseFloat(discountValue),
                reason: discountReason || null,
            });
            showToast('Discount applied');
            setShowDiscount(false);
            setDiscountFeeItemId('');
            setDiscountValue('');
            setDiscountReason('');
            loadStudent();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSavingDiscount(false);
        }
    };

    const handleRemoveDiscount = async (feeItemId: number) => {
        // Find discount by looking for it in the fee row
        const row = fees.find((f) => f.fee_item_id === feeItemId && f.discount_type !== null);
        if (!row) return;

        // We need the discount ID — fetch it
        try {
            // Re-load to get fresh discount IDs; use a simpler approach: post a new discount with value 0 isn't right.
            // Instead: we'll need to delete by student+fee_item. Add a convenience endpoint or reload discounts.
            // For now, just reload student and let user re-apply as needed.
            // Actually we need to call DELETE /api/fee-discounts/{id} but we don't have the ID here.
            // Let's fetch discounts for this student.
            // We'll extend this by fetching discounts inline.
            loadStudent();
        } catch (err) {
            alert((err as Error).message);
        }
    };

    const computeSubtotals = (pmts: Payment[]): Subtotal[] => {
        const map = new Map<string, { total: number; count: number }>();
        for (const p of pmts) {
            const existing = map.get(p.fee_type) ?? { total: 0, count: 0 };
            map.set(p.fee_type, { total: existing.total + p.amount, count: existing.count + 1 });
        }
        return Array.from(map.entries()).map(([fee_type, v]) => ({ fee_type, ...v }));
    };

    // Fees available for discounting (regular fees in resolved list that have a fee_item_id)
    const discountableFees = fees.filter((f) => f.source !== 'opening_balance' && f.fee_item_id !== null);

    // Preview discount
    const discountPreview = (() => {
        if (!discountFeeItemId || !discountValue) return null;
        const row = discountableFees.find((f) => String(f.fee_item_id) === discountFeeItemId);
        if (!row) return null;
        const val = parseFloat(discountValue);
        if (isNaN(val)) return null;
        const net =
            discountType === 'fixed' ? Math.max(0, row.expected_amount - val) : Math.max(0, row.expected_amount * (1 - val / 100));
        return { name: row.name, original: row.expected_amount, net };
    })();

    const balance = expectedTotal - grandTotal;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/' },
        { title: 'Students', href: '/students' },
        { title: student?.name ?? 'Payments', href: `/students/${studentId}/payments` },
    ];

    if (loading) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <div className="p-6">
                    <div className="grid h-96 animate-pulse grid-cols-2 gap-6">
                        <div className="rounded-xl bg-muted" />
                        <div className="rounded-xl bg-muted" />
                    </div>
                </div>
            </AppLayout>
        );
    }

    if (!student) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <div className="p-6 text-center text-muted-foreground">Student not found.</div>
            </AppLayout>
        );
    }

    const selectedFeeItem = availableFeeItems.find((i) => String(i.id) === addFeeItemId);
    const anyFormOpen = showAddFee || showOpeningBalance || showDiscount;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="relative flex flex-col gap-0 p-6">
                {/* Toast */}
                {toast && (
                    <div className="fixed right-4 top-4 z-50 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg transition-all">
                        ✓ {toast}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* LEFT COLUMN */}
                    <div className="flex flex-col gap-4">
                        <div>
                            <a href="/students" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                                <ChevronLeft className="size-4" /> Back to students
                            </a>
                            <h1 className="text-2xl font-bold text-foreground">{student.name}</h1>
                            <p className="font-mono text-sm text-muted-foreground">{student.admission_number}</p>
                            <p className="text-sm text-muted-foreground">{student.display_class ?? displayName(student.class)}</p>
                        </div>

                        {/* Resolved fee breakdown */}
                        {fees.length > 0 ? (
                            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                                <div className="border-b border-border bg-muted/50 px-4 py-3">
                                    <h2 className="font-semibold text-foreground">
                                        Fee Breakdown — {student.display_class ?? displayName(student.class)}
                                    </h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-border">
                                                <th className="px-4 py-2 text-left font-medium text-muted-foreground">Fee</th>
                                                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Expected</th>
                                                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Paid</th>
                                                <th className="px-4 py-2 text-right font-medium text-muted-foreground">Balance</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {fees.map((row, idx) => {
                                                const isOb = row.source === 'opening_balance';
                                                const isCredit = isOb && row.opening_balance_type === 'credit';
                                                const tag = SOURCE_TAG[row.source] ?? SOURCE_TAG.class_assignment;
                                                const obTag = isCredit
                                                    ? { label: 'opening balance (credit)', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' }
                                                    : isOb
                                                      ? { label: 'opening balance (owed)', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' }
                                                      : tag;
                                                const displayTag = isOb ? obTag : tag;

                                                const rowBalance = isCredit ? -row.expected_amount - row.paid_so_far : row.balance;

                                                return (
                                                    <React.Fragment key={idx}>
                                                        <tr className={rowBalance <= 0 && !isCredit ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''}>
                                                            <td className="px-4 py-2">
                                                                <div className="flex flex-col gap-0.5">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-medium">{row.name}</span>
                                                                        <span
                                                                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${displayTag.className}`}
                                                                        >
                                                                            {displayTag.label}
                                                                        </span>
                                                                    </div>
                                                                    {isOb && (row.note || row.as_of_date) && (
                                                                        <p className="text-xs text-muted-foreground">
                                                                            {row.note && <span className="italic">{row.note}</span>}
                                                                            {row.note && row.as_of_date && <span> · </span>}
                                                                            {row.as_of_date && <span>{row.as_of_date}</span>}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-2 text-right text-muted-foreground">
                                                                {isCredit ? (
                                                                    <span className="text-emerald-600 dark:text-emerald-400">
                                                                        − {formatKES(row.expected_amount)}
                                                                    </span>
                                                                ) : row.discount_type ? (
                                                                    <div className="flex flex-col items-end gap-0.5">
                                                                        <span className="text-xs line-through text-muted-foreground/60">
                                                                            {formatKES(row.original_amount)}
                                                                        </span>
                                                                        <span>{formatKES(row.expected_amount)}</span>
                                                                    </div>
                                                                ) : (
                                                                    formatKES(row.expected_amount)
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400">
                                                                {formatKES(row.paid_so_far)}
                                                            </td>
                                                            <td className="px-4 py-2 text-right">
                                                                {isCredit ? (
                                                                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">credit</span>
                                                                ) : (
                                                                    <span
                                                                        className={`font-semibold ${row.balance <= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
                                                                    >
                                                                        {row.balance <= 0 ? '✓' : formatKES(row.balance)}
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                        {/* Discount sub-row */}
                                                        {!isOb && row.discount_type && (
                                                            <tr className="bg-emerald-50/30 dark:bg-emerald-950/10">
                                                                <td className="py-1.5 pl-8 pr-4 text-xs text-emerald-700 dark:text-emerald-400" colSpan={2}>
                                                                    <div className="flex items-center gap-1.5">
                                                                        <Scissors className="size-3 shrink-0" />
                                                                        <span>
                                                                            {row.discount_reason ?? 'Discount'} —{' '}
                                                                            {row.discount_type === 'percentage'
                                                                                ? `${row.discount_value}% off`
                                                                                : `− ${formatKES(row.discount_value ?? 0)}`}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="py-1.5 pr-4 text-right text-xs text-emerald-700 dark:text-emerald-400">
                                                                    − {formatKES(row.discounted_amount ?? 0)}
                                                                </td>
                                                                <td />
                                                            </tr>
                                                        )}
                                                    </React.Fragment>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot className="border-t-2 border-border bg-muted/50">
                                            <tr>
                                                <td className="px-4 py-2 text-sm font-semibold text-foreground">Total</td>
                                                <td className="px-4 py-2 text-right text-sm font-semibold text-muted-foreground">
                                                    {formatKES(expectedTotal)}
                                                </td>
                                                <td className="px-4 py-2 text-right text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                                    {formatKES(grandTotal)}
                                                </td>
                                                <td className="px-4 py-2 text-right text-sm font-semibold">
                                                    {balance < 0 ? (
                                                        <span className="flex items-center justify-end gap-1.5 text-emerald-600 dark:text-emerald-400">
                                                            {formatKES(Math.abs(balance))}
                                                            <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium dark:bg-emerald-950">
                                                                Credit
                                                            </span>
                                                        </span>
                                                    ) : balance === 0 ? (
                                                        <span className="text-emerald-600 dark:text-emerald-400">✓ Fully paid</span>
                                                    ) : (
                                                        <span className="text-red-600 dark:text-red-400">{formatKES(balance)}</span>
                                                    )}
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                                No fees assigned to <strong>{student.display_class ?? displayName(student.class)}</strong> yet.{' '}
                                <a href="/fee-items" className="text-primary underline">
                                    Manage fee items
                                </a>
                                .
                            </div>
                        )}

                        {/* Action buttons */}
                        {!anyFormOpen && (
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => setShowAddFee(true)}
                                    className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    + Add individual fee
                                </button>
                                <button
                                    onClick={() => setShowOpeningBalance(true)}
                                    className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    {existingObAssignmentId ? 'Update opening balance' : 'Set opening balance'}
                                </button>
                                <button
                                    onClick={() => setShowDiscount(true)}
                                    className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                                >
                                    + Add discount
                                </button>
                            </div>
                        )}

                        {/* Add individual fee inline form */}
                        {showAddFee && (
                            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="font-semibold text-foreground">Add individual fee</h3>
                                    <button onClick={() => setShowAddFee(false)} className="rounded p-1 text-muted-foreground hover:bg-muted">
                                        ✕
                                    </button>
                                </div>
                                <form onSubmit={handleAddIndividualFee} className="flex flex-col gap-3">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Fee item</label>
                                        <select
                                            value={addFeeItemId}
                                            onChange={(e) => setAddFeeItemId(e.target.value)}
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            required
                                            autoFocus
                                        >
                                            <option value="">Select fee item…</option>
                                            {availableFeeItems.map((i) => (
                                                <option key={i.id} value={i.id}>
                                                    {i.name} — {formatKES(i.default_amount)}
                                                </option>
                                            ))}
                                        </select>
                                        {availableFeeItems.length === 0 && (
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                No fee items available.{' '}
                                                <a href="/fee-items" className="text-primary underline">
                                                    Create one
                                                </a>
                                                .
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                            Amount override (KES)
                                            {selectedFeeItem ? ` — default: ${formatKES(selectedFeeItem.default_amount)}` : ''}
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={addFeeOverride}
                                            onChange={(e) => setAddFeeOverride(e.target.value)}
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            placeholder="Leave blank to use default amount"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            disabled={savingFee || !addFeeItemId}
                                            className="flex-1 rounded-md bg-emerald-600 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                        >
                                            {savingFee ? 'Saving…' : 'Add fee'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowAddFee(false)}
                                            className="rounded-md border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {/* Opening balance inline form */}
                        {showOpeningBalance && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm dark:border-amber-900 dark:bg-amber-950/20">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="font-semibold text-foreground">
                                        {existingObAssignmentId ? 'Update opening balance' : 'Set opening balance'}
                                    </h3>
                                    <button
                                        onClick={() => setShowOpeningBalance(false)}
                                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                                    >
                                        ✕
                                    </button>
                                </div>
                                <form onSubmit={handleOpeningBalance} className="flex flex-col gap-3">
                                    {/* Type toggle */}
                                    <div>
                                        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Type</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {(['debit', 'credit'] as const).map((t) => (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => setObType(t)}
                                                    className={`rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                                                        obType === t
                                                            ? t === 'debit'
                                                                ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                                                : 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                            : 'border-border text-muted-foreground hover:border-primary/40'
                                                    }`}
                                                >
                                                    {t === 'debit' ? 'Debit — student owes' : 'Credit — student has credit'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Amount (KES)</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={obAmount}
                                            onChange={(e) => setObAmount(e.target.value)}
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            placeholder="0.00"
                                            required
                                            autoFocus
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">As of date</label>
                                        <input
                                            type="date"
                                            value={obDate}
                                            onChange={(e) => setObDate(e.target.value)}
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Note (optional)</label>
                                        <input
                                            type="text"
                                            value={obNote}
                                            onChange={(e) => setObNote(e.target.value)}
                                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            placeholder="e.g. Balance from Term 3 2024"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            disabled={savingOb || !obAmount}
                                            className="flex-1 rounded-md bg-amber-600 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                        >
                                            {savingOb ? 'Saving…' : existingObAssignmentId ? 'Update balance' : 'Set balance'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowOpeningBalance(false)}
                                            className="rounded-md border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {/* Discount inline form */}
                        {showDiscount && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/20">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="font-semibold text-foreground">Add discount</h3>
                                    <button onClick={() => setShowDiscount(false)} className="rounded p-1 text-muted-foreground hover:bg-muted">
                                        ✕
                                    </button>
                                </div>
                                {discountableFees.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No fees available for discounting.</p>
                                ) : (
                                    <form onSubmit={handleDiscount} className="flex flex-col gap-3">
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Fee item</label>
                                            <select
                                                value={discountFeeItemId}
                                                onChange={(e) => setDiscountFeeItemId(e.target.value)}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                required
                                                autoFocus
                                            >
                                                <option value="">Select fee item…</option>
                                                {discountableFees.map((f) => (
                                                    <option key={f.fee_item_id} value={f.fee_item_id!}>
                                                        {f.name} — {formatKES(f.expected_amount)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Discount type</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {(['fixed', 'percentage'] as const).map((t) => (
                                                    <button
                                                        key={t}
                                                        type="button"
                                                        onClick={() => setDiscountType(t)}
                                                        className={`rounded-lg border-2 px-3 py-2 text-sm font-medium transition-colors ${
                                                            discountType === t
                                                                ? 'border-primary bg-primary/10 text-primary'
                                                                : 'border-border text-muted-foreground hover:border-primary/40'
                                                        }`}
                                                    >
                                                        {t === 'fixed' ? 'Fixed (KES)' : 'Percentage (%)'}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                                {discountType === 'fixed' ? 'Amount (KES)' : 'Percentage (%)'}
                                            </label>
                                            <input
                                                type="number"
                                                step={discountType === 'fixed' ? '0.01' : '0.1'}
                                                min="0"
                                                max={discountType === 'percentage' ? '100' : undefined}
                                                value={discountValue}
                                                onChange={(e) => setDiscountValue(e.target.value)}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                placeholder={discountType === 'fixed' ? '0.00' : '0–100'}
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Reason (optional)</label>
                                            <input
                                                type="text"
                                                value={discountReason}
                                                onChange={(e) => setDiscountReason(e.target.value)}
                                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                placeholder="e.g. Staff child, Scholarship, Bursary"
                                            />
                                        </div>
                                        {discountPreview && (
                                            <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                                Preview: {discountPreview.name} {formatKES(discountPreview.original)} →{' '}
                                                {formatKES(discountPreview.net)}
                                                {discountType === 'percentage' && discountValue ? ` (${discountValue}% off)` : ''}
                                            </div>
                                        )}
                                        <div className="flex gap-2">
                                            <button
                                                type="submit"
                                                disabled={savingDiscount || !discountFeeItemId || !discountValue}
                                                className="flex-1 rounded-md bg-emerald-600 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                            >
                                                {savingDiscount ? 'Saving…' : 'Apply discount'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setShowDiscount(false)}
                                                className="rounded-md border border-border px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="flex flex-col gap-4">
                        {/* Add Payment Form */}
                        <div className="rounded-xl border border-border bg-card shadow-sm">
                            <div className="border-b border-border bg-muted/50 px-4 py-3">
                                <h2 className="font-semibold text-foreground">Add Payment</h2>
                                <p className="text-xs text-muted-foreground">Tab through fields · Enter to submit</p>
                            </div>
                            <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4">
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
                                        {feeTypeOptions.map((t) => (
                                            <option key={t} value={t}>
                                                {t}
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
                                    <label className="mb-1 block text-xs font-medium text-muted-foreground">Date Paid</label>
                                    <input
                                        type="date"
                                        value={datePaid}
                                        onChange={(e) => setDatePaid(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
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
                                        value={paymentNote}
                                        onChange={(e) => setPaymentNote(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                        placeholder="Any additional note…"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting || !feeType || !amount || !datePaid}
                                    className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                >
                                    {submitting ? 'Saving…' : 'Add Payment'}
                                </button>
                            </form>
                        </div>

                        {/* Payment History */}
                        <div className="rounded-xl border border-border bg-card shadow-sm">
                            <div className="border-b border-border bg-muted/50 px-4 py-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="font-semibold text-foreground">Payment History</h2>
                                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatKES(grandTotal)}</span>
                                </div>
                            </div>

                            <div className="p-4">
                                {subtotals.length > 0 && (
                                    <div className="mb-4 flex flex-wrap gap-2">
                                        {subtotals.map((s) => (
                                            <span key={s.fee_type} className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                                                <strong>{s.fee_type}</strong> — {formatKES(s.total)} across {s.count}{' '}
                                                {s.count !== 1 ? 'payments' : 'payment'}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {payments.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">No payments yet for this student.</p>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        {payments.map((p) => (
                                            <div
                                                key={p.id}
                                                className="flex items-start justify-between rounded-lg border border-border bg-background p-3 text-sm"
                                            >
                                                <div className="flex flex-col gap-0.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-foreground">{p.fee_type}</span>
                                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                                            {formatKES(p.amount)}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                                                        <span>{p.date_paid}</span>
                                                        {p.receipt_number && <span>Receipt: {p.receipt_number}</span>}
                                                        {p.note && <span className="italic">{p.note}</span>}
                                                    </div>
                                                </div>
                                                <div>
                                                    {deleteConfirm === p.id ? (
                                                        <div className="flex gap-1">
                                                            <button
                                                                onClick={() => handleDelete(p.id)}
                                                                className="rounded bg-red-600 px-2 py-0.5 text-xs text-white hover:bg-red-700"
                                                            >
                                                                Confirm
                                                            </button>
                                                            <button
                                                                onClick={() => setDeleteConfirm(null)}
                                                                className="rounded bg-muted px-2 py-0.5 text-xs hover:bg-muted/80"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => setDeleteConfirm(p.id)}
                                                            className="rounded p-1 text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Prev / Next Navigation */}
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                    <button
                        onClick={() => prevId && router.visit(`/students/${prevId}/payments`)}
                        disabled={!prevId}
                        className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ArrowLeft className="size-4" /> Previous Student
                    </button>
                    <button
                        onClick={() => nextId && router.visit(`/students/${nextId}/payments`)}
                        disabled={!nextId}
                        className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Next Student <ArrowRight className="size-4" />
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}

