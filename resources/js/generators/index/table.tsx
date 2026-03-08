/**
 * Table — renders the data table.
 *
 * Columns come from the backend: ResourceDefinition::columns()
 * - visible:    Column::make(...)->hidden() hides it by default
 * - sortable:   any column with a label is sortable by default;
 *               set sortable: false to explicitly disable it
 * - align:      Column::make(...)->alignCenter() / alignRight()
 * - width:      Column::make(...)->width('120px')
 */

import { ArrowUpRight, ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { ColumnDefinition, PaginatedData } from '@/types';
import { ColumnRenderer } from './columns/renderer';

function compareValues(a: unknown, b: unknown): number {
    if (a === null || a === undefined) return -1;
    if (b === null || b === undefined) return 1;
    const na = Number(a);
    const nb = Number(b);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}

export type TableProps = {
    columns: ColumnDefinition[];
    data: PaginatedData;
    sort?: string;
    direction?: 'asc' | 'desc';
    selectedIds: (string | number)[];
    onSort?: (column: string) => void;
    onSelectAll?: (checked: boolean) => void;
    onSelectRow?: (id: string | number, checked: boolean) => void;
    onRowClick?: (row: Record<string, unknown>) => void;
};

export function Table({
    columns,
    data,
    sort: externalSort,
    direction: externalDirection,
    selectedIds,
    onSort: externalOnSort,
    onSelectAll,
    onSelectRow,
    onRowClick,
}: TableProps) {
    const [internalSort, setInternalSort] = useState<string | undefined>(undefined);
    const [internalDirection, setInternalDirection] = useState<'asc' | 'desc'>('asc');

    const isControlled = externalOnSort !== undefined;
    const sort = isControlled ? externalSort : internalSort;
    const direction = isControlled ? externalDirection : internalDirection;

    function handleSortInternal(col: string) {
        if (col === internalSort) {
            setInternalDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setInternalSort(col);
            setInternalDirection('asc');
        }
    }

    const onSort = isControlled ? externalOnSort : handleSortInternal;

    // Client-side sort when not server-controlled.
    const rows = (!isControlled && sort)
        ? [...data.data].sort((a, b) => {
            const av = (a[`_sort_${sort}`] ?? a[sort]) as unknown;
            const bv = (b[`_sort_${sort}`] ?? b[sort]) as unknown;
            const cmp = compareValues(av, bv);
            return direction === 'desc' ? -cmp : cmp;
        })
        : data.data;

    const visibleColumns = columns.filter((col) => col.visible !== false);
    const allSelected = rows.length > 0 && selectedIds.length === rows.length;
    const someSelected = selectedIds.length > 0 && !allSelected;

    return (
        <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
                <thead className="bg-muted/50">
                    <tr>
                        {onSelectRow && (
                            <th className="w-12 px-4 py-3">
                                <Checkbox
                                    checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                                    onCheckedChange={(checked) => onSelectAll?.(!!checked)}
                                    aria-label="Select all"
                                />
                            </th>
                        )}
                        {visibleColumns.map((column) => {
                            const isSortable = column.sortable !== false && !!column.label;
                            return (
                                <th
                                    key={column.name}
                                    style={column.width ? { width: column.width } : undefined}
                                    onClick={() => isSortable && onSort?.(column.name)}
                                    className={cn(
                                        'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground',
                                        column.align === 'center' && 'text-center',
                                        column.align === 'right' && 'text-right',
                                        isSortable && 'cursor-pointer select-none hover:text-foreground',
                                    )}
                                >
                                    <span className="inline-flex items-center gap-1">
                                        {column.label}
                                        {isSortable && (
                                            <SortIcon
                                                active={sort === column.name}
                                                direction={sort === column.name ? direction : undefined}
                                            />
                                        )}
                                    </span>
                                </th>
                            );
                        })}
                        {onRowClick && <th className="w-10 px-4 py-3" />}
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={visibleColumns.length + (onSelectRow ? 2 : 1)}
                                className="px-4 py-12 text-center text-muted-foreground"
                            >
                                No records found.
                            </td>
                        </tr>
                    ) : (
                        rows.map((row: Record<string, unknown>) => {
                            const rowId = row.id as string | number;
                            const isSelected = selectedIds.includes(rowId);

                            return (
                                <tr
                                    key={rowId}
                                    onClick={() => onRowClick?.(row)}
                                    className={cn(
                                        'group transition-colors hover:bg-muted/50',
                                        isSelected && 'bg-muted/30',
                                        onRowClick && 'cursor-pointer',
                                    )}
                                >
                                    {onSelectRow && (
                                        <td
                                            className="px-4 py-3"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Checkbox
                                                checked={isSelected}
                                                onCheckedChange={(checked) => onSelectRow(rowId, !!checked)}
                                                aria-label={`Select row ${rowId}`}
                                            />
                                        </td>
                                    )}
                                    {visibleColumns.map((column) => (
                                        <td
                                            key={column.name}
                                            className={cn(
                                                'px-4 py-3',
                                                column.align === 'center' && 'text-center',
                                                column.align === 'right' && 'text-right',
                                            )}
                                        >
                                            <ColumnRenderer
                                                column={column}
                                                value={row[column.name]}
                                                row={row}
                                            />
                                        </td>
                                    ))}
                                    {onRowClick && (
                                        <td className="px-2 py-3 text-right">
                                            <ArrowUpRight className="inline-block size-4 text-muted-foreground" />
                                        </td>
                                    )}
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}

function SortIcon({ active, direction }: { active: boolean; direction?: 'asc' | 'desc' }) {
    if (!active) {
        return <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />;
    }

    return direction === 'desc' ? (
        <ChevronDown className="h-3.5 w-3.5" />
    ) : (
        <ChevronUp className="h-3.5 w-3.5" />
    );
}
