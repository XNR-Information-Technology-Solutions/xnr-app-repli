import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FieldRendererProps } from './field-renderer';

export function TextFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            <Input
                id={field.name}
                type={field.type === 'tel' ? 'tel' : field.type === 'url' ? 'url' : field.type === 'email' ? 'email' : field.type === 'password' ? 'password' : 'text'}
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
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
