import { router } from '@inertiajs/react';
import { Plus, Search, X } from 'lucide-react';
import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebouncedCallback } from '@/hooks/use-debounce';
import type { ResourceIndexProps, FilterDefinition } from '@/types';
import { DynamicTable, Pagination } from './dynamic-table';

type DynamicIndexProps = ResourceIndexProps & {
    createUrl?: string;
    editUrlTemplate?: string;
    showUrlTemplate?: string;
    onBulkAction?: (action: string, ids: (string | number)[]) => void;
};

export function DynamicIndex({
    resource,
    data,
    filters: activeFilters = {},
    sort,
    direction,
    createUrl,
    showUrlTemplate,
}: DynamicIndexProps) {
    const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
    const [searchValue, setSearchValue] = useState(activeFilters?.search ?? '');

    const navigateWithParams = useCallback(
        (params: Record<string, unknown>) => {
            const currentParams = {
                search: activeFilters?.search ?? undefined,
                sort,
                direction,
                ...activeFilters,
            };

            const merged = { ...currentParams, ...params };

            // Remove empty values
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

    const debouncedSearch = useDebouncedCallback((value: string) => {
        navigateWithParams({ search: value || undefined, page: undefined });
    }, 300);

    const handleSearch = (value: string) => {
        setSearchValue(value);
        debouncedSearch(value);
    };

    const handleSort = (column: string) => {
        const newDirection = sort === column && direction === 'asc' ? 'desc' : 'asc';
        navigateWithParams({ sort: column, direction: newDirection, page: undefined });
    };

    const handlePageChange = (page: number) => {
        navigateWithParams({ page });
    };

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            const allIds = data.data.map((row: Record<string, unknown>) => row.id as string | number);
            setSelectedIds(allIds);
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectRow = (id: string | number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((selectedId) => selectedId !== id),
        );
    };

    const handleRowClick = (row: Record<string, unknown>) => {
        if (showUrlTemplate) {
            const url = showUrlTemplate
                .replace(':slug', String(row.slug ?? ''))
                .replace(':id', String(row.id));
            router.get(url);
        }
    };

    const handleFilter = (name: string, value: string | null) => {
        navigateWithParams({
            [`filter[${name}]`]: value || undefined,
            page: undefined,
        });
    };

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                    {/* Search */}
                    {resource.searchable && (
                        <div className="relative max-w-sm flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder={`Search ${resource.pluralLabel.toLowerCase()}...`}
                                value={searchValue as string}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="pl-9"
                            />
                            {searchValue && (
                                <button
                                    type="button"
                                    onClick={() => handleSearch('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    )}

                    {/* Filters */}
                    {resource.filters?.map((filter: FilterDefinition) => (
                        <FilterControl
                            key={filter.name}
                            filter={filter}
                            value={activeFilters?.[filter.name] ?? null}
                            onChange={(value) => handleFilter(filter.name, value)}
                        />
                    ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    {selectedIds.length > 0 && (
                        <span className="text-sm text-muted-foreground">
                            {selectedIds.length} selected
                        </span>
                    )}
                    {createUrl && (
                        <Button asChild>
                            <a href={createUrl}>
                                <Plus className="h-4 w-4" />
                                Add {resource.singularLabel}
                            </a>
                        </Button>
                    )}
                </div>
            </div>

            {/* Table */}
            <DynamicTable
                columns={resource.columns}
                data={data}
                sort={sort}
                direction={direction}
                selectedIds={selectedIds}
                onSort={handleSort}
                onSelectAll={handleSelectAll}
                onSelectRow={handleSelectRow}
                onRowClick={showUrlTemplate ? handleRowClick : undefined}
            />

            {/* Pagination */}
            <Pagination data={data} onPageChange={handlePageChange} />
        </div>
    );
}

function FilterControl({
    filter,
    value,
    onChange,
}: {
    filter: FilterDefinition;
    value: string | string[] | null;
    onChange: (value: string | null) => void;
}) {
    if (filter.type === 'select' && filter.options) {
        return (
            <Select
                value={String(value ?? '')}
                onValueChange={(val) => onChange(val === 'all' ? null : val)}
            >
                <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder={filter.label} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All {filter.label}</SelectItem>
                    {filter.options.map((option: { label: string; value: string }) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        );
    }

    return null;
}
