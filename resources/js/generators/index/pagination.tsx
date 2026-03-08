/**
 * Pagination — page navigation controls.
 * Driven by the paginated response from the backend controller.
 */

import { Button } from '@/components/ui/button';
import type { PaginatedData } from '@/types';

export type PaginationProps = {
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
                Showing {data.from ?? 0}–{data.to ?? 0} of {data.total} results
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
                {data.links.slice(1, -1).map((link, i) => (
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
