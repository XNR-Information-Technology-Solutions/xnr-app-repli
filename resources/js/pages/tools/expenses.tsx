import { Deferred, router, useForm } from '@inertiajs/react';
import { DollarSign, Loader2, Plus, Receipt, Tag, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import * as ExpenseCategoryController from '@/actions/App/Http/Controllers/Expenses/ExpenseCategoryController';
import * as ExpenseController from '@/actions/App/Http/Controllers/Expenses/ExpenseController';
import { CreateButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Table } from '@/generators/index/table';
import { SidePanelGenerator } from '@/generators/side-panel';
import ToolLayout from '@/layouts/tool-layout';
import type { ColumnDefinition, PaginatedData, TabDefinition } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

type StatusOption = { value: string; label: string; color: string };

type ExpenseRow = {
    id: number;
    title: string;
    description: string | null;
    amount: string;
    currency: string;
    status: string;
    date: string | null;
    receipt_url: string | null;
    is_billable: boolean;
    category_id: number | null;
    category: { id: number; name: string; color: string } | null;
    creator: { id: number; name: string } | null;
};

type CategoryRow = {
    id: number;
    name: string;
    color: string;
    expenses_count: number;
};

type OverviewData = {
    total_expenses: number;
    total_amount: number;
    pending_count: number;
    approved_count: number;
    billable_amount: number;
    recent_expenses: Array<{
        id: number;
        title: string;
        amount: number;
        currency: string;
        status: string;
        date: string | null;
        category: { id: number; name: string; color: string } | null;
    }>;
};

type ReportData = {
    by_category: Array<{
        category_id: number | null;
        category_name: string;
        category_color: string;
        total_amount: number;
        count: number;
    }>;
};

type Props = {
    tabs: TabDefinition[];
    expense_statuses: StatusOption[];
    overview?: OverviewData;
    expenses_list?: ExpenseRow[];
    categories_list?: CategoryRow[];
    reports?: ReportData;
    readOnly?: boolean;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function colorClass(color: string): string {
    const map: Record<string, string> = {
        gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
        green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
        orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
        pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    };
    return map[color] ?? map['gray'];
}

function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount: number | string, currency = 'USD'): string {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount));
}

function asPaginatedData<T extends Record<string, unknown>>(rows: T[]): PaginatedData {
    return {
        data: rows,
        current_page: 1,
        last_page: 1,
        per_page: rows.length,
        total: rows.length,
        from: 1,
        to: rows.length,
        links: [],
    } as PaginatedData;
}

// ─── Shared components ────────────────────────────────────────────────────────

function TableSkeleton() {
    return (
        <div className="flex flex-col gap-2">
            {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
        </div>
    );
}

function StatCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
    return (
        <Card className="gap-3 py-4">
            <CardHeader className="flex-row items-center justify-between gap-2 px-4 pb-0">
                <span className="text-muted-foreground text-sm">{label}</span>
                <span className="text-muted-foreground">{icon}</span>
            </CardHeader>
            <CardContent className="px-4 pb-0">
                <span className="text-2xl font-semibold">{value}</span>
            </CardContent>
        </Card>
    );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

const recentExpenseColumns: ColumnDefinition[] = [
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'amount', label: 'Amount', type: 'text' },
    { name: 'category', label: 'Category', type: 'text' },
    { name: 'status', label: 'Status', type: 'text' },
    { name: 'date', label: 'Date', type: 'text' },
];

function OverviewTab({ overview }: { overview: OverviewData | undefined }) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-5">
                        {[...Array(5)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-5">
                        <StatCard label="Total Expenses" value={overview.total_expenses} icon={<Receipt className="size-4" />} />
                        <StatCard label="Total Amount" value={formatCurrency(overview.total_amount)} icon={<DollarSign className="size-4" />} />
                        <StatCard label="Pending" value={overview.pending_count} icon={<TrendingUp className="size-4" />} />
                        <StatCard label="Approved" value={overview.approved_count} icon={<TrendingUp className="size-4" />} />
                        <StatCard label="Billable Amount" value={formatCurrency(overview.billable_amount)} icon={<DollarSign className="size-4" />} />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Expenses</h3>
                        {overview.recent_expenses.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No expenses yet.</p>
                        ) : (
                            <Table
                                columns={recentExpenseColumns}
                                data={asPaginatedData(
                                    overview.recent_expenses.map((e) => ({
                                        id: e.id,
                                        title: e.title,
                                        amount: formatCurrency(e.amount, e.currency),
                                        category: e.category?.name ?? '—',
                                        status: e.status,
                                        date: formatDate(e.date),
                                    })),
                                )}
                                selectedIds={[]}
                            />
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Expense Form ─────────────────────────────────────────────────────────────

function ExpenseForm({
    open,
    onClose,
    expense,
    expenseStatuses,
    categories,
}: {
    open: boolean;
    onClose: () => void;
    expense: ExpenseRow | null;
    expenseStatuses: StatusOption[];
    categories: CategoryRow[];
}) {
    const isEdit = expense !== null;
    const form = useForm({
        title: expense?.title ?? '',
        description: expense?.description ?? '',
        amount: expense?.amount ?? '',
        currency: expense?.currency ?? 'USD',
        status: expense?.status ?? 'pending',
        date: expense?.date ?? '',
        receipt_url: expense?.receipt_url ?? '',
        is_billable: expense?.is_billable ?? false,
        category_id: expense?.category_id ? String(expense.category_id) : '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ExpenseController.update(expense!.id).url, { onSuccess: onClose });
        } else {
            form.post(ExpenseController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'expense-form', title: isEdit ? 'Edit Expense' : 'New Expense', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="expense-title">Title</Label>
                    <Input id="expense-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="expense-desc">Description</Label>
                    <Textarea id="expense-desc" rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="expense-amount">Amount</Label>
                        <Input
                            id="expense-amount"
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={form.data.amount}
                            onChange={(e) => form.setData('amount', e.target.value)}
                            required
                        />
                        {form.errors.amount && <p className="text-destructive text-xs">{form.errors.amount}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="expense-currency">Currency</Label>
                        <Input id="expense-currency" value={form.data.currency} onChange={(e) => form.setData('currency', e.target.value)} maxLength={10} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="expense-date">Date</Label>
                        <Input
                            id="expense-date"
                            type="date"
                            value={form.data.date}
                            onChange={(e) => form.setData('date', e.target.value)}
                            required
                        />
                        {form.errors.date && <p className="text-destructive text-xs">{form.errors.date}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select value={form.data.status} onValueChange={(v) => form.setData('status', v)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {expenseStatuses.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Category</Label>
                    <Select value={form.data.category_id} onValueChange={(v) => form.setData('category_id', v === 'none' ? '' : v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="No category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No category</SelectItem>
                            {categories.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                    {c.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="expense-receipt">Receipt URL</Label>
                    <Input
                        id="expense-receipt"
                        type="url"
                        value={form.data.receipt_url}
                        onChange={(e) => form.setData('receipt_url', e.target.value)}
                        placeholder="https://..."
                    />
                    {form.errors.receipt_url && <p className="text-destructive text-xs">{form.errors.receipt_url}</p>}
                </div>
                <div className="flex items-center gap-2">
                    <Checkbox
                        id="expense-billable"
                        checked={form.data.is_billable}
                        onCheckedChange={(checked) => form.setData('is_billable', checked === true)}
                    />
                    <Label htmlFor="expense-billable">Billable to client</Label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Expense'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Expenses Tab ─────────────────────────────────────────────────────────────

function ExpensesTab({
    expenses_list,
    expenseStatuses,
    categories,
}: {
    expenses_list: ExpenseRow[] | undefined;
    expenseStatuses: StatusOption[];
    categories: CategoryRow[] | undefined;
}) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ExpenseRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(expense: ExpenseRow) {
        setEditing(expense);
        setFormOpen(true);
    }

    function handleDelete(expense: ExpenseRow) {
        if (!confirm(`Delete expense "${expense.title}"?`)) return;
        router.delete(ExpenseController.destroy(expense.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'title', label: 'Title', type: 'text' },
        { name: 'amount', label: 'Amount', type: 'text' },
        { name: 'category', label: 'Category', type: 'text' },
        {
            name: 'status',
            label: 'Status',
            type: 'badge',
            badgeColors: Object.fromEntries(expenseStatuses.map((s) => [s.value, colorClass(s.color)])),
        },
        { name: 'date', label: 'Date', type: 'text' },
        { name: 'billable', label: 'Billable', type: 'text' },
        { name: 'creator', label: 'Created By', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="expenses_list" fallback={<TableSkeleton />}>
            {expenses_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {expenses_list.length} expense{expenses_list.length !== 1 ? 's' : ''}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Expense
                        </CreateButton>
                    </div>
                    {expenses_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No expenses yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                expenses_list.map((e) => ({
                                    id: e.id,
                                    title: e.title,
                                    amount: formatCurrency(e.amount, e.currency),
                                    category: e.category?.name ?? '—',
                                    status: e.status,
                                    date: formatDate(e.date),
                                    billable: e.is_billable ? 'Yes' : 'No',
                                    creator: e.creator?.name ?? '—',
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(e) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(e) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <ExpenseForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        expense={editing}
                        expenseStatuses={expenseStatuses}
                        categories={categories ?? []}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Category Form ────────────────────────────────────────────────────────────

const COLOR_OPTIONS = ['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];

function CategoryForm({ open, onClose, category }: { open: boolean; onClose: () => void; category: CategoryRow | null }) {
    const isEdit = category !== null;
    const form = useForm({
        name: category?.name ?? '',
        color: category?.color ?? 'gray',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (isEdit) {
            form.patch(ExpenseCategoryController.update(category!.id).url, { onSuccess: onClose });
        } else {
            form.post(ExpenseCategoryController.store().url, { onSuccess: onClose });
        }
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'category-form', title: isEdit ? 'Edit Category' : 'New Category', size: 'sm' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="category-name">Name</Label>
                    <Input id="category-name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                    {form.errors.name && <p className="text-destructive text-xs">{form.errors.name}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label>Color</Label>
                    <div className="flex flex-wrap gap-2">
                        {COLOR_OPTIONS.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => form.setData('color', c)}
                                className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${colorClass(c)} ${form.data.color === c ? 'ring-2 ring-offset-1 ring-current' : 'opacity-70 hover:opacity-100'}`}
                            >
                                {c}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Category'}
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

// ─── Categories Tab ───────────────────────────────────────────────────────────

function CategoriesTab({ categories_list }: { categories_list: CategoryRow[] | undefined }) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<CategoryRow | null>(null);

    function openNew() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(category: CategoryRow) {
        setEditing(category);
        setFormOpen(true);
    }

    function handleDelete(category: CategoryRow) {
        if (!confirm(`Delete category "${category.name}"? Expenses in this category will become uncategorised.`)) return;
        router.delete(ExpenseCategoryController.destroy(category.id).url);
    }

    const columns: ColumnDefinition[] = [
        { name: 'name', label: 'Name', type: 'text' },
        { name: 'color', label: 'Color', type: 'text' },
        { name: 'expenses_count', label: 'Expenses', type: 'text' },
        ...(canUpdate || canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '80px' }] : []),
    ];

    return (
        <Deferred data="categories_list" fallback={<TableSkeleton />}>
            {categories_list && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">
                            {categories_list.length} categor{categories_list.length !== 1 ? 'ies' : 'y'}
                        </p>
                        <CreateButton size="sm" onClick={openNew}>
                            <Plus className="mr-1.5 size-4" />
                            New Category
                        </CreateButton>
                    </div>
                    {categories_list.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No categories yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                categories_list.map((c) => ({
                                    id: c.id,
                                    name: c.name,
                                    color: c.color,
                                    expenses_count: c.expenses_count,
                                    _actions: true,
                                    _onEdit: canUpdate ? () => openEdit(c) : undefined,
                                    _onDelete: canDelete ? () => handleDelete(c) : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}
                    <CategoryForm
                        key={editing?.id ?? 'new'}
                        open={(canCreate || canUpdate) && formOpen}
                        onClose={() => setFormOpen(false)}
                        category={editing}
                    />
                </div>
            )}
        </Deferred>
    );
}

// ─── Reports Tab ──────────────────────────────────────────────────────────────

function ReportsTab({ reports }: { reports: ReportData | undefined }) {
    return (
        <Deferred
            data="reports"
            fallback={
                <div className="flex flex-col gap-2">
                    {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-16 rounded-xl" />
                    ))}
                </div>
            }
        >
            {reports && (
                <div className="flex flex-col gap-6">
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Spending by Category</h3>
                        {reports.by_category.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No expense data yet.</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {reports.by_category.map((row) => (
                                    <div key={row.category_id ?? 'none'} className="flex items-center justify-between rounded-lg border p-3">
                                        <div className="flex items-center gap-2">
                                            <Badge className={colorClass(row.category_color)}>{row.category_name}</Badge>
                                            <span className="text-muted-foreground text-sm">
                                                {row.count} expense{row.count !== 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <span className="font-semibold">{formatCurrency(row.total_amount)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Expenses({ tabs, expense_statuses, overview, expenses_list, categories_list, reports, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Expenses"
                description="Track project costs, software subscriptions, and billable expenses."
                icon={<Tag className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && <OverviewTab overview={overview} />}
                        {active === 'expenses' && (
                            <ExpensesTab expenses_list={expenses_list} expenseStatuses={expense_statuses} categories={categories_list} />
                        )}
                        {active === 'categories' && <CategoriesTab categories_list={categories_list} />}
                        {active === 'reports' && <ReportsTab reports={reports} />}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}
