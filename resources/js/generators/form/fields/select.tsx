/**
 * SelectField — handles: select, multiselect
 * Config source: SelectField::make()->options([...])
 */

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

export function SelectField({ field, value, onChange, error }: FieldProps) {
    const options = field.options ?? [];

    return (
        <FieldWrapper field={field} error={error}>
            <Select
                value={String(value ?? '')}
                onValueChange={(val) => onChange(field.name, val)}
                disabled={field.disabled}
            >
                <SelectTrigger id={field.name} aria-invalid={!!error}>
                    <SelectValue placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}...`} />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </FieldWrapper>
    );
}
