/**
 * FormActions — the sticky submit / cancel bar at the bottom of every form.
 *
 * submitLabel and cancelUrl come from the controller via Inertia props.
 * No URL is hardcoded here.
 */

import { Button } from '@/components/ui/button';

type FormActionsProps = {
    processing: boolean;
    submitLabel?: string;
    cancelUrl?: string;
};

export function FormActions({ processing, submitLabel = 'Save', cancelUrl }: FormActionsProps) {
    return (
        <div className="flex items-center justify-end gap-3 border-t pt-6">
            {cancelUrl && (
                <Button variant="outline" type="button" asChild>
                    <a href={cancelUrl}>Cancel</a>
                </Button>
            )}
            <Button type="submit" disabled={processing}>
                {processing ? 'Saving...' : submitLabel}
            </Button>
        </div>
    );
}
