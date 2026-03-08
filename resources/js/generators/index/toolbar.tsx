/**
 * Toolbar — search bar + filter controls + create button.
 *
 * Everything here is driven by the backend config:
 * - Search: only shows if ResourceDefinition::searchable() returns true
 * - Filters: built from ResourceDefinition::filters() — each filter is its own control
 * - Create button: URL comes from the controller, not hardcoded
 */

import { router } from '@inertiajs/react';
import { Plus, Search, X } from 'lucide-react';
import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebouncedCallback } from '@/hooks/use-debounce';
import type { FilterDefinition } from '@/types';

export type ToolbarProps = {
    singularLabel: string;
    pluralLabel: string;
    searchable: boolean;
    filters: FilterDefinition[];
    activeFilters: Record<string, string | string[] | undefined>;
    sort?: string;
    direction?: 'asc' | 'desc';
    selectedCount: number;
    createUrl?: string;
};

export function Toolbar({
    singularLabel,
    pluralLabel,
    searchable,
    filters,
    activeFilters,
    sort,
    direction,
    selectedCount,
    createUrl,
}: ToolbarProps) {
    const [searchValue, setSearchValue] = useState(activeFilters?.search ?? '');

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

    const debouncedSearch = useDebouncedCallback((value: string) => {
        navigate({ search: value || undefined, page: undefined });
    }, 300);

    const handleSearch = (value: string) => {
        setSearchValue(value);
        debouncedSearch(value);
    };

    const handleFilter = (name: string, value: string | null) => {
        navigate({ [`filter[${name}]`]: value || undefined, page: undefined });
    };

    return (
        <div className="flex items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3">
                {/* Search — shown when ResourceDefinition::searchable() is true */}
                {searchable && (
                    <div className="relative max-w-sm flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder={`Search ${pluralLabel.toLowerCase()}...`}
                            value={searchValue as string}
                            onChange={(e) => handleSearch(e.target.value)}
                            className="pl-9"
                        />
                        {searchValue && (
                            <button
                                type="button"
                                onClick={() => handleSearch('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                )}

                {/* Filters — generated from ResourceDefinition::filters() */}
                {filters.map((filter) => (
                    <FilterControl
                        key={filter.name}
                        filter={filter}
                        value={activeFilters?.[`filter[${filter.name}]`] ?? null}
                        onChange={(value) => handleFilter(filter.name, value)}
                    />
                ))}
            </div>

            <div className="flex items-center gap-2">
                {selectedCount > 0 && (
                    <span className="text-sm text-muted-foreground">{selectedCount} selected</span>
                )}
                {createUrl && (
                    <Button asChild>
                        <a href={createUrl}>
                            <Plus className="h-4 w-4" />
                            Add {singularLabel}
                        </a>
                    </Button>
                )}
            </div>
        </div>
    );
}

// ─── Filter Controls ─────────────────────────────────────────────────────────
// To add a new filter UI type, add a case here.

function FilterControl({
    filter,
    value,
    onChange,
}: {
    filter: FilterDefinition;
    value: string | string[] | null | undefined;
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
                    {filter.options.map((option) => (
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
