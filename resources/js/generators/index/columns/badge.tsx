/**
 * BadgeColumn — handles: badge
 * Badge colors come from backend: Column::make('status')->badge(['active' => 'text-green-600 bg-green-50'])
 */

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ColumnProps } from './renderer';

export function BadgeColumn({ column, value }: ColumnProps) {
    const strValue = String(value);
    const colorClass = column.badgeColors?.[strValue];

    return (
        <Badge variant="secondary" className={cn(colorClass)}>
            {strValue.charAt(0).toUpperCase() + strValue.slice(1)}
        </Badge>
    );
}
