import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { PaginatedData } from '@/types';

// ─── Types ───────────────────────────────────────────────────────────────────

export type StatusOption = { value: string; label: string; color: string };

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function colorClass(color: string): string {
    const map: Record<string, string> = {
        gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
        yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
        green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
        red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
        purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
        orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
        pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
        indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
    };
    return map[color] ?? map['gray'];
}

export function formatDate(date: string | null): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatCurrency(amount: number | string, currency = 'USD'): string {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(amount));
}

export function asPaginatedData<T extends Record<string, unknown>>(rows: T[]): PaginatedData {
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

export function statusLabel(status: string, statuses: StatusOption[]): string {
    return statuses.find((s) => s.value === status)?.label ?? status;
}

export function buildBadgeColors(statuses: StatusOption[]): Record<string, string> {
    return Object.fromEntries(statuses.map((s) => [s.label, colorClass(s.color)]));
}

// ─── Shared components ────────────────────────────────────────────────────────

export function TableSkeleton() {
    return (
        <div className="flex flex-col gap-2">
            {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
        </div>
    );
}

export function StatCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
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
