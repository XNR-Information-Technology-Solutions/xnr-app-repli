import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FieldRendererProps } from './field-renderer';

export function SelectFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    const options = field.options ?? [];

    return (
        <div className="space-y-2">
            <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="ml-1 text-red-500">*</span>}
            </Label>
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
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
