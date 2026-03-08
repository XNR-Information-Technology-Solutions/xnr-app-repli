import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import type { FieldRendererProps } from './field-renderer';

export function TextareaFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="ml-1 text-red-500">*</span>}
            </Label>
            <textarea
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
                className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-[80px] w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
            />
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
