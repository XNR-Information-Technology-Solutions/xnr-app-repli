import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { FieldRendererProps } from './field-renderer';

export function ToggleFieldInput({ field, value, onChange, error }: FieldRendererProps) {
    const isChecked = Boolean(value);

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    role="switch"
                    id={field.name}
                    aria-checked={isChecked}
                    aria-invalid={!!error}
                    disabled={field.disabled}
                    onClick={() => onChange(field.name, !isChecked)}
                    className={cn(
                        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
                        isChecked ? 'bg-primary' : 'bg-input',
                    )}
                >
                    <span
                        className={cn(
                            'pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform',
                            isChecked ? 'translate-x-4' : 'translate-x-0',
                        )}
                    />
                </button>
                <Label htmlFor={field.name} className="cursor-pointer">
                    {field.label}
                </Label>
            </div>
            {field.helperText && !error && (
                <p className="text-muted-foreground text-xs">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
