/**
 * TextField — handles: text, email, password, tel, url
 * Config source: TextField::make(), EmailField::make(), PhoneField::make(), UrlField::make()
 */

import { Input } from '@/components/ui/input';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

const typeMap: Record<string, string> = {
    email: 'email',
    password: 'password',
    tel: 'tel',
    url: 'url',
};

export function TextField({ field, value, onChange, error }: FieldProps) {
    return (
        <FieldWrapper field={field} error={error}>
            <Input
                id={field.name}
                type={typeMap[field.type] ?? 'text'}
                name={field.name}
                value={String(value ?? '')}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                readOnly={field.readonly}
                maxLength={field.max}
                minLength={field.min}
                onChange={(e) => onChange(field.name, e.target.value)}
                aria-invalid={!!error}
            />
        </FieldWrapper>
    );
}
