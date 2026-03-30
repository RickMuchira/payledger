import {
    AlertCircle,
    BarChart3,
    BookOpen,
    CheckCircle2,
    ChevronDown,
    Clock,
    Download,
    FileSpreadsheet,
    Keyboard,
    ListChecks,
    Lock,
    Receipt,
    Users,
    Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/' },
    { title: 'User Guide', href: '/help' },
];

const TOC_ITEMS = [
    { id: 's1', label: 'Getting started' },
    { id: 's2', label: 'Entering payments' },
    { id: 's3', label: 'Date lock workflow' },
    { id: 's4', label: 'Student navigation' },
    { id: 's5', label: 'Session log' },
    { id: 's6', label: 'Fee items' },
    { id: 's7', label: 'Opening balances' },
    { id: 's8', label: 'Summary & reports' },
    { id: 's9', label: 'Keyboard shortcuts' },
];

export default function HelpIndex() {
    const [activeId, setActiveId] = useState('s1');
    const [mobileTocOpen, setMobileTocOpen] = useState(false);
    const observerRef = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        observerRef.current = new IntersectionObserver(
            (entries) => {
                // Find the topmost visible section
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0) {
                    setActiveId(visible[0].target.id);
                }
            },
            { rootMargin: '-15% 0px -75% 0px', threshold: 0 },
        );

        TOC_ITEMS.forEach(({ id }) => {
            const el = document.getElementById(id);
            if (el) observerRef.current?.observe(el);
        });

        return () => observerRef.current?.disconnect();
    }, []);

    const scrollTo = (id: string) => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setMobileTocOpen(false);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            {/* Mobile TOC */}
            <div className="border-b border-border lg:hidden">
                <button
                    onClick={() => setMobileTocOpen((v) => !v)}
                    className="flex w-full items-center justify-between px-6 py-3 text-sm font-medium text-foreground"
                >
                    <span>Jump to section</span>
                    <ChevronDown className={`size-4 text-muted-foreground transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileTocOpen && (
                    <div className="flex flex-col border-t border-border bg-muted/30 px-4 py-2">
                        {TOC_ITEMS.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => scrollTo(item.id)}
                                className={`rounded px-3 py-2 text-left text-sm transition-colors ${
                                    activeId === item.id ? 'font-medium text-primary' : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex min-h-0">
                {/* Sticky left TOC — desktop only */}
                <aside className="hidden w-52 shrink-0 border-r border-border lg:block">
                    <nav className="sticky top-0 px-3 py-8">
                        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contents</p>
                        {TOC_ITEMS.map((item, idx) => (
                            <button
                                key={item.id}
                                onClick={() => scrollTo(item.id)}
                                className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                                    activeId === item.id
                                        ? 'bg-primary/10 font-medium text-primary'
                                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                                }`}
                            >
                                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${
                                    activeId === item.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                                }`}>
                                    {String(idx + 1).padStart(2, '0')}
                                </span>
                                {item.label}
                            </button>
                        ))}
                    </nav>
                </aside>

                {/* Main content */}
                <main className="min-w-0 flex-1 px-6 py-8 lg:px-10">
                    {/* Welcome banner */}
                    <div className="mb-10 rounded-2xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                <Receipt className="size-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-foreground">PayLedger User Guide</h1>
                                <p className="mt-0.5 text-sm font-medium text-muted-foreground">Circle Spring Academy — Fee Payment Tracker</p>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    Everything you need to enter payments quickly and accurately from your receipt book.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* ── SECTION 1: Getting started ── */}
                    <Section id="s1" step="01" title="Getting started" icon={<BookOpen className="size-5" />}>
                        <p className="text-muted-foreground">Follow these four steps the first time you set up PayLedger before adding any payments.</p>

                        <SubStep number={1} title="Set up fee structures first">
                            <p>Go to <NavLink href="/fee-structure">Fee Structure</NavLink> in the sidebar. This tells PayLedger how much each class owes per term — it drives the auto-fill on the payment form and the balance calculations everywhere.</p>
                            <FieldTable rows={[
                                ['Class', 'The class this fee applies to, e.g. Grade 3, PP1.'],
                                ['Fee Type', 'What the fee is for. Pick from the built-in list or type your own.'],
                                ['Amount (KES)', 'The full expected amount per term.'],
                                ['Term', 'Term 1, Term 2, or Term 3.'],
                                ['Year', 'The academic year — defaults to current year.'],
                            ]} />
                            <Tip>Add <em>all</em> fee types for a class in one go (School Fees, Uniform, Lunch…). The payment form will auto-fill the amount when a fee type is selected.</Tip>
                            <Warning>If you skip this step, the payment form still works but the Amount field won't auto-fill and the balance columns will show "—".</Warning>
                            <p className="mt-3 text-sm text-muted-foreground">Built-in fee types:</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {['School Fees', 'Uniform', 'Extra-curricular', 'Transport', 'Lunch', 'Books & Stationery', 'Other'].map((t) => (
                                    <Code key={t}>{t}</Code>
                                ))}
                            </div>
                        </SubStep>

                        <SubStep number={2} title="Create fee items for flexible fees">
                            <p>Go to <NavLink href="/fee-items">Fee Items</NavLink> for fees that don't apply equally to every student — like transport (only some students use the bus), trips (only attending students), or individual amount overrides.</p>
                            <NumberedList items={[
                                'Click "Create fee item"',
                                'Enter the name, category, type, and default amount',
                                <>Choose <strong>Standard</strong> (recurring per term) or <strong>Ad-hoc</strong> (one-time, e.g. a trip)</>,
                                'After saving you will be asked: "Assign this fee now?"',
                                'Choose "Assign to a class" or "Assign to specific students"',
                            ]} />
                            <Tip>For transport — create one Transport fee item then use "Assign to specific students" to tick only the students who use the bus. Takes under 60 seconds.</Tip>
                        </SubStep>

                        <SubStep number={3} title="Import your students">
                            <p>Go to <NavLink href="/students">Students</NavLink> and click <strong>Import students</strong>. Upload an Excel (.xlsx) file with two columns:</p>
                            <div className="mt-3 overflow-x-auto rounded-lg border border-border">
                                <table className="w-full text-sm">
                                    <thead className="bg-emerald-50 dark:bg-emerald-950/40">
                                        <tr>
                                            <th className="px-4 py-2 text-left font-bold text-emerald-800 dark:text-emerald-200">Name</th>
                                            <th className="px-4 py-2 text-left font-bold text-emerald-800 dark:text-emerald-200">Class</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {[['Jane Muthoni', 'Grade 3'], ['Peter Otieno', 'PP1'], ['Alice Wanjiku', 'Grade 6']].map(([n, c]) => (
                                            <tr key={n}><td className="px-4 py-1.5">{n}</td><td className="px-4 py-1.5">{c}</td></tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <p className="mt-3 text-sm text-muted-foreground">The system auto-generates a unique admission number for every student — e.g. <Code>CSA-2026-0001</Code>. You never enter admission numbers manually.</p>
                            <Tip>To add one student manually, use the "Add Single Student" form on the same page — just enter the name and select the class.</Tip>
                        </SubStep>

                        <SubStep number={4} title="Set opening balances (if needed)">
                            <p>If any students carried over an unpaid balance from before PayLedger was set up, record it now.</p>
                            <p className="mt-2 text-sm text-muted-foreground"><strong>For one student:</strong> open their payment page → click "Set opening balance" in the left column → enter the amount and a note → save.</p>
                            <p className="mt-2 text-sm text-muted-foreground"><strong>For many students at once:</strong> go to Students → click "Import opening balances" → upload an Excel file with columns: <Code>Admission Number</Code> · <Code>Opening Balance (KES)</Code> · <Code>Note</Code></p>
                        </SubStep>
                    </Section>

                    {/* ── SECTION 2: Entering payments ── */}
                    <Section id="s2" step="02" title="Entering payments from the receipt book" icon={<Receipt className="size-5" />}>
                        <p className="text-muted-foreground">This is what you will do every day. The payment form is designed for speed — you can enter a full set of payments using only the keyboard.</p>

                        <NumberedList items={[
                            <>Go to <NavLink href="/students">Students</NavLink> and find the student — press <Kbd>/</Kbd> to focus the search bar instantly.</>,
                            'Click "Open" to go to their payment page.',
                            'The left column shows their full fee breakdown: what is expected, what has been paid, what is outstanding.',
                            <>On the right, the <strong>Fee Type</strong> dropdown is already focused — start typing or press the first letter.</>,
                            <>Press <Kbd>Tab</Kbd> → Amount is auto-filled from the fee structure. Change it only if the receipt shows a different amount (partial payment).</>,
                            <>Press <Kbd>Tab</Kbd> → Date is set to today. Change only if the receipt has a different date.</>,
                            <>Press <Kbd>Tab</Kbd> → enter the Receipt Number (optional).</>,
                            <>Press <Kbd>Enter</Kbd> → payment is saved instantly.</>,
                            'The form resets and the Fee Type dropdown is focused again — ready for the next entry.',
                            'The balance table on the left updates live so you always see what is still outstanding.',
                        ]} />

                        <Tip>You never need to use the mouse to enter a payment. Tab through the fields and press Enter to save. For a student with 5 fee types you can enter all 5 in under 30 seconds.</Tip>

                        <h3 className="mt-5 font-semibold text-foreground">Field reference</h3>
                        <FieldTable rows={[
                            ['Fee Type', 'Auto-focused when the page loads. Selecting a type auto-fills the Amount from the fee structure.'],
                            ['Amount (KES)', 'Auto-filled. Override freely — enter the actual receipt amount even if it is a partial payment.'],
                            ['Date Paid', "Defaults to today's date. Use the lock icon to lock it for batch entry (see Section 3)."],
                            ['Receipt Number', 'Optional. Enter the receipt number from your physical receipt book, e.g. RCP-0042.'],
                            ['Note', 'Optional. Any free-text note, e.g. "partial payment" or "balance carried forward".'],
                        ]} />
                    </Section>

                    {/* ── SECTION 3: Date lock ── */}
                    <Section id="s3" step="03" title="Working through a date-sorted receipt book" icon={<Lock className="size-5" />}>
                        <p className="text-muted-foreground">If your receipts are sorted by date rather than by student name, use the <strong>date lock</strong> feature. It locks the date once so you never have to change it between entries.</p>

                        <NumberedList items={[
                            "Open any student's payment page.",
                            'Change the Date Paid field to the date shown on your receipts.',
                            <>Click the <strong>lock icon</strong> next to the date field.</>,
                            <>An amber banner appears: <em>"Date locked to [date] — all entries will use this date."</em></>,
                            'Now enter all payments for that date. Move between students using the "← Previous Student" and "Next Student →" buttons — the locked date carries over automatically.',
                            'When you finish that date\'s receipts, click the lock icon again to unlock. Change to the next date, then lock again.',
                        ]} />

                        <Tip>With the date locked you only need to fill in 3 fields per entry — Fee Type, Amount, and Receipt Number. Everything else is handled.</Tip>

                        <div className="mt-4 overflow-hidden rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
                            <div className="border-b border-amber-200 bg-amber-100/60 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950/40">
                                <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">What the date lock does</p>
                            </div>
                            <div className="px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                                <ul className="flex flex-col gap-1.5">
                                    <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" /> The date field shows an amber border and the lock icon turns amber.</li>
                                    <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" /> Every payment you save uses the locked date automatically.</li>
                                    <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" /> If you type a different date for one entry, that override applies to that entry only. After saving, the date reverts to the locked date.</li>
                                    <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" /> The lock persists as you navigate between students — the amber banner stays visible on every student's page.</li>
                                    <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-600" /> Click the lock icon again to unlock and reset to today's date.</li>
                                </ul>
                            </div>
                        </div>
                    </Section>

                    {/* ── SECTION 4: Navigation ── */}
                    <Section id="s4" step="04" title="Navigating between students quickly" icon={<Users className="size-5" />}>
                        <p className="text-muted-foreground">You do not need to return to the student list between entries.</p>

                        <ul className="mt-4 flex flex-col gap-3 text-sm">
                            <li className="flex gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                                <span className="text-muted-foreground">Use <strong className="text-foreground">← Previous Student</strong> and <strong className="text-foreground">Next Student →</strong> at the bottom of the payment page to move through students sorted alphabetically by class then name — matching the typical order of a physical receipt book.</span>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                                <span className="text-muted-foreground">When you land on a new student, the Fee Type dropdown auto-focuses immediately. Start typing straight away — no mouse needed.</span>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                                <span className="text-muted-foreground">If the date lock is on, it stays locked as you navigate. The amber banner remains visible on each student's page.</span>
                            </li>
                            <li className="flex gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                                <span className="text-muted-foreground">The session log (see Section 5) also accumulates across all students you visit — so you always have a full record of what you've entered today.</span>
                            </li>
                        </ul>
                    </Section>

                    {/* ── SECTION 5: Session log ── */}
                    <Section id="s5" step="05" title="Tracking your progress with the session log" icon={<Clock className="size-5" />}>
                        <p className="text-muted-foreground">At the bottom of the payment page's right column is a <strong>Session Log</strong> panel. It shows every payment you have entered since opening the page in this browser tab.</p>

                        <NumberedList items={[
                            'Click "Session log (X entries)" to expand the panel.',
                            'It shows every payment saved this session, newest first: Student Name · Fee Type · Amount · Date · Receipt No.',
                            <>Entries for the <strong>currently open student</strong> are shown with a slightly bold font so you can quickly see what you just entered vs. earlier entries.</>,
                            'The log persists as you navigate between students using Prev/Next — it covers your entire session.',
                            'Click <strong>"Copy log"</strong> to copy all entries as plain text to your clipboard — useful for a quick audit before closing.',
                            'The log clears when you refresh the page or close the tab.',
                        ]} />

                        <Tip>Use the Copy Log feature at the end of the day as a quick sanity check before closing. Paste it into a note or message to record what was entered in that session.</Tip>
                    </Section>

                    {/* ── SECTION 6: Fee items ── */}
                    <Section id="s6" step="06" title="Fee items — flexible fees" icon={<ListChecks className="size-5" />}>
                        <p className="text-muted-foreground">Fee Items are for fees that are not the same for every student in a class. Use them instead of (or alongside) Fee Structure.</p>

                        <h3 className="mt-4 font-semibold text-foreground">When to use Fee Items</h3>
                        <ul className="mt-2 flex flex-col gap-2 text-sm text-muted-foreground">
                            <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-muted-foreground" /><span><strong className="text-foreground">Transport</strong> — only specific students pay it. Assign to only those students.</span></li>
                            <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-muted-foreground" /><span><strong className="text-foreground">Trips and events</strong> — a museum visit, a sports day fee. Assign to attending students only.</span></li>
                            <li className="flex gap-2"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-muted-foreground" /><span><strong className="text-foreground">Individual overrides</strong> — one student's uniform cost differs from their class. Set an amount override when assigning.</span></li>
                        </ul>

                        <h3 className="mt-5 font-semibold text-foreground">How to assign a fee item to a group of students</h3>
                        <NumberedList items={[
                            <>Go to <NavLink href="/fee-items">Fee Items</NavLink> in the sidebar.</>,
                            'Click "Assign" on the fee item row.',
                            'Choose "Specific students".',
                            'Search for students by name — the search bar auto-focuses when the panel opens.',
                            'Tick each student you want to assign.',
                            'Optionally enter a custom amount that applies to all selected students.',
                            'Click "Assign to X students".',
                        ]} />

                        <h3 className="mt-5 font-semibold text-foreground">How to add an individual fee directly on a student's page</h3>
                        <NumberedList items={[
                            "Open the student's payment page.",
                            'Click "+ Add individual fee" at the bottom of the left column.',
                            'Pick the fee item and optionally override the amount.',
                            'Save — it appears in their fee breakdown and payment form dropdown immediately.',
                        ]} />

                        <h3 className="mt-5 font-semibold text-foreground">Source tags on the fee breakdown table</h3>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {[
                                { label: 'class fee', className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400', desc: 'From Fee Structure or a class-level fee item' },
                                { label: 'individual', className: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300', desc: 'Individually assigned fee item' },
                                { label: 'override', className: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300', desc: 'Individual assignment with a custom amount' },
                                { label: 'opening balance', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300', desc: 'Carried-over balance from before PayLedger' },
                            ].map((tag) => (
                                <div key={tag.label} className="flex items-center gap-2">
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tag.className}`}>{tag.label}</span>
                                    <span className="text-xs text-muted-foreground">{tag.desc}</span>
                                </div>
                            ))}
                        </div>
                    </Section>

                    {/* ── SECTION 7: Opening balances ── */}
                    <Section id="s7" step="07" title="Opening balances" icon={<Wallet className="size-5" />}>
                        <p className="text-muted-foreground">An opening balance is the amount a student owed before PayLedger was set up — a balance carried over from a previous term or year.</p>

                        <ul className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
                            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> It appears in the fee breakdown tagged <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">opening balance</span> in amber.</li>
                            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> It counts toward the student's total expected amount and balance.</li>
                            <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" /> When the student pays it, log a payment against "Opening Balance" on their payment page — exactly like any other fee type.</li>
                        </ul>

                        <h3 className="mt-5 font-semibold text-foreground">Setting an opening balance for one student</h3>
                        <NumberedList items={[
                            "Open the student's payment page.",
                            'Click "Set opening balance" at the bottom of the left column.',
                            'Enter the amount owed, the date it applies from, and an optional note.',
                            'Save. The balance appears in their fee breakdown immediately.',
                        ]} />

                        <h3 className="mt-5 font-semibold text-foreground">Bulk opening balance import</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Go to Students → click "Import opening balances" → upload an Excel file with:</p>
                        <div className="mt-3 overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Column (exact header)</th>
                                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Required?</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    <tr><td className="px-4 py-2 font-mono font-semibold text-foreground">Admission Number</td><td className="px-4 py-2 text-muted-foreground">Required — matches the student</td></tr>
                                    <tr><td className="px-4 py-2 font-mono font-semibold text-foreground">Opening Balance (KES)</td><td className="px-4 py-2 text-muted-foreground">Required — amount owed</td></tr>
                                    <tr><td className="px-4 py-2 font-mono text-muted-foreground">Note</td><td className="px-4 py-2 text-muted-foreground">Optional — e.g. "Balance from Term 3 2024"</td></tr>
                                </tbody>
                            </table>
                        </div>
                        <p className="mt-3 text-sm text-muted-foreground">After upload you'll see: Matched & saved · Updated (if a balance already existed) · Skipped (admission number not found). Skipped admission numbers are listed so you can check and correct them.</p>
                        <Tip>You can download a blank template directly from the "Import opening balances" dialog.</Tip>

                        <h3 className="mt-5 font-semibold text-foreground">Updating an opening balance</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Go to the student's payment page → click "Update opening balance" → change the amount → save. It never duplicates — it always updates the existing record.</p>
                    </Section>

                    {/* ── SECTION 8: Summary ── */}
                    <Section id="s8" step="08" title="Summary and reports" icon={<BarChart3 className="size-5" />}>
                        <p className="text-muted-foreground">Go to <NavLink href="/summary">Summary</NavLink> in the sidebar to see the full picture across all students.</p>

                        <h3 className="mt-4 font-semibold text-foreground">Summary table columns</h3>
                        <FieldTable rows={[
                            ['Name', 'Student name'],
                            ['Admission No', 'Auto-generated admission number'],
                            ['Class', 'Student class'],
                            ['Entries', 'Number of individual payment records'],
                            ['Total Paid', 'Sum of all payments recorded'],
                            ['Expected', 'Total expected from fee structure for this class'],
                            ['Balance', 'Expected minus paid (red = outstanding, green ✓ = fully paid)'],
                        ]} />

                        <h3 className="mt-5 font-semibold text-foreground">Colour coding</h3>
                        <div className="mt-3 flex flex-col gap-2">
                            <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                                <span className="text-sm"><strong>Green row</strong> — balance is zero, fully paid.</span>
                            </div>
                            <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 dark:border-red-900 dark:bg-red-950/30">
                                <AlertCircle className="size-4 shrink-0 text-red-500" />
                                <span className="text-sm"><strong>Red row</strong> — outstanding balance remaining.</span>
                            </div>
                        </div>

                        <h3 className="mt-5 font-semibold text-foreground">Filters</h3>
                        <ul className="mt-2 flex flex-col gap-1 text-sm text-muted-foreground">
                            <li className="flex gap-2"><span className="font-medium text-foreground">Class filter</span> — show only one class at a time.</li>
                            <li className="flex gap-2"><span className="font-medium text-foreground">Term filter</span> — adjusts the Expected Total column to show only the fees for that term.</li>
                        </ul>

                        <h3 className="mt-5 font-semibold text-foreground">Exporting to CSV</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Click <strong>Export CSV</strong>. The downloaded file contains every individual payment entry with columns:</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {['Student Name', 'Admission No', 'Class', 'Fee Type', 'Amount (KES)', 'Date Paid', 'Receipt No', 'Note'].map((col) => (
                                <Code key={col}>{col}</Code>
                            ))}
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">The CSV respects the active class filter — if "Grade 3" is selected, only Grade 3 payments are exported.</p>
                    </Section>

                    {/* ── SECTION 9: Keyboard shortcuts ── */}
                    <Section id="s9" step="09" title="Keyboard shortcuts" icon={<Keyboard className="size-5" />}>
                        <p className="text-muted-foreground">PayLedger is designed for keyboard-first operation. These shortcuts cover the most common tasks.</p>
                        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Key</th>
                                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Where</th>
                                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">What it does</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {[
                                        ['/', 'Students page', 'Focus the search bar instantly'],
                                        ['Tab', 'Payment form', 'Move to the next field'],
                                        ['Enter', 'Any payment form field', 'Submit the payment'],
                                        ['Tab after Fee Type', 'Payment form', 'Move to Amount (auto-filled from fee structure)'],
                                        ['Lock icon (click)', 'Date Paid field', 'Toggle date lock on/off'],
                                    ].map(([key, where, what]) => (
                                        <tr key={key + where}>
                                            <td className="px-4 py-2"><Kbd>{key}</Kbd></td>
                                            <td className="px-4 py-2 text-muted-foreground">{where}</td>
                                            <td className="px-4 py-2 text-muted-foreground">{what}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <h3 className="mt-5 font-semibold text-foreground">Admission number format</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Admission numbers are generated automatically in the format <Code>CSA-YYYY-NNNN</Code>:</p>
                        <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted-foreground">
                            <li className="flex gap-2"><Code>CSA</Code> fixed school prefix</li>
                            <li className="flex gap-2"><Code>YYYY</Code> year the student was added</li>
                            <li className="flex gap-2"><Code>NNNN</Code> 4-digit sequential number, zero-padded</li>
                        </ul>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {['CSA-2026-0001', 'CSA-2026-0042', 'CSA-2026-0150'].map((n) => (
                                <Code key={n}>{n}</Code>
                            ))}
                        </div>
                    </Section>
                </main>
            </div>
        </AppLayout>
    );
}

// ─── Helper components ────────────────────────────────────────────────────────

function Section({
    id, step, title, icon, children,
}: {
    id: string; step: string; title: string; icon: React.ReactNode; children: React.ReactNode;
}) {
    return (
        <section id={id} className="mb-10 scroll-mt-4">
            <div className="mb-4 flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {step}
                </span>
                <div className="flex items-center gap-2 text-xl font-bold text-foreground">
                    {icon}
                    {title}
                </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-6 text-sm leading-relaxed shadow-sm">
                {children}
            </div>
        </section>
    );
}

function SubStep({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
    return (
        <div className="mt-6 first:mt-0">
            <div className="mb-3 flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    {String(number).padStart(2, '0')}
                </span>
                <h3 className="font-semibold text-foreground">{title}</h3>
            </div>
            <div className="ml-8 flex flex-col gap-2 text-muted-foreground">{children}</div>
        </div>
    );
}

function NumberedList({ items }: { items: React.ReactNode[] }) {
    return (
        <ol className="mt-3 flex flex-col gap-2">
            {items.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                        {i + 1}
                    </span>
                    <span className="text-muted-foreground">{item}</span>
                </li>
            ))}
        </ol>
    );
}

function FieldTable({ rows }: { rows: [string, string][] }) {
    return (
        <div className="mt-3 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
                <thead className="bg-muted/50">
                    <tr>
                        <th className="w-44 px-4 py-2 text-left font-medium text-muted-foreground">Field</th>
                        <th className="px-4 py-2 text-left font-medium text-muted-foreground">Description</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {rows.map(([field, desc]) => (
                        <tr key={field}>
                            <td className="px-4 py-2 font-semibold text-foreground">{field}</td>
                            <td className="px-4 py-2 text-muted-foreground">{desc}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Tip({ children }: { children: React.ReactNode }) {
    return (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>{children}</span>
        </div>
    );
}

function Warning({ children }: { children: React.ReactNode }) {
    return (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{children}</span>
        </div>
    );
}

function Code({ children }: { children: React.ReactNode }) {
    return (
        <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
            {children}
        </code>
    );
}

function Kbd({ children }: { children: React.ReactNode }) {
    return (
        <kbd className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground shadow-sm">
            {children}
        </kbd>
    );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <a href={href} className="font-medium text-primary underline-offset-2 hover:underline">
            {children}
        </a>
    );
}
