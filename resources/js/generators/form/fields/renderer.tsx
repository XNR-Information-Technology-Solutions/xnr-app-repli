/**
 * Field Renderer — the registry.
 *
 * To add a new field type:
 *   1. Create a new file in this folder (e.g. rich-text.tsx)
 *   2. Add one line to fieldRegistry below
 *
 * Config comes from the backend (ResourceDefinition::toForm()).
 * Nothing is hardcoded — the backend drives every field.
 */

import type { FieldDefinition } from '@/types';
import { DateField } from './date';
import { NumberField } from './number';
import { SelectField } from './select';
import { TextField } from './text';
import { TextareaField } from './textarea';
import { ToggleField } from './toggle';

export type FieldProps = {
    field: FieldDefinition;
    value: unknown;
    onChange: (name: string, value: unknown) => void;
    error?: string;
};

// ─── Registry ──────────────────────────────────────────────────────────────
// Add new field types here. One line per type.

const fieldRegistry: Record<string, React.ComponentType<FieldProps>> = {
    text: TextField,
    email: TextField,
    password: TextField,
    tel: TextField,
    url: TextField,
    textarea: TextareaField,
    select: SelectField,
    multiselect: SelectField,
    number: NumberField,
    currency: NumberField,
    date: DateField,
    datetime: DateField,
    toggle: ToggleField,
    checkbox: ToggleField,
};

// ─── Renderer ──────────────────────────────────────────────────────────────

export function FieldRenderer({ field, value, onChange, error }: FieldProps) {
    if (field.type === 'hidden') {
        return <input type="hidden" name={field.name} value={String(value ?? '')} />;
    }

    const Component = fieldRegistry[field.type] ?? TextField;

    return <Component field={field} value={value} onChange={onChange} error={error} />;
}
