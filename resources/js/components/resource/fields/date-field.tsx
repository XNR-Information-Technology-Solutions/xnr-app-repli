import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FieldRendererProps } from './field-renderer';

export function DateFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="ml-1 text-red-500">*</span>}
            </Label>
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
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
