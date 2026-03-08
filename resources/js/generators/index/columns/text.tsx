/**
 * TextColumn — handles: text (default fallback)
 * Supports prefix and suffix from backend config: Column::make('price')->prefix('$')
 * Also accepts React elements as value for icon-only cells.
 */

import React from 'react';
import type { ColumnProps } from './renderer';

export function TextColumn({ column, value }: ColumnProps) {
    if (React.isValidElement(value)) {
        return <span>{value}</span>;
    }

    return (
        <span>
            {column.prefix ?? ''}{String(value)}{column.suffix ?? ''}
        </span>
    );
}
