import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FieldRendererProps } from './field-renderer';

export function NumberFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            <div className="relative">
                {field.prefix && (
                    <span className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm">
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
                    className={field.prefix ? 'pl-7' : undefined}
                />
                {field.suffix && (
                    <span className="text-muted-foreground pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm">
                        {field.suffix}
                    </span>
                )}
            </div>
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
