/**
 * BooleanColumn — handles: boolean
 * Configured in backend: Column::make('is_active')->boolean()
 */

import { cn } from '@/lib/utils';
import type { ColumnProps } from './renderer';

export function BooleanColumn({ value }: ColumnProps) {
    const active = Boolean(value);

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-sm',
                active ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground',
            )}
        >
            <span
                className={cn(
                    'inline-block h-2 w-2 rounded-full',
                    active ? 'bg-green-500' : 'bg-muted-foreground/40',
                )}
            />
            {active ? 'Yes' : 'No'}
        </span>
    );
}
