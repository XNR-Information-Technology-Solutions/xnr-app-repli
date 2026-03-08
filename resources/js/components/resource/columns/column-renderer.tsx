import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ColumnDefinition } from '@/types';

type ColumnRendererProps = {
    column: ColumnDefinition;
    value: unknown;
    row: Record<string, unknown>;
};

export function ColumnRenderer({ column, value }: ColumnRendererProps) {
    if (value === null || value === undefined) {
        return <span className="text-muted-foreground">—</span>;
    }

    switch (column.type) {
        case 'badge':
            return <BadgeColumn column={column} value={value} />;
        case 'date':
        case 'datetime':
            return <DateColumn column={column} value={value} />;
        case 'currency':
            return <CurrencyColumn column={column} value={value} />;
        case 'boolean':
            return <BooleanColumn value={value} />;
        default:
            return <TextColumn column={column} value={value} />;
    }
}

function TextColumn({ column, value }: { column: ColumnDefinition; value: unknown }) {
    return (
        <span>
            {column.prefix ?? ''}{String(value)}{column.suffix ?? ''}
        </span>
    );
}

function BadgeColumn({ column, value }: { column: ColumnDefinition; value: unknown }) {
    const strValue = String(value);
    const colorClass = column.badgeColors?.[strValue];

    return (
        <Badge
            variant="secondary"
            className={cn(colorClass)}
        >
            {strValue.charAt(0).toUpperCase() + strValue.slice(1)}
        </Badge>
    );
}

function formatDate(dateStr: string, type: string): string {
    try {
        const date = new Date(dateStr);
        return type === 'datetime'
            ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
        return dateStr;
    }
}

function DateColumn({ column, value }: { column: ColumnDefinition; value: unknown }) {
    const dateStr = String(value);
    const formatted = formatDate(dateStr, column.type);

    return <span>{formatted}</span>;
}

function CurrencyColumn({ column, value }: { column: ColumnDefinition; value: unknown }) {
    const num = Number(value);
    const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(num);

    return <span>{column.prefix ?? '$'}{formatted}</span>;
}

function BooleanColumn({ value }: { value: unknown }) {
    return (
        <span className={cn(
            'inline-flex items-center gap-1.5 text-sm',
            value ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground',
        )}>
            <span className={cn(
                'inline-block h-2 w-2 rounded-full',
                value ? 'bg-green-500' : 'bg-muted-foreground/40',
            )} />
            {value ? 'Yes' : 'No'}
        </span>
    );
}
