import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { ColumnDefinition, PaginatedData } from '@/types';
import { ColumnRenderer } from './columns/column-renderer';

type DynamicTableProps = {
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

export function DynamicTable({
    columns,
    data,
    sort,
    direction,
    selectedIds,
    onSort,
    onSelectAll,
    onSelectRow,
    onRowClick,
}: DynamicTableProps) {
    const visibleColumns = columns.filter((col) => col.visible !== false);
    const allSelected = data.data.length > 0 && selectedIds.length === data.data.length;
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
                        {visibleColumns.map((column) => (
                            <th
                                key={column.name}
                                className={cn(
                                    'px-4 py-3 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase',
                                    column.align === 'center' && 'text-center',
                                    column.align === 'right' && 'text-right',
                                    column.sortable && 'cursor-pointer select-none hover:text-foreground',
                                )}
                                style={column.width ? { width: column.width } : undefined}
                                onClick={() => column.sortable && onSort?.(column.name)}
                            >
                                <span className="inline-flex items-center gap-1">
                                    {column.label}
                                    {column.sortable && (
                                        <SortIcon
                                            active={sort === column.name}
                                            direction={sort === column.name ? direction : undefined}
                                        />
                                    )}
                                </span>
                            </th>
                        ))}
                        <th className="w-12 px-4 py-3" />
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {data.data.length === 0 ? (
                        <tr>
                            <td
                                colSpan={visibleColumns.length + (onSelectRow ? 2 : 1)}
                                className="px-4 py-12 text-center text-muted-foreground"
                            >
                                No records found.
                            </td>
                        </tr>
                    ) : (
                        data.data.map((row: Record<string, unknown>) => {
                            const rowId = row.id as string | number;
                            const isSelected = selectedIds.includes(rowId);

                            return (
                                <tr
                                    key={rowId}
                                    className={cn(
                                        'transition-colors hover:bg-muted/50',
                                        isSelected && 'bg-muted/30',
                                        onRowClick && 'cursor-pointer',
                                    )}
                                    onClick={() => onRowClick?.(row)}
                                >
                                    {onSelectRow && (
                                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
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
                                            <ColumnRenderer column={column} value={row[column.name]} row={row} />
                                        </td>
                                    ))}
                                    <td className="px-4 py-3" />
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

type PaginationProps = {
    data: PaginatedData;
    onPageChange: (page: number) => void;
};

export function Pagination({ data, onPageChange }: PaginationProps) {
    if (data.last_page <= 1) {
        return null;
    }

    return (
        <div className="flex items-center justify-between px-2 py-4">
            <p className="text-sm text-muted-foreground">
                Showing {data.from ?? 0} to {data.to ?? 0} of {data.total} results
            </p>
            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={data.current_page === 1}
                    onClick={() => onPageChange(data.current_page - 1)}
                >
                    Previous
                </Button>
                {data.links.slice(1, -1).map((link: { url: string | null; label: string; active: boolean }, i: number) => (
                    <Button
                        key={i}
                        variant={link.active ? 'default' : 'outline'}
                        size="sm"
                        disabled={link.url === null}
                        onClick={() => {
                            const page = Number(link.label);
                            if (!isNaN(page)) {
                                onPageChange(page);
                            }
                        }}
                        className="min-w-9"
                    >
                        {link.label}
                    </Button>
                ))}
                <Button
                    variant="outline"
                    size="sm"
                    disabled={data.current_page === data.last_page}
                    onClick={() => onPageChange(data.current_page + 1)}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}
