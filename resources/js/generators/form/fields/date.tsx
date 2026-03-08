/**
 * DateField — handles: date, datetime
 * Config source: DateField::make(), DateField::make()->asDatetime()
 */

import { Input } from '@/components/ui/input';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

export function DateField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            <Input
                id={field.name}
                type={field.type === 'datetime' ? 'datetime-local' : 'date'}
                name={field.name}
                value={String(value ?? '')}
                required={field.required}
                disabled={field.disabled}
                readOnly={field.readonly}
                onChange={(e) => onChange(field.name, e.target.value)}
                aria-invalid={!!error}
            />
        </FieldWrapper>
    );
}
