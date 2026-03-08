/**
 * FieldGrid — responsive grid layout for form fields.
 *
 * Span is controlled by the backend config (Field::span(2), Field::span(3)).
 * The grid is always 3-column on md+. Single column on mobile.
 */

import { cn } from '@/lib/utils';
import type { FieldDefinition } from '@/types';
import { FieldRenderer } from './fields/renderer';

type FieldGridProps = {
    fields: FieldDefinition[];
    values: Record<string, unknown>;
    errors: Record<string, string>;
    onChange: (name: string, value: unknown) => void;
};

export function FieldGrid({ fields, values, errors, onChange }: FieldGridProps) {
    return (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-3">
            {fields.map((field) => (
                <div
                    key={field.name}
                    className={cn(
                        field.span === 3 && 'md:col-span-3',
                        field.span === 2 && 'md:col-span-2',
                        (!field.span || field.span === 1) && 'md:col-span-1',
                    )}
                >
                    <FieldRenderer
                        field={field}
                        value={values[field.name]}
                        onChange={onChange}
                        error={errors[field.name]}
                    />
                </div>
            ))}
        </div>
    );
}
