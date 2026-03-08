/**
 * DateColumn — handles: date, datetime
 * Type is set by the backend: Column::make('created_at')->date() or ->datetime()
 */

import type { ColumnProps } from './renderer';

function parseDate(dateStr: string, type: string): string {
    try {
        const date = new Date(dateStr);
        return type === 'datetime'
            ? date.toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
              })
            : date.toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
              });
    } catch {
        return dateStr;
    }
}

export function DateColumn({ column, value }: ColumnProps) {
    return <span>{parseDate(String(value), column.type)}</span>;
}
