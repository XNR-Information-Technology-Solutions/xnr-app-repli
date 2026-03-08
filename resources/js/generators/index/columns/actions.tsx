/**
 * ActionsColumn — handles: row_actions
 *
 * Renders per-row Edit / Delete buttons driven by callbacks stored
 * directly on the row object (_onEdit, _onDelete).
 *
 * Usage (consumer side):
 *   row._onEdit   = () => openEdit(entry)          // always present for update permission
 *   row._onDelete = () => deleteEntry(entry)       // only present when canDelete is true
 *   row._actions  = true                           // non-null sentinel so ColumnRenderer
 *                                                  // does not short-circuit with '—'
 */

import { Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ColumnProps } from './renderer';

export function ActionsColumn({ row }: ColumnProps) {
    const onDownload = row._onDownload as (() => void) | undefined;
    const onEdit = row._onEdit as (() => void) | undefined;
    const onDelete = row._onDelete as (() => void) | undefined;

    return (
        <div className="flex items-center justify-end gap-1">
            {onDownload && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDownload();
                    }}
                >
                    <Download className="size-4" />
                </Button>
            )}
            {onEdit && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={(e) => {
                        e.stopPropagation();
                        onEdit();
                    }}
                >
                    Edit
                </Button>
            )}
            {onDelete && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete();
                    }}
                >
                    <Trash2 className="size-4" />
                </Button>
            )}
        </div>
    );
}
