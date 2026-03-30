import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useClasses } from '@/contexts/ClassesContext';
import { api } from '@/lib/api';
import { formatKES } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface FeeItem {
    id: number;
    name: string;
    default_amount: number;
    category: string;
    type: 'standard' | 'adhoc';
    term: string | null;
    year: number;
    is_system: boolean;
    assignment_count: number;
    assigned_classes: string[];
    individual_count: number;
}

interface Student {
    id: number;
    name: string;
    admission_number: string;
    class: string;
}

const CATEGORIES = ['Tuition', 'Transport', 'Meals', 'Uniform', 'Trips & Events', 'Other'];
const TERMS = ['Term 1', 'Term 2', 'Term 3'];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - 1 + i);

const defaultForm = { name: '', category: '', type: 'standard' as 'standard' | 'adhoc', default_amount: '', term: 'Term 1', year: String(CURRENT_YEAR) };

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'Fee Items', href: '/fee-items' },
];

function AssignedToSummary({ item }: { item: FeeItem }) {
    const { displayName } = useClasses();
    const rawClasses = item.assigned_classes ?? [];
    const indCount = item.individual_count ?? 0;

    if (rawClasses.length === 0 && indCount === 0) return <span>—</span>;

    const classLabels = rawClasses.map((c) => displayName(c)).join(', ');

    if (rawClasses.length > 0 && indCount === 0) return <span>{classLabels}</span>;
    if (rawClasses.length === 0 && indCount > 0) return <span>{indCount} student{indCount !== 1 ? 's' : ''}</span>;
    return <span>{classLabels} + {indCount} student{indCount !== 1 ? 's' : ''}</span>;
}

// ─── Create / Edit Sheet ─────────────────────────────────────────────────────

interface CreateEditSheetProps {
    item: FeeItem | null;
    onClose: () => void;
    onSaved: (item: FeeItem, isNew: boolean) => void;
    onAssignNow?: (item: FeeItem, scope: 'class' | 'students') => void;
}

function CreateEditSheet({ item, onClose, onSaved, onAssignNow }: CreateEditSheetProps) {
    const isNew = !item;
    const [form, setForm] = useState(
        item
            ? {
                  name: item.name,
                  category: item.category,
                  type: item.type,
                  default_amount: String(item.default_amount),
                  term: item.term ?? 'Term 1',
                  year: String(item.year),
              }
            : defaultForm,
    );
    const [saving, setSaving] = useState(false);
    const [savedItem, setSavedItem] = useState<FeeItem | null>(null);

    const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setForm((f) => ({ ...f, [key]: e.target.value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                category: form.category,
                type: form.type,
                default_amount: parseFloat(form.default_amount),
                term: form.type === 'adhoc' ? null : form.term,
                year: parseInt(form.year),
            };

            if (isNew) {
                const created = await api.post<FeeItem>('/api/fee-items', payload);
                setSavedItem(created);
                onSaved(created, true);
            } else {
                const updated = await api.put<FeeItem>(`/api/fee-items/${item.id}`, payload);
                onSaved(updated, false);
                onClose();
            }
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSaving(false);
        }
    };

    if (savedItem) {
        return (
            <div className="flex h-full flex-col">
                <SheetHeader title="Fee item created" onClose={onClose} />
                <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
                    <div className="flex size-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
                        <Check className="size-7 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                        <p className="text-lg font-semibold text-foreground">{savedItem.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {savedItem.category} · {savedItem.type === 'adhoc' ? 'Ad-hoc' : savedItem.term} · {formatKES(savedItem.default_amount)}
                        </p>
                    </div>
                    <p className="font-medium text-foreground">Assign this fee now?</p>
                    <div className="flex w-full flex-col gap-3">
                        <AssignPromptButton
                            label="Assign to a class"
                            desc="All students in a class get this fee"
                            onClick={() => onAssignNow?.(savedItem, 'class')}
                        />
                        <AssignPromptButton
                            label="Assign to specific students"
                            desc="Pick individual students across any class"
                            onClick={() => onAssignNow?.(savedItem, 'students')}
                        />
                        <button onClick={onClose} className="rounded-md border border-border px-4 py-2.5 text-sm text-muted-foreground hover:bg-muted">
                            Skip for now
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            <SheetHeader title={isNew ? 'Create fee item' : 'Edit fee item'} onClose={onClose} />
            <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5 overflow-y-auto p-6">
                <Field label="Name">
                    <input
                        type="text"
                        value={form.name}
                        onChange={set('name')}
                        disabled={item?.is_system}
                        className="input"
                        placeholder="e.g. Tuition Term 1, Nairobi Museum Trip"
                        required
                    />
                </Field>

                <Field label="Category">
                    <select value={form.category} onChange={set('category')} className="input" required>
                        <option value="">Select category…</option>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </Field>

                <Field label="Type">
                    <div className="grid grid-cols-2 gap-2">
                        {(['standard', 'adhoc'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, type: t }))}
                                className={`rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                                    form.type === t
                                        ? 'border-primary bg-primary/10 text-primary'
                                        : 'border-border text-muted-foreground hover:border-primary/40'
                                }`}
                            >
                                {t === 'standard' ? 'Standard' : 'Ad-hoc'}
                            </button>
                        ))}
                    </div>
                    {form.type === 'adhoc' && (
                        <p className="mt-1.5 text-xs text-muted-foreground">One-time fee (e.g. a trip or event). No term required.</p>
                    )}
                </Field>

                <Field label="Default Amount (KES)">
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.default_amount}
                        onChange={set('default_amount')}
                        className="input"
                        placeholder="0.00"
                        required
                    />
                </Field>

                {form.type === 'standard' && (
                    <Field label="Term">
                        <select value={form.term} onChange={set('term')} className="input">
                            {TERMS.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </Field>
                )}

                <Field label="Year">
                    <select value={form.year} onChange={set('year')} className="input">
                        {YEARS.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </Field>

                <div className="mt-auto">
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : isNew ? 'Create fee item' : 'Save changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}

function AssignPromptButton({ label, desc, onClick }: { label: string; desc: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="flex items-start gap-3 rounded-lg border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary/5"
        >
            <div>
                <p className="font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
        </button>
    );
}

// ─── Assign Sheet ─────────────────────────────────────────────────────────────

interface AssignSheetProps {
    item: FeeItem | null;
    initialScope?: 'class' | 'students' | null;
    classes: string[];
    onClose: () => void;
    onAssigned: () => void;
}

function AssignSheet({ item, initialScope, classes, onClose, onAssigned }: AssignSheetProps) {
    const { displayName, classes: classRecords } = useClasses();
    const [scope, setScope] = useState<'class' | 'students' | null>(initialScope ?? null);
    const [selectedClasses, setSelectedClasses] = useState<Set<string>>(new Set());
    const [amountOverride, setAmountOverride] = useState('');
    const [assigning, setAssigning] = useState(false);
    const [toast, setToast] = useState('');

    // For student picker
    const [students, setStudents] = useState<Student[]>([]);
    const [studentSearch, setStudentSearch] = useState('');
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [loadingStudents, setLoadingStudents] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (scope === 'students') {
            setLoadingStudents(true);
            api.get<Student[]>('/api/students')
                .then(setStudents)
                .catch(console.error)
                .finally(() => setLoadingStudents(false));
            setTimeout(() => searchRef.current?.focus(), 50);
        }
    }, [scope]);

    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(''), 2500);
    };

    const filteredStudents = students.filter((s) => {
        const q = studentSearch.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.admission_number.toLowerCase().includes(q) || s.class.toLowerCase().includes(q);
    });

    // Compute total students in selected classes
    const selectedStudentCount = classRecords
        .filter((c) => selectedClasses.has(c.name))
        .reduce((sum, c) => sum + (c.student_count ?? 0), 0);

    const toggleClass = (name: string) => {
        setSelectedClasses((prev) => {
            const next = new Set(prev);
            if (next.has(name)) {
                next.delete(name);
            } else {
                next.add(name);
            }
            return next;
        });
    };

    const handleAssignClasses = async () => {
        if (!item || selectedClasses.size === 0) return;
        setAssigning(true);
        try {
            const res = await api.post<{ student_count: number; class_count: number }>('/api/fee-assignments/assign-class', {
                fee_item_id: item.id,
                classes: Array.from(selectedClasses),
                amount_override: amountOverride ? parseFloat(amountOverride) : null,
            });
            showToast(`Assigned to ${res.student_count} students across ${res.class_count} classes`);
            setSelectedClasses(new Set());
            setAmountOverride('');
            onAssigned();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setAssigning(false);
        }
    };

    const handleAssignStudents = async () => {
        if (!item || selected.size === 0) return;
        setAssigning(true);
        try {
            await api.post('/api/fee-assignments/assign-students', {
                fee_item_id: item.id,
                student_ids: Array.from(selected),
                amount_override: amountOverride ? parseFloat(amountOverride) : null,
            });
            showToast(`Assigned to ${selected.size} student${selected.size !== 1 ? 's' : ''}`);
            setSelected(new Set());
            setAmountOverride('');
            setStudentSearch('');
            onAssigned();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setAssigning(false);
        }
    };

    const toggle = (id: number) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });

    if (!item) return null;

    return (
        <div className="flex h-full flex-col">
            {toast && (
                <div className="fixed right-4 top-4 z-50 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
                    ✓ {toast}
                </div>
            )}

            <SheetHeader
                title={`Assign: ${item.name}`}
                subtitle={`${formatKES(item.default_amount)} default`}
                onClose={onClose}
                onBack={scope ? () => setScope(null) : undefined}
            />

            {/* Step 1: Choose scope */}
            {!scope && (
                <div className="flex flex-1 flex-col gap-4 p-6">
                    <p className="text-sm text-muted-foreground">How do you want to assign this fee?</p>
                    <ScopeCard
                        title="Entire class"
                        desc="Select one or more classes — all students in those classes get this fee."
                        onClick={() => setScope('class')}
                    />
                    <ScopeCard
                        title="Specific students"
                        desc="Pick individual students from any class. Best for transport, trips, overrides."
                        onClick={() => setScope('students')}
                    />
                </div>
            )}

            {/* Step 2a: Multi-class checklist */}
            {scope === 'class' && (
                <div className="flex flex-1 flex-col overflow-hidden">
                    <div className="flex items-center justify-between px-6 pt-4">
                        <span className="text-sm font-medium text-foreground">
                            {selectedClasses.size > 0 ? (
                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                    {selectedClasses.size} {selectedClasses.size === 1 ? 'class' : 'classes'} selected
                                    {selectedStudentCount > 0 && ` (${selectedStudentCount} students)`}
                                </span>
                            ) : (
                                <span className="text-xs text-muted-foreground">Select classes below</span>
                            )}
                        </span>
                        <div className="flex gap-2 text-xs">
                            <button onClick={() => setSelectedClasses(new Set(classes))} className="text-primary hover:underline">
                                Select all
                            </button>
                            <span className="text-muted-foreground">·</span>
                            <button onClick={() => setSelectedClasses(new Set())} className="text-muted-foreground hover:underline">
                                Clear
                            </button>
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
                        <div className="flex flex-col divide-y divide-border">
                            {classes.map((cls) => {
                                const rec = classRecords.find((c) => c.name === cls);
                                const count = rec?.student_count ?? 0;
                                return (
                                    <label key={cls} className="flex cursor-pointer items-center gap-3 py-2.5 hover:bg-muted/30">
                                        <input
                                            type="checkbox"
                                            checked={selectedClasses.has(cls)}
                                            onChange={() => toggleClass(cls)}
                                            className="size-4 rounded border-input accent-primary"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-foreground">{displayName(cls)}</p>
                                            {count > 0 && (
                                                <p className="text-xs text-muted-foreground">
                                                    {count} student{count !== 1 ? 's' : ''}
                                                </p>
                                            )}
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border px-6 py-4">
                        <Field label="Amount override (optional)">
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={amountOverride}
                                onChange={(e) => setAmountOverride(e.target.value)}
                                className="input"
                                placeholder={`Leave blank to use default ${formatKES(item.default_amount)}`}
                            />
                        </Field>
                        <button
                            onClick={handleAssignClasses}
                            disabled={assigning || selectedClasses.size === 0}
                            className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                            {assigning
                                ? 'Assigning…'
                                : selectedClasses.size > 0
                                  ? `Assign to ${selectedClasses.size} ${selectedClasses.size === 1 ? 'class' : 'classes'}`
                                  : 'Select classes above'}
                        </button>
                    </div>
                </div>
            )}

            {/* Step 2b: Assign to specific students */}
            {scope === 'students' && (
                <div className="flex flex-1 flex-col overflow-hidden">
                    <div className="flex flex-col gap-3 px-6 pt-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                ref={searchRef}
                                type="text"
                                placeholder="Search name, admission no, class…"
                                value={studentSearch}
                                onChange={(e) => setStudentSearch(e.target.value)}
                                className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-foreground">
                                {selected.size > 0 ? (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{selected.size} selected</span>
                                ) : (
                                    <span className="text-xs text-muted-foreground">Tick students to assign</span>
                                )}
                            </span>
                            <div className="flex gap-2 text-xs">
                                <button onClick={() => setSelected(new Set(filteredStudents.map((s) => s.id)))} className="text-primary hover:underline">
                                    Select all
                                </button>
                                <span className="text-muted-foreground">·</span>
                                <button onClick={() => setSelected(new Set())} className="text-muted-foreground hover:underline">
                                    Clear
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-2">
                        {loadingStudents ? (
                            <div className="py-8 text-center text-sm text-muted-foreground">Loading students…</div>
                        ) : filteredStudents.length === 0 ? (
                            <div className="py-8 text-center text-sm text-muted-foreground">No students match your search.</div>
                        ) : (
                            <div className="flex flex-col divide-y divide-border">
                                {filteredStudents.map((s) => (
                                    <label key={s.id} className="flex cursor-pointer items-center gap-3 py-2.5 hover:bg-muted/30">
                                        <input
                                            type="checkbox"
                                            checked={selected.has(s.id)}
                                            onChange={() => toggle(s.id)}
                                            className="size-4 rounded border-input accent-primary"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="truncate text-sm font-medium text-foreground">{s.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {displayName(s.class)} · <span className="font-mono">{s.admission_number}</span>
                                            </p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border px-6 py-4">
                        <Field label="Amount override (optional)">
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={amountOverride}
                                onChange={(e) => setAmountOverride(e.target.value)}
                                className="input"
                                placeholder={`Leave blank to use default ${formatKES(item.default_amount)}`}
                            />
                        </Field>
                        <button
                            onClick={handleAssignStudents}
                            disabled={assigning || selected.size === 0}
                            className="w-full rounded-md bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                            {assigning ? 'Assigning…' : `Assign to ${selected.size} student${selected.size !== 1 ? 's' : ''}`}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function ScopeCard({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="flex items-start gap-3 rounded-xl border-2 border-border bg-background p-5 text-left transition-colors hover:border-primary/60 hover:bg-primary/5"
        >
            <div>
                <p className="font-semibold text-foreground">{title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
            </div>
        </button>
    );
}

// ─── Shared Sheet primitives ──────────────────────────────────────────────────

function SheetHeader({
    title,
    subtitle,
    onClose,
    onBack,
}: {
    title: string;
    subtitle?: string;
    onClose: () => void;
    onBack?: () => void;
}) {
    return (
        <div className="flex items-start justify-between border-b border-border px-6 py-4">
            <div className="flex items-center gap-3">
                {onBack && (
                    <button onClick={onBack} className="rounded p-1 text-muted-foreground hover:bg-muted">
                        <X className="size-4 rotate-180" />
                    </button>
                )}
                <div>
                    <p className="font-semibold text-foreground">{title}</p>
                    {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
                </div>
            </div>
            <button onClick={onClose} className="rounded p-1 text-muted-foreground hover:bg-muted">
                <X className="size-4" />
            </button>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">{label}</label>
            {children}
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function FeeItemsIndex() {
    const { classes: classRecords, displayName } = useClasses();
    const classes = classRecords.map((c) => c.name);
    const [items, setItems] = useState<FeeItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

    const [showCreateEdit, setShowCreateEdit] = useState(false);
    const [editItem, setEditItem] = useState<FeeItem | null>(null);
    const [showAssign, setShowAssign] = useState(false);
    const [assignItem, setAssignItem] = useState<FeeItem | null>(null);
    const [assignInitialScope, setAssignInitialScope] = useState<'class' | 'students' | null>(null);

    const fetchItems = useCallback(() => {
        setLoading(true);
        const params = new URLSearchParams();
        if (categoryFilter) params.set('category', categoryFilter);
        if (typeFilter) params.set('type', typeFilter);
        api.get<FeeItem[]>(`/api/fee-items?${params}`)
            .then(setItems)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [categoryFilter, typeFilter]);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const handleDelete = async (id: number) => {
        try {
            await api.delete(`/api/fee-items/${id}`);
            setItems((prev) => prev.filter((i) => i.id !== id));
            setDeleteConfirm(null);
        } catch (err) {
            alert((err as Error).message);
        }
    };

    const openCreate = () => {
        setEditItem(null);
        setShowCreateEdit(true);
    };

    const openEdit = (item: FeeItem) => {
        setEditItem(item);
        setShowCreateEdit(true);
    };

    const openAssign = (item: FeeItem, scope?: 'class' | 'students') => {
        setAssignItem(item);
        setAssignInitialScope(scope ?? null);
        setShowAssign(true);
    };

    const handleSaved = (item: FeeItem, isNew: boolean) => {
        fetchItems();
        if (!isNew) return;
        // After creating, stay in create sheet to show the "Assign now?" prompt.
        // The prompt's buttons will trigger the assign sheet.
    };

    const handleAssignFromPrompt = (item: FeeItem, scope: 'class' | 'students') => {
        setShowCreateEdit(false);
        openAssign(item, scope);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Fee Items</h1>
                        <p className="text-sm text-muted-foreground">Master catalogue of fees. Assign to classes or individual students.</p>
                    </div>
                    <button
                        onClick={openCreate}
                        className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                    >
                        <Plus className="size-4" /> Create fee item
                    </button>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-3">
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All categories</option>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All types</option>
                        <option value="standard">Standard</option>
                        <option value="adhoc">Ad-hoc</option>
                    </select>
                </div>

                {/* Table */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-border bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Category</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Default Amount</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Term</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Year</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Assigned To</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <tr key={i}>
                                            {Array.from({ length: 8 }).map((__, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : items.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                                            No fee items yet. Click <strong>Create fee item</strong> to get started.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item) => (
                                        <tr key={item.id} className="transition-colors hover:bg-muted/30">
                                            <td className="px-4 py-3 font-medium text-foreground">{item.name}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                                        item.type === 'adhoc'
                                                            ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                                                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                                    }`}
                                                >
                                                    {item.type === 'adhoc' ? 'Ad-hoc' : 'Standard'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium text-emerald-700 dark:text-emerald-400">
                                                {formatKES(item.default_amount)}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.term ?? '—'}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.year}</td>
                                            <td className="px-4 py-3 text-sm text-muted-foreground"><AssignedToSummary item={item} /></td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        onClick={() => openEdit(item)}
                                                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-950"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => openAssign(item)}
                                                        className="rounded px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                                                        title="Assign"
                                                    >
                                                        Assign
                                                    </button>
                                                    {!item.is_system && (
                                                        <>
                                                            {deleteConfirm === item.id ? (
                                                                <div className="flex gap-1">
                                                                    <button
                                                                        onClick={() => handleDelete(item.id)}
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
                                                                    onClick={() => setDeleteConfirm(item.id)}
                                                                    className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950"
                                                                    title="Delete"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </button>
                                                            )}
                                                        </>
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

            {/* Create / Edit slide-in panel */}
            {showCreateEdit && (
                <SlidePanel>
                    <CreateEditSheet
                        item={editItem}
                        onClose={() => {
                            setShowCreateEdit(false);
                            setEditItem(null);
                        }}
                        onSaved={(savedItem, isNew) => {
                            handleSaved(savedItem, isNew);
                        }}
                        onAssignNow={(savedItem, scope) => {
                            setShowCreateEdit(false);
                            setEditItem(null);
                            handleAssignFromPrompt(savedItem, scope);
                        }}
                    />
                </SlidePanel>
            )}

            {/* Assign slide-in panel */}
            {showAssign && assignItem && (
                <SlidePanel>
                    <AssignSheet
                        item={assignItem}
                        initialScope={assignInitialScope}
                        classes={classes}
                        onClose={() => {
                            setShowAssign(false);
                            setAssignItem(null);
                        }}
                        onAssigned={fetchItems}
                    />
                </SlidePanel>
            )}
        </AppLayout>
    );
}

function SlidePanel({ children }: { children: React.ReactNode }) {
    return (
        <>
            <div className="fixed inset-0 z-40 bg-black/40" />
            <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-hidden border-l border-border bg-background shadow-2xl">
                {children}
            </div>
        </>
    );
}
