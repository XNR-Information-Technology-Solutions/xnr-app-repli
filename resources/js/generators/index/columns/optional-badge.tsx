/**
 * OptionalBadgeColumn — handles: optional_badge
 *
 * Like BadgeColumn but renders nothing (empty cell) when the value is
 * an empty string. Use this for boolean-style badges where you only want
 * to show something for the truthy case (e.g. "Billable" flag).
 *
 * Backend usage:
 *   Column::make('billable')->type('optional_badge')->badgeColors(['Billable' => 'text-blue-700 bg-blue-100...'])
 *
 * Frontend row data:
 *   billable: entry.billable ? 'Billable' : ''
 */

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ColumnProps } from './renderer';

export function OptionalBadgeColumn({ column, value }: ColumnProps) {
    const strValue = String(value);

    if (!strValue) {
        return null;
    }

    const colorClass = column.badgeColors?.[strValue];

    return (
        <Badge variant="secondary" className={cn(colorClass)}>
            {strValue.charAt(0).toUpperCase() + strValue.slice(1)}
        </Badge>
    );
}
