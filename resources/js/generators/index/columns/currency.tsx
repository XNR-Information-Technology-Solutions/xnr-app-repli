/**
 * CurrencyColumn — handles: currency
 * Prefix (e.g. "$") configured in backend: Column::make('amount')->currency('$')
 */

import type { ColumnProps } from './renderer';

export function CurrencyColumn({ column, value }: ColumnProps) {
    const formatted = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(Number(value));

    return (
        <span>
            {column.prefix ?? '$'}{formatted}
        </span>
    );
}
