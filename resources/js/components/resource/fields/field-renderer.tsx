import type { FieldDefinition } from '@/types';
import { DateFieldInput } from './date-field';
import { NumberFieldInput } from './number-field';
import { SelectFieldInput } from './select-field';
import { TextFieldInput } from './text-field';
import { TextareaFieldInput } from './textarea-field';
import { ToggleFieldInput } from './toggle-field';

type FieldRendererProps = {
    field: FieldDefinition;
    value: unknown;
    onChange: (name: string, value: unknown) => void;
    error?: string;
};

const fieldComponentMap: Record<string, React.ComponentType<FieldRendererProps>> = {
    text: TextFieldInput,
    email: TextFieldInput,
    password: TextFieldInput,
    tel: TextFieldInput,
    url: TextFieldInput,
    textarea: TextareaFieldInput,
    select: SelectFieldInput,
    multiselect: SelectFieldInput,
    toggle: ToggleFieldInput,
    checkbox: ToggleFieldInput,
    date: DateFieldInput,
    datetime: DateFieldInput,
    number: NumberFieldInput,
    currency: NumberFieldInput,
    hidden: () => null,
};

export function FieldRenderer({ field, value, onChange, error }: FieldRendererProps) {
    const Component = fieldComponentMap[field.type] ?? TextFieldInput;

    if (field.type === 'hidden') {
        return <input type="hidden" name={field.name} value={String(value ?? '')} />;
    }

    return <Component field={field} value={value} onChange={onChange} error={error} />;
}

export type { FieldRendererProps };
