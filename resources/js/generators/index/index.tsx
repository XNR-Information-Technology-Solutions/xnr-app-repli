/**
 * IndexGenerator — entry point for the index generator.
 *
 * How it works:
 *   1. Backend (ResourceDefinition::toIndex()) returns { columns, filters, actions, searchable }
 *   2. Controller fetches paginated data, injects createUrl + showUrl into props
 *   3. This component renders Toolbar + Table + Pagination — all config-driven
 *   4. Every sort, search, filter, and page change is a server-side Inertia navigation
 *
 * Nothing is hardcoded. Everything comes from the backend ResourceDefinition.
 */

import { router } from '@inertiajs/react';
import { useState, useCallback } from 'react';
import type { ResourceIndexConfig, PaginatedData } from '@/types';
import { Pagination } from './pagination';
import { Table } from './table';
import { Toolbar } from './toolbar';

export type IndexGeneratorProps = {
    resource: ResourceIndexConfig;
    data: PaginatedData;
    activeFilters?: Record<string, string | string[] | undefined>;
    sort?: string;
    direction?: 'asc' | 'desc';
};

export function IndexGenerator({
    resource,
    data,
    activeFilters = {},
    sort,
    direction,
}: IndexGeneratorProps) {
    const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

    const navigate = useCallback(
        (params: Record<string, unknown>) => {
            const merged = {
                search: activeFilters?.search ?? undefined,
                sort,
                direction,
                ...activeFilters,
                ...params,
            };

            const cleaned = Object.fromEntries(
                Object.entries(merged).filter(([, v]) => v !== '' && v !== null && v !== undefined),
            );

            router.get(window.location.pathname, cleaned as Record<string, string>, {
                preserveState: true,
                preserveScroll: true,
            });
        },
        [activeFilters, sort, direction],
    );

    const handleSort = (column: string) => {
        const newDirection = sort === column && direction === 'asc' ? 'desc' : 'asc';
        navigate({ sort: column, direction: newDirection, page: undefined });
    };

    const handlePageChange = (page: number) => {
        navigate({ page });
    };

    const handleSelectAll = (checked: boolean) => {
        setSelectedIds(
            checked ? data.data.map((row: Record<string, unknown>) => row.id as string | number) : [],
        );
    };

    const handleSelectRow = (id: string | number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((sid) => sid !== id),
        );
    };

    const handleRowClick = (row: Record<string, unknown>) => {
        if (resource.showUrl) {
            const url = resource.showUrl
                .replace(':slug', String(row.slug ?? ''))
                .replace(':id', String(row.id));
            router.get(url);
        }
    };

    return (
        <div className="space-y-4">
            <Toolbar
                singularLabel={resource.singularLabel}
                pluralLabel={resource.pluralLabel}
                searchable={resource.searchable}
                filters={resource.filters}
                activeFilters={activeFilters}
                sort={sort}
                direction={direction}
                selectedCount={selectedIds.length}
                createUrl={resource.createUrl}
            />

            <Table
                columns={resource.columns}
                data={data}
                sort={sort}
                direction={direction}
                selectedIds={selectedIds}
                onSort={handleSort}
                onSelectAll={handleSelectAll}
                onSelectRow={handleSelectRow}
                onRowClick={resource.showUrl ? handleRowClick : undefined}
            />

            <Pagination data={data} onPageChange={handlePageChange} />
        </div>
    );
}
