import { Download } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useClasses } from '@/contexts/ClassesContext';
import { api } from '@/lib/api';
import { formatKES } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface SummaryRow {
    id: number;
    name: string;
    admission_number: string;
    class: string;
    display_class: string;
    payment_count: number;
    total_paid: number;
    expected_total: number;
    balance: number;
}

interface Stats {
    total_students: number;
    total_collected: number;
    total_entries: number;
    fully_paid: number;
    outstanding: number;
}

interface SummaryData {
    rows: SummaryRow[];
    stats: Stats;
}

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'Summary', href: '/summary' },
];

export default function SummaryIndex() {
    const { classes: classRecords, displayName } = useClasses();
    const [data, setData] = useState<SummaryData | null>(null);
    const [loading, setLoading] = useState(true);
    const [classFilter, setClassFilter] = useState('');
    const [termFilter, setTermFilter] = useState('');

    const fetchSummary = useCallback(() => {
        setLoading(true);
        const params = new URLSearchParams();
        if (classFilter) params.set('class', classFilter);
        if (termFilter) params.set('term', termFilter);
        api.get<SummaryData>(`/api/summary?${params}`)
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [classFilter, termFilter]);

    useEffect(() => { fetchSummary(); }, [fetchSummary]);

    const handleExport = () => {
        const params = new URLSearchParams();
        if (classFilter) params.set('class', classFilter);
        window.location.href = `/api/summary/export-csv?${params}`;
    };

    const stats = data?.stats;
    const rows = data?.rows ?? [];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Summary</h1>
                        <p className="text-sm text-muted-foreground">Overview of all student fee payments and balances.</p>
                    </div>
                    <button
                        onClick={handleExport}
                        className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                    >
                        <Download className="size-4" /> Export CSV
                    </button>
                </div>

                {/* Stats Bar */}
                {stats && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                        <StatPill label="Total Students" value={stats.total_students.toLocaleString()} />
                        <StatPill label="Total Collected" value={formatKES(stats.total_collected)} highlight="green" />
                        <StatPill label="Payment Entries" value={stats.total_entries.toLocaleString()} />
                        <StatPill label="Fully Paid" value={stats.fully_paid.toLocaleString()} highlight="green" />
                        <StatPill label="Outstanding" value={stats.outstanding.toLocaleString()} highlight={stats.outstanding > 0 ? 'red' : undefined} />
                    </div>
                )}

                {/* Filters */}
                <div className="flex flex-wrap gap-3">
                    <select
                        value={classFilter}
                        onChange={(e) => setClassFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All Classes</option>
                        {classRecords.map((c) => <option key={c.name} value={c.name}>{c.display_name}</option>)}
                    </select>
                    <select
                        value={termFilter}
                        onChange={(e) => setTermFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All Terms</option>
                        {TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>

                {/* Table */}
                <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-border bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Admission No</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Class</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Entries</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Total Paid</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Expected</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Balance</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 6 }).map((_, i) => (
                                        <tr key={i}>
                                            {Array.from({ length: 7 }).map((__, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                                            No records found.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => {
                                        const isPaid = row.expected_total > 0 && row.balance === 0;
                                        const isOwing = row.balance > 0;
                                        return (
                                            <tr
                                                key={row.id}
                                                className={
                                                    isPaid
                                                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                                                        : isOwing
                                                          ? 'bg-red-50/60 dark:bg-red-950/20'
                                                          : ''
                                                }
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">{row.name}</td>
                                                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.admission_number}</td>
                                                <td className="px-4 py-3 text-muted-foreground">{row.display_class ?? displayName(row.class)}</td>
                                                <td className="px-4 py-3 text-center text-muted-foreground">{row.payment_count}</td>
                                                <td className="px-4 py-3 text-right font-medium text-emerald-700 dark:text-emerald-400">{formatKES(row.total_paid)}</td>
                                                <td className="px-4 py-3 text-right text-muted-foreground">{row.expected_total > 0 ? formatKES(row.expected_total) : '—'}</td>
                                                <td className="px-4 py-3 text-right">
                                                    {row.expected_total > 0 ? (
                                                        <span
                                                            className={`font-semibold ${
                                                                isPaid
                                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                                    : 'text-red-600 dark:text-red-400'
                                                            }`}
                                                        >
                                                            {isPaid ? '✓ Paid' : formatKES(row.balance)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

function StatPill({ label, value, highlight }: { label: string; value: string; highlight?: 'green' | 'red' }) {
    return (
        <div
            className={`rounded-xl border border-border p-3 text-center ${
                highlight === 'green'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40'
                    : highlight === 'red'
                      ? 'bg-red-50 dark:bg-red-950/40'
                      : 'bg-card'
            }`}
        >
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
                className={`mt-1 text-lg font-bold ${
                    highlight === 'green'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : highlight === 'red'
                          ? 'text-red-700 dark:text-red-300'
                          : 'text-foreground'
                }`}
            >
                {value}
            </p>
        </div>
    );
}
