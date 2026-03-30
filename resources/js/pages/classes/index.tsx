import { Check, Pencil, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { api } from '@/lib/api';
import { useClasses } from '@/contexts/ClassesContext';
import type { BreadcrumbItem } from '@/types';

interface SchoolClass {
    id: number;
    name: string;
    display_name: string;
    student_count: number;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'Classes', href: '/classes' },
];

export default function ClassesIndex() {
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [loading, setLoading] = useState(true);
    const [editId, setEditId] = useState<number | null>(null);
    const [editValue, setEditValue] = useState('');
    const [saving, setSaving] = useState(false);
    const { reload: reloadCtx } = useClasses();

    const fetchClasses = useCallback(() => {
        setLoading(true);
        api.get<SchoolClass[]>('/api/classes')
            .then(setClasses)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        fetchClasses();
    }, [fetchClasses]);

    const startEdit = (cls: SchoolClass) => {
        setEditId(cls.id);
        setEditValue(cls.display_name);
    };

    const cancelEdit = () => {
        setEditId(null);
        setEditValue('');
    };

    const saveEdit = async (id: number) => {
        if (!editValue.trim()) return;
        setSaving(true);
        try {
            const updated = await api.put<SchoolClass>(`/api/classes/${id}`, { display_name: editValue.trim() });
            setClasses((prev) => prev.map((c) => (c.id === id ? { ...c, display_name: updated.display_name } : c)));
            setEditId(null);
            reloadCtx();
        } catch (err) {
            alert((err as Error).message);
        } finally {
            setSaving(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent, id: number) => {
        if (e.key === 'Enter') {
            void saveEdit(id);
        } else if (e.key === 'Escape') {
            cancelEdit();
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Classes</h1>
                        <p className="text-sm text-muted-foreground">
                            Manage how class names are displayed. The raw name is the original imported value used as the reference key.
                        </p>
                    </div>
                    {!loading && (
                        <span className="ml-auto rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">
                            {classes.length} {classes.length === 1 ? 'class' : 'classes'}
                        </span>
                    )}
                </div>

                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-border bg-muted/50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Display Name</th>
                                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Raw Name</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Students</th>
                                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i}>
                                            {Array.from({ length: 4 }).map((__, j) => (
                                                <td key={j} className="px-4 py-3">
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </td>
                                            ))}
                                        </tr>
                                    ))
                                ) : classes.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                                            No classes found. Import students to populate this list.
                                        </td>
                                    </tr>
                                ) : (
                                    classes.map((cls) => (
                                        <tr key={cls.id} className="transition-colors hover:bg-muted/30">
                                            <td className="px-4 py-3 font-medium text-foreground">
                                                {editId === cls.id ? (
                                                    <input
                                                        type="text"
                                                        value={editValue}
                                                        onChange={(e) => setEditValue(e.target.value)}
                                                        onKeyDown={(e) => handleKeyDown(e, cls.id)}
                                                        onBlur={() => void saveEdit(cls.id)}
                                                        className="w-full rounded-md border border-ring bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                        autoFocus
                                                    />
                                                ) : (
                                                    cls.display_name
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="font-mono text-xs text-muted-foreground">{cls.name}</span>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <a
                                                    href={`/students?class=${encodeURIComponent(cls.name)}`}
                                                    className="font-medium text-primary hover:underline"
                                                >
                                                    {cls.student_count}
                                                </a>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {editId === cls.id ? (
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => void saveEdit(cls.id)}
                                                            disabled={saving}
                                                            className="rounded bg-emerald-600 p-1 text-white hover:opacity-90 disabled:opacity-50"
                                                        >
                                                            <Check className="size-3.5" />
                                                        </button>
                                                        <button
                                                            onClick={cancelEdit}
                                                            className="rounded bg-muted p-1 text-foreground hover:bg-muted/80"
                                                        >
                                                            <X className="size-3.5" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => startEdit(cls)}
                                                        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-950"
                                                        title="Edit display name"
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </button>
                                                )}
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
