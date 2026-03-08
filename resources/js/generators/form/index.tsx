/**
 * FormGenerator — entry point for the form generator.
 *
 * How it works:
 *   1. Backend (ResourceDefinition::toForm()) returns { fields, tabs }
 *   2. This component reads the config and renders the form dynamically
 *   3. If tabs exist → TabGenerator slices fields per tab
 *   4. Fields are laid out by FieldGrid → each field dispatched by FieldRenderer
 *   5. Submit/cancel handled by FormActions
 *
 * Nothing is hardcoded. Add a field on the backend → it appears in the UI.
 */

import { TabGenerator } from '@/generators/tab';
import type { FieldDefinition, TabDefinition } from '@/types';
import { FieldGrid } from './field-grid';
import { FormActions } from './form-actions';

export type FormGeneratorProps = {
    fields: FieldDefinition[];
    tabs: TabDefinition[];
    values: Record<string, unknown>;
    errors: Record<string, string>;
    onChange: (name: string, value: unknown) => void;
    onSubmit: (e: React.FormEvent) => void;
    processing?: boolean;
    submitLabel?: string;
    cancelUrl?: string;
};

export function FormGenerator({
    fields,
    tabs,
    values,
    errors,
    onChange,
    onSubmit,
    processing = false,
    submitLabel = 'Save',
    cancelUrl,
}: FormGeneratorProps) {
    const hasTabs = tabs.length > 0;

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            {hasTabs ? (
                <TabGenerator tabs={tabs}>
                    {(activeTab) => {
                        // Fields with no tab assigned default to the first tab
                        const tabFields = fields.filter((field) => {
                            const fieldTab = field.tab ?? tabs[0]?.key;
                            return fieldTab === activeTab;
                        });

                        return (
                            <FieldGrid
                                fields={tabFields}
                                values={values}
                                errors={errors}
                                onChange={onChange}
                            />
                        );
                    }}
                </TabGenerator>
            ) : (
                <FieldGrid fields={fields} values={values} errors={errors} onChange={onChange} />
            )}

            <FormActions
                processing={processing}
                submitLabel={submitLabel}
                cancelUrl={cancelUrl}
            />
        </form>
    );
}
