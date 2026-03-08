import { Deferred, router, useForm } from '@inertiajs/react';
import { DollarSign, Loader2, Receipt, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import * as InvoiceController from '@/actions/App/Http/Controllers/Invoicing/InvoiceController';
import * as PaymentController from '@/actions/App/Http/Controllers/Invoicing/PaymentController';
import { CreateButton, DeleteIconButton, PermissionProvider, usePermissionContext } from '@/components/permission-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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

type PaymentMethodOption = { value: string; label: string };

type InvoiceStatus = {
    value: string;
    label: string;
    color: string;
};

type InvoiceRow = {
    id: number;
    slug: string;
    number: string;
    title: string;
    description: string | null;
    currency: string;
    subtotal: string;
    tax_rate: string;
    tax_amount: string;
    discount_amount: string;
    total: string;
    amount_paid: string;
    amount_due: string;
    status: InvoiceStatus;
    issued_date: string;
    due_date: string | null;
    sent_at: string | null;
    paid_at: string | null;
    notes: string | null;
    project_id: number | null;
    project: { id: number; name: string } | null;
    creator: { id: number; name: string } | null;
    payments_count: number;
};

type PaymentRow = {
    id: number;
    slug: string;
    invoice_id: number;
    invoice: { id: number; slug: string; number: string; title: string } | null;
    amount: string;
    currency: string;
    method: { value: string; label: string } | null;
    reference: string | null;
    paid_at: string | null;
    notes: string | null;
    recorder: { id: number; name: string } | null;
};

type OverviewData = {
    total_revenue: number;
    outstanding: number;
    overdue_count: number;
    draft_count: number;
    recent_invoices: Array<{
        id: number;
        slug: string;
        number: string;
        title: string;
        status: InvoiceStatus;
        total: string;
        amount_due: string;
        currency: string;
        due_date: string | null;
        issued_date: string;
    }>;
};

type Props = {
    tabs: TabDefinition[];
    payment_methods: PaymentMethodOption[];
    overview?: OverviewData;
    invoices_list?: InvoiceRow[];
    payments_list?: PaymentRow[];
    readOnly?: boolean;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function colorClass(color: string): string {
    const map: Record<string, string> = {
        gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
        orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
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

// ─── Shared ───────────────────────────────────────────────────────────────────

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

function StatusBadge({ status }: { status: InvoiceStatus }) {
    return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass(status.color)}`}>{status.label}</span>;
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

const recentInvoiceColumns: ColumnDefinition[] = [
    { name: 'number', label: 'Number', type: 'text' },
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'total', label: 'Total', type: 'text' },
    { name: 'amount_due', label: 'Due', type: 'text' },
    { name: 'status', label: 'Status', type: 'text' },
    { name: 'due_date', label: 'Due Date', type: 'text' },
];

function OverviewTab({ overview }: { overview: OverviewData | undefined }) {
    return (
        <Deferred
            data="overview"
            fallback={
                <div className="flex flex-col gap-4">
                    <div className="grid gap-4 md:grid-cols-4">
                        {[...Array(4)].map((_, i) => (
                            <Skeleton key={i} className="h-24 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-64 rounded-xl" />
                </div>
            }
        >
            {overview && (
                <div className="flex flex-col gap-6">
                    <div className="grid gap-4 md:grid-cols-4">
                        <StatCard label="Total Revenue" value={formatCurrency(overview.total_revenue)} icon={<DollarSign className="size-4" />} />
                        <StatCard label="Outstanding" value={formatCurrency(overview.outstanding)} icon={<TrendingUp className="size-4" />} />
                        <StatCard label="Overdue" value={overview.overdue_count} icon={<TrendingDown className="size-4" />} />
                        <StatCard label="Drafts" value={overview.draft_count} icon={<Receipt className="size-4" />} />
                    </div>
                    <div>
                        <h3 className="mb-3 text-sm font-medium">Recent Invoices</h3>
                        {overview.recent_invoices.length === 0 ? (
                            <p className="text-muted-foreground text-sm">No invoices yet.</p>
                        ) : (
                            <Table
                                columns={recentInvoiceColumns}
                                data={asPaginatedData(
                                    overview.recent_invoices.map((inv) => ({
                                        id: inv.id,
                                        number: inv.number,
                                        title: inv.title,
                                        total: formatCurrency(inv.total, inv.currency),
                                        amount_due: formatCurrency(inv.amount_due, inv.currency),
                                        status: inv.status.label,
                                        due_date: formatDate(inv.due_date),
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

// ─── Invoices Tab ─────────────────────────────────────────────────────────────

function InvoiceForm({ open, onClose }: { open: boolean; onClose: () => void }) {
    const form = useForm({
        title: '',
        description: '',
        issued_date: '',
        due_date: '',
        currency: 'USD',
        tax_rate: '0',
        discount_amount: '0',
        notes: '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post(InvoiceController.store().url, { onSuccess: onClose });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'invoice-form', title: 'New Invoice', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="inv-title">Title</Label>
                    <Input id="inv-title" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                    {form.errors.title && <p className="text-destructive text-xs">{form.errors.title}</p>}
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="inv-desc">Description</Label>
                    <Textarea id="inv-desc" rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="inv-issued">Issue Date</Label>
                        <Input id="inv-issued" type="date" value={form.data.issued_date} onChange={(e) => form.setData('issued_date', e.target.value)} required />
                        {form.errors.issued_date && <p className="text-destructive text-xs">{form.errors.issued_date}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="inv-due">Due Date</Label>
                        <Input id="inv-due" type="date" value={form.data.due_date} onChange={(e) => form.setData('due_date', e.target.value)} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="inv-currency">Currency</Label>
                        <Input id="inv-currency" value={form.data.currency} onChange={(e) => form.setData('currency', e.target.value)} maxLength={10} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="inv-tax">Tax Rate (%)</Label>
                        <Input id="inv-tax" type="number" min="0" step="0.01" value={form.data.tax_rate} onChange={(e) => form.setData('tax_rate', e.target.value)} />
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="inv-discount">Discount Amount</Label>
                    <Input id="inv-discount" type="number" min="0" step="0.01" value={form.data.discount_amount} onChange={(e) => form.setData('discount_amount', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="inv-notes">Notes</Label>
                    <Textarea id="inv-notes" rows={2} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        Create Invoice
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

function InvoicesTab({ invoices }: { invoices: InvoiceRow[] | undefined }) {
    const { canCreate, canUpdate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);

    return (
        <Deferred data="invoices_list" fallback={<TableSkeleton />}>
            {invoices && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">{invoices.length} invoice{invoices.length !== 1 ? 's' : ''}</p>
                        <CreateButton onClick={() => setFormOpen(true)}>New Invoice</CreateButton>
                    </div>

                    {invoices.length === 0 ? (
                        <p className="text-muted-foreground py-8 text-center text-sm">No invoices yet. Create one to get started.</p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {invoices.map((inv) => (
                                <Card key={inv.id} className="py-4">
                                    <CardHeader className="flex-row items-start justify-between gap-2 px-4 pb-2">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-muted-foreground font-mono text-xs">{inv.number}</span>
                                                <StatusBadge status={inv.status} />
                                            </div>
                                            <span className="font-medium">{inv.title}</span>
                                            {inv.project && (
                                                <span className="text-muted-foreground text-xs">{inv.project.name}</span>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            <span className="text-lg font-semibold">{formatCurrency(inv.total, inv.currency)}</span>
                                            {Number(inv.amount_due) > 0 && (
                                                <span className="text-muted-foreground text-xs">
                                                    {formatCurrency(inv.amount_due, inv.currency)} due
                                                </span>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="flex items-center justify-between px-4 pb-0">
                                        <div className="text-muted-foreground flex gap-4 text-xs">
                                            <span>Issued {formatDate(inv.issued_date)}</span>
                                            {inv.due_date && <span>Due {formatDate(inv.due_date)}</span>}
                                            <span>{inv.payments_count} payment{inv.payments_count !== 1 ? 's' : ''}</span>
                                        </div>
                                        {canUpdate && (
                                            <div className="flex gap-1">
                                                {inv.status.value === 'draft' && (
                                                    <button
                                                        className="text-muted-foreground hover:text-foreground rounded px-2 py-1 text-xs transition-colors"
                                                        onClick={() => router.patch(InvoiceController.send({ invoice: inv.slug }).url)}
                                                    >
                                                        Mark Sent
                                                    </button>
                                                )}
                                                {inv.status.value !== 'void' && inv.status.value !== 'paid' && (
                                                    <button
                                                        className="text-muted-foreground hover:text-foreground rounded px-2 py-1 text-xs transition-colors"
                                                        onClick={() => router.patch(InvoiceController.markVoid({ invoice: inv.slug }).url)}
                                                    >
                                                        Void
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <DeleteIconButton
                                                        onClick={() => router.delete(InvoiceController.destroy({ invoice: inv.slug }).url)}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {canCreate && <InvoiceForm key={String(formOpen)} open={formOpen} onClose={() => setFormOpen(false)} />}
                </div>
            )}
        </Deferred>
    );
}

// ─── Payments Tab ─────────────────────────────────────────────────────────────

function PaymentForm({
    open,
    onClose,
    invoices,
    paymentMethods,
}: {
    open: boolean;
    onClose: () => void;
    invoices: InvoiceRow[];
    paymentMethods: PaymentMethodOption[];
}) {
    const form = useForm({
        invoice_id: '',
        amount: '',
        currency: 'USD',
        method: '',
        reference: '',
        paid_at: '',
        notes: '',
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        form.post(PaymentController.store().url, { onSuccess: onClose });
    }

    return (
        <SidePanelGenerator
            panel={{ key: 'payment-form', title: 'Record Payment', size: 'md' }}
            open={open}
            onOpenChange={(v) => !v && onClose()}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <Label>Invoice</Label>
                    <Select value={form.data.invoice_id} onValueChange={(v) => form.setData('invoice_id', v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select invoice" />
                        </SelectTrigger>
                        <SelectContent>
                            {invoices.map((inv) => (
                                <SelectItem key={inv.id} value={String(inv.id)}>
                                    {inv.number} — {inv.title}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {form.errors.invoice_id && <p className="text-destructive text-xs">{form.errors.invoice_id}</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pay-amount">Amount</Label>
                        <Input
                            id="pay-amount"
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
                        <Label htmlFor="pay-currency">Currency</Label>
                        <Input id="pay-currency" value={form.data.currency} onChange={(e) => form.setData('currency', e.target.value)} maxLength={10} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Label>Method</Label>
                        <Select value={form.data.method} onValueChange={(v) => form.setData('method', v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                            <SelectContent>
                                {paymentMethods.map((m) => (
                                    <SelectItem key={m.value} value={m.value}>
                                        {m.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pay-date">Payment Date</Label>
                        <Input
                            id="pay-date"
                            type="date"
                            value={form.data.paid_at}
                            onChange={(e) => form.setData('paid_at', e.target.value)}
                            required
                        />
                        {form.errors.paid_at && <p className="text-destructive text-xs">{form.errors.paid_at}</p>}
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="pay-ref">Reference / Transaction ID</Label>
                    <Input id="pay-ref" value={form.data.reference} onChange={(e) => form.setData('reference', e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="pay-notes">Notes</Label>
                    <Textarea id="pay-notes" rows={2} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                        Record Payment
                    </Button>
                </div>
            </form>
        </SidePanelGenerator>
    );
}

function PaymentsTab({
    payments,
    invoices,
    paymentMethods,
}: {
    payments: PaymentRow[] | undefined;
    invoices: InvoiceRow[] | undefined;
    paymentMethods: PaymentMethodOption[];
}) {
    const { canCreate, canDelete } = usePermissionContext();
    const [formOpen, setFormOpen] = useState(false);

    const columns: ColumnDefinition[] = [
        { name: 'invoice_number', label: 'Invoice', type: 'text' },
        { name: 'amount', label: 'Amount', type: 'text' },
        { name: 'method', label: 'Method', type: 'text' },
        { name: 'reference', label: 'Reference', type: 'text' },
        { name: 'paid_at', label: 'Date', type: 'text' },
        { name: 'recorder', label: 'Recorded By', type: 'text' },
        ...(canDelete ? [{ name: '_actions', label: '', type: 'row_actions' as const, align: 'right' as const, width: '60px' }] : []),
    ];

    return (
        <Deferred data="payments_list" fallback={<TableSkeleton />}>
            {payments && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <p className="text-muted-foreground text-sm">{payments.length} payment{payments.length !== 1 ? 's' : ''}</p>
                        <CreateButton onClick={() => setFormOpen(true)}>Record Payment</CreateButton>
                    </div>

                    {payments.length === 0 ? (
                        <p className="text-muted-foreground py-8 text-center text-sm">No payments recorded yet.</p>
                    ) : (
                        <Table
                            columns={columns}
                            data={asPaginatedData(
                                payments.map((p) => ({
                                    id: p.id,
                                    invoice_number: p.invoice ? `${p.invoice.number} — ${p.invoice.title}` : '—',
                                    amount: formatCurrency(p.amount, p.currency),
                                    method: p.method?.label ?? '—',
                                    reference: p.reference ?? '—',
                                    paid_at: formatDate(p.paid_at),
                                    recorder: p.recorder?.name ?? '—',
                                    _actions: canDelete,
                                    _onDelete: canDelete
                                        ? () => router.delete(PaymentController.destroy({ payment: p.slug }).url)
                                        : undefined,
                                })),
                            )}
                            selectedIds={[]}
                        />
                    )}

                    {canCreate && (
                        <PaymentForm
                            key={String(formOpen)}
                            open={formOpen}
                            onClose={() => setFormOpen(false)}
                            invoices={invoices ?? []}
                            paymentMethods={paymentMethods}
                        />
                    )}
                </div>
            )}
        </Deferred>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Invoicing({ tabs, payment_methods, overview, invoices_list, payments_list, readOnly }: Props) {
    return (
        <PermissionProvider readOnly={readOnly}>
            <ToolLayout
                title="Invoicing & Billing"
                description="Invoice creation, billing, and payment tracking."
                icon={<Receipt className="size-6" />}
                tabs={tabs}
            >
                {(active) => (
                    <>
                        {active === 'overview' && <OverviewTab overview={overview} />}
                        {active === 'invoices' && <InvoicesTab invoices={invoices_list} />}
                        {active === 'payments' && (
                            <PaymentsTab
                                payments={payments_list}
                                invoices={invoices_list}
                                paymentMethods={payment_methods}
                            />
                        )}
                        {active === 'clients' && (
                            <div className="text-muted-foreground py-8 text-center text-sm">
                                Client billing summaries — coming soon.
                            </div>
                        )}
                        {active === 'reports' && (
                            <div className="text-muted-foreground py-8 text-center text-sm">
                                Revenue reports — coming soon.
                            </div>
                        )}
                    </>
                )}
            </ToolLayout>
        </PermissionProvider>
    );
}

