/**
 * FieldWrapper — shared shell for every field component.
 *
 * Handles the repetitive structure so field components only need to
 * render their actual input control. When adding a new field type,
 * you never have to think about labels, helper text, or error display.
 *
 * Usage:
 *   export function MyField({ field, value, onChange, error }: FieldProps) {
 *       return (
 *           <FieldWrapper field={field} error={error}>
 *               <MyInput ... />
 *           </FieldWrapper>
 *       );
 *   }
 */

import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import type { FieldDefinition } from '@/types';

type FieldWrapperProps = {
    field: FieldDefinition;
    error?: string;
    children: ReactNode;
    /** Pass false for toggle/checkbox — label renders beside the input, not above */
    showLabel?: boolean;
};

export function FieldWrapper({ field, error, children, showLabel = true }: FieldWrapperProps) {
    return (
        <div className="space-y-2">
            {showLabel && (
                <Label htmlFor={field.name}>
                    {field.label}
                    {field.required && <span className="ml-1 text-destructive">*</span>}
                </Label>
            )}
            {children}
            {field.helperText && !error && (
                <p className="text-xs text-muted-foreground">{field.helperText}</p>
            )}
            <InputError message={error} />
        </div>
    );
}
