/**
 * TableFilters — reusable client-side filter bar.
 *
 * Supports two visual formats:
 *   - 'toggle'  → segmented button group (e.g. All / Today / This Week / Month)
 *   - 'select'  → dropdown (e.g. a month picker)
 *
 * Filters can be conditionally shown using `dependsOn`:
 *   { filter: 'period', value: 'month' } → only render when period === 'month'
 *
 * Usage:
 *   <TableFilters
 *       filters={[
 *           { name: 'period', label: 'Period', type: 'toggle', options: [...] },
 *           { name: 'month',  label: 'Month',  type: 'select', options: [...],
 *             dependsOn: { filter: 'period', value: 'month' } },
 *       ]}
 *       activeFilters={{ period: 'all', month: '2025-01' }}
 *       onChange={(name, value) => { ... }}
 *   />
 */

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FilterDefinition } from '@/types';

type TableFiltersProps = {
    filters: FilterDefinition[];
    activeFilters: Record<string, string | null | undefined>;
    onChange: (name: string, value: string | null) => void;
};

export function TableFilters({ filters, activeFilters, onChange }: TableFiltersProps) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {filters.map((filter) => {
                if (filter.dependsOn) {
                    const depValue = activeFilters[filter.dependsOn.filter];
                    if (depValue !== filter.dependsOn.value) {
                        return null;
                    }
                }

                return (
                    <FilterControl
                        key={filter.name}
                        filter={filter}
                        value={activeFilters[filter.name] ?? null}
                        onChange={(value) => onChange(filter.name, value)}
                    />
                );
            })}
        </div>
    );
}

type FilterControlProps = {
    filter: FilterDefinition;
    value: string | null | undefined;
    onChange: (value: string | null) => void;
};

export function FilterControl({ filter, value, onChange }: FilterControlProps) {
    if (filter.type === 'toggle' && filter.options) {
        return (
            <div className="flex items-center gap-1">
                {filter.options.map((option) => (
                    <Button
                        key={option.value}
                        size="sm"
                        variant={value === option.value ? 'default' : 'outline'}
                        onClick={() => onChange(option.value)}
                    >
                        {option.label}
                    </Button>
                ))}
            </div>
        );
    }

    if (filter.type === 'select' && filter.options) {
        // '__all__' is a sentinel meaning "no filter selected" (maps to null).
        // We avoid passing '' to Select.value because Radix forbids empty-string
        // values on SelectItem, which would conflict with the placeholder state.
        const selectValue = value || '__all__';
        return (
            <Select
                value={selectValue}
                onValueChange={(val) => onChange(val === '__all__' ? null : val)}
            >
                <SelectTrigger className="h-9 w-44 text-sm">
                    <SelectValue placeholder={filter.placeholder ?? filter.label} />
                </SelectTrigger>
                <SelectContent>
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
