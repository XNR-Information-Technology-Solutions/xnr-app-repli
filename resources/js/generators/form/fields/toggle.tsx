/**
 * ToggleField — handles: toggle, checkbox
 * Config source: ToggleField::make()
 *
 * Label renders beside the switch (not above), so showLabel=false on the wrapper.
 * The wrapper still handles helper text and error display.
 */

import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { FieldWrapper } from './field-wrapper';
import type { FieldProps } from './renderer';

export function ToggleField({ field, value, onChange, error }: FieldProps) {
    const isChecked = Boolean(value);

    return (
        <FieldWrapper field={field} error={error} showLabel={false}>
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
                        'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-xs transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        'disabled:cursor-not-allowed disabled:opacity-50',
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
                    {field.required && <span className="ml-1 text-destructive">*</span>}
                </Label>
            </div>
        </FieldWrapper>
    );
}
