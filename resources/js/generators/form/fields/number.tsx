/**
 * NumberField — handles: number, currency
 * Config source: NumberField::make(), CurrencyField::make()
 * Supports prefix (e.g. "$") and suffix (e.g. "kg") from the backend config.
 */

import { Input } from '@/components/ui/input';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

export function NumberField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            <div className="relative">
                {field.prefix && (
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {field.prefix}
                    </span>
                )}
                <Input
                    id={field.name}
                    type="number"
                    name={field.name}
                    value={value !== null && value !== undefined ? String(value) : ''}
                    placeholder={field.placeholder}
                    required={field.required}
                    disabled={field.disabled}
                    readOnly={field.readonly}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    onChange={(e) => onChange(field.name, e.target.value === '' ? null : Number(e.target.value))}
                    aria-invalid={!!error}
                    className={field.prefix ? 'pl-7' : field.suffix ? 'pr-10' : undefined}
                />
                {field.suffix && (
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        {field.suffix}
                    </span>
                )}
            </div>
        </FieldWrapper>
    );
}
