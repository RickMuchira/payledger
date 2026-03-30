import { Link } from '@inertiajs/react';
import { BarChart3, School, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { api } from '@/lib/api';
import { formatKES } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface ClassBreakdownRow {
    class: string;
    display_name: string;
    student_count: number;
    expected: number;
    paid: number;
    balance: number;
    progress_pct: number;
}

interface CategoryBreakdownRow {
    category: string;
    expected: number;
    collected: number;
    outstanding: number;
}

interface DashboardData {
    total_students: number;
    total_classes: number;
    total_collected_term: number;
    total_outstanding_term: number;
    class_breakdown: ClassBreakdownRow[];
    category_breakdown: CategoryBreakdownRow[];
    opening_balance_debit: { expected: number; collected: number; outstanding: number };
    opening_balance_credit: { total: number };
    discounts_total: number;
}

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/' }];

export default function Dashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [termFilter, setTermFilter] = useState('');

    useEffect(() => {
        setLoading(true);
        const params = new URLSearchParams();
        if (termFilter) params.set('term', termFilter);
        api.get<DashboardData>(`/api/summary/dashboard?${params}`)
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [termFilter]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-6 p-6">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">PayLedger — School Fee Payment Tracker</p>
                </div>

                {/* Top stat cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard
                        icon={<Users className="size-5" />}
                        label="Total Students"
                        value={data ? data.total_students.toLocaleString() : '—'}
                        color="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                        loading={loading}
                    />
                    <Link href="/classes" className="block">
                        <StatCard
                            icon={<School className="size-5" />}
                            label="Total Classes"
                            value={data ? data.total_classes.toLocaleString() : '—'}
                            color="bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                            loading={loading}
                            clickable
                        />
                    </Link>
                    <StatCard
                        icon={<TrendingUp className="size-5" />}
                        label="Total Collected"
                        value={data ? formatKES(data.total_collected_term) : '—'}
                        color="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        loading={loading}
                    />
                    <StatCard
                        icon={<TrendingDown className="size-5" />}
                        label="Total Outstanding"
                        value={data ? formatKES(data.total_outstanding_term) : '—'}
                        color={
                            data && data.total_outstanding_term > 0
                                ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }
                        loading={loading}
                    />
                </div>

                {/* Term filter */}
                <div className="flex items-center gap-3">
                    <label className="text-sm font-medium text-muted-foreground">Filter by term:</label>
                    <select
                        value={termFilter}
                        onChange={(e) => setTermFilter(e.target.value)}
                        className="rounded-md border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="">All terms</option>
                        {TERMS.map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Class breakdown table */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <div className="border-b border-border bg-muted/50 px-4 py-3">
                        <h2 className="font-semibold text-foreground">
                            {termFilter ? `${termFilter} by class` : 'This term by class'}
                        </h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-border bg-muted/30">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Class</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Students</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Expected</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Paid</th>
                                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Balance</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Progress</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i}>
                                            {Array.from({ length: 6 }).map((__, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : !data || data.class_breakdown.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                                            No class data available.
                                        </td>
                                    </tr>
                                ) : (
                                    <>
                                        {data.class_breakdown.map((row) => (
                                            <tr
                                                key={row.class}
                                                className="cursor-pointer transition-colors hover:bg-muted/30"
                                                onClick={() => (window.location.href = `/students?class=${encodeURIComponent(row.class)}`)}
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">{row.display_name}</td>
                                                <td className="px-4 py-3 text-center text-muted-foreground">{row.student_count}</td>
                                                <td className="px-4 py-3 text-right text-muted-foreground">{formatKES(row.expected)}</td>
                                                <td className="px-4 py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                                                    {formatKES(row.paid)}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <span
                                                        className={`font-semibold ${row.balance > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}
                                                    >
                                                        {formatKES(Math.abs(row.balance))}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className="h-full rounded-full bg-emerald-500 transition-all"
                                                                style={{ width: `${Math.min(100, row.progress_pct)}%` }}
                                                            />
                                                        </div>
                                                        <span className="text-xs text-muted-foreground">{row.progress_pct}%</span>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {/* Total row */}
                                        <tr className="border-t-2 border-border bg-muted/50 font-semibold">
                                            <td className="px-4 py-3 text-foreground">Total</td>
                                            <td className="px-4 py-3 text-center text-foreground">
                                                {data.class_breakdown.reduce((s, r) => s + r.student_count, 0)}
                                            </td>
                                            <td className="px-4 py-3 text-right text-muted-foreground">
                                                {formatKES(data.class_breakdown.reduce((s, r) => s + r.expected, 0))}
                                            </td>
                                            <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                                                {formatKES(data.class_breakdown.reduce((s, r) => s + r.paid, 0))}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {(() => {
                                                    const totalBal = data.class_breakdown.reduce((s, r) => s + r.balance, 0);
                                                    return (
                                                        <span
                                                            className={totalBal > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}
                                                        >
                                                            {formatKES(Math.abs(totalBal))}
                                                        </span>
                                                    );
                                                })()}
                                            </td>
                                            <td />
                                        </tr>
                                    </>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Category breakdown */}
                {data && (
                    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                        <div className="border-b border-border bg-muted/50 px-4 py-3">
                            <h2 className="font-semibold text-foreground">
                                {termFilter ? `${termFilter} by category` : 'This term by category'}
                            </h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b border-border bg-muted/30">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Category</th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">Expected</th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">Collected</th>
                                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">Outstanding</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {data.category_breakdown.map((row) => (
                                        <tr key={row.category} className="transition-colors hover:bg-muted/30">
                                            <td className="px-4 py-3 font-medium text-foreground">{row.category}</td>
                                            <td className="px-4 py-3 text-right text-muted-foreground">{formatKES(row.expected)}</td>
                                            <td className="px-4 py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                                                {formatKES(row.collected)}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <span
                                                    className={row.outstanding > 0 ? 'font-semibold text-red-600 dark:text-red-400' : 'text-muted-foreground'}
                                                >
                                                    {formatKES(row.outstanding)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}

                                    {/* Separator */}
                                    <tr className="border-t border-dashed border-border">
                                        <td colSpan={4} />
                                    </tr>

                                    {/* Opening balance debit */}
                                    <tr className="bg-amber-50/40 dark:bg-amber-950/10">
                                        <td className="px-4 py-2.5">
                                            <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                                                Opening Balances (Debit)
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-muted-foreground">
                                            {formatKES(data.opening_balance_debit.expected)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-emerald-600 dark:text-emerald-400">
                                            {formatKES(data.opening_balance_debit.collected)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm">
                                            <span
                                                className={
                                                    data.opening_balance_debit.outstanding > 0
                                                        ? 'font-medium text-red-600 dark:text-red-400'
                                                        : 'text-muted-foreground'
                                                }
                                            >
                                                {formatKES(data.opening_balance_debit.outstanding)}
                                            </span>
                                        </td>
                                    </tr>

                                    {/* Opening balance credit */}
                                    <tr className="bg-emerald-50/40 dark:bg-emerald-950/10">
                                        <td className="px-4 py-2.5">
                                            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                                Credits Applied
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-emerald-600 dark:text-emerald-400">
                                            − {formatKES(data.opening_balance_credit.total)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-muted-foreground">—</td>
                                        <td className="px-4 py-2.5 text-right text-sm text-muted-foreground">—</td>
                                    </tr>

                                    {/* Discounts */}
                                    <tr className="bg-violet-50/40 dark:bg-violet-950/10">
                                        <td className="px-4 py-2.5">
                                            <span className="text-sm font-medium text-violet-700 dark:text-violet-300">
                                                Discounts Applied
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-violet-600 dark:text-violet-400">
                                            − {formatKES(data.discounts_total)}
                                        </td>
                                        <td className="px-4 py-2.5 text-right text-sm text-muted-foreground">—</td>
                                        <td className="px-4 py-2.5 text-right text-sm text-muted-foreground">—</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function StatCard({
    icon,
    label,
    value,
    color,
    loading,
    clickable,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    color: string;
    loading?: boolean;
    clickable?: boolean;
}) {
    return (
        <div
            className={`rounded-xl border border-border bg-card p-5 shadow-sm ${clickable ? 'transition-colors hover:bg-accent' : ''}`}
        >
            <div className={`mb-3 inline-flex rounded-lg p-2 ${color}`}>{icon}</div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
            {loading ? (
                <div className="mt-1 h-7 w-24 animate-pulse rounded bg-muted" />
            ) : (
                <p className="mt-1 text-xl font-bold text-foreground">{value}</p>
            )}
        </div>
    );
}
