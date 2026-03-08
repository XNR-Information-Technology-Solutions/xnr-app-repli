/**
 * TextareaField — handles: textarea
 * Config source: TextareaField::make()
 */

import { Textarea } from '@/components/ui/textarea';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

export function TextareaField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            <Textarea
                id={field.name}
                name={field.name}
                value={String(value ?? '')}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                readOnly={field.readonly}
                maxLength={field.max}
                rows={4}
                onChange={(e) => onChange(field.name, e.target.value)}
                aria-invalid={!!error}
            />
        </FieldWrapper>
    );
}
