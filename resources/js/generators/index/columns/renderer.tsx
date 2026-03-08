/**
 * Column Renderer — the registry.
 *
 * To add a new column type:
 *   1. Create a new file in this folder (e.g. image.tsx)
 *   2. Add one line to columnRegistry below
 *
 * Config comes from the backend (ResourceDefinition::toIndex()).
 * The backend controls every column — type, label, sort, search, badge colors, etc.
 */

import type { ColumnDefinition } from '@/types';
import { ActionsColumn } from './actions';
import { BadgeColumn } from './badge';
import { BooleanColumn } from './boolean';
import { CurrencyColumn } from './currency';
import { DateColumn } from './date';
import { OptionalBadgeColumn } from './optional-badge';
import { ProgressColumn } from './progress';
import { TextColumn } from './text';

export type ColumnProps = {
    column: ColumnDefinition;
    value: unknown;
    row: Record<string, unknown>;
};

// ─── Registry ──────────────────────────────────────────────────────────────
// Add new column types here. One line per type.

const columnRegistry: Record<string, React.ComponentType<ColumnProps>> = {
    text: TextColumn,
    badge: BadgeColumn,
    optional_badge: OptionalBadgeColumn,
    date: DateColumn,
    datetime: DateColumn,
    currency: CurrencyColumn,
    boolean: BooleanColumn,
    progress: ProgressColumn,
    row_actions: ActionsColumn,
};

// ─── Renderer ──────────────────────────────────────────────────────────────

export function ColumnRenderer({ column, value, row }: ColumnProps) {
    if (value === null || value === undefined) {
        return <span className="text-muted-foreground">—</span>;
    }

    const Component = columnRegistry[column.type] ?? TextColumn;

    return <Component column={column} value={value} row={row} />;
}
