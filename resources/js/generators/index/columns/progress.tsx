/**
 * ProgressColumn — handles: progress
 * Value must be an object: { done: number; total: number }
 * Backend: Column::make('progress')->progress()
 */

import type { ColumnProps } from './renderer';

export function ProgressColumn({ value }: ColumnProps) {
    const { done = 0, total = 0 } = (value ?? {}) as { done: number; total: number };
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return (
        <div className="flex min-w-32 flex-col gap-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                    {done}/{total} tasks
                </span>
                <span>{pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}
