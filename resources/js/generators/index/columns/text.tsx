/**
 * TextColumn — handles: text (default fallback)
 * Supports prefix and suffix from backend config: Column::make('price')->prefix('$')
 */

import type { ColumnProps } from './renderer';

export function TextColumn({ column, value }: ColumnProps) {
    return (
        <span>
            {column.prefix ?? ''}{String(value)}{column.suffix ?? ''}
        </span>
    );
}
