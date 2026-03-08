import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { FieldDefinition, TabDefinition } from '@/types';
import { DynamicTabs } from './dynamic-tabs';
import { FieldRenderer } from './fields/field-renderer';

type DynamicFormProps = {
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

export function DynamicForm({
    fields,
    tabs,
    values,
    errors,
    onChange,
    onSubmit,
    processing = false,
    submitLabel = 'Save',
    cancelUrl,
}: DynamicFormProps) {
    const hasTabs = tabs.length > 0;

    if (hasTabs) {
        return (
            <form onSubmit={onSubmit} className="space-y-6">
                <DynamicTabs tabs={tabs}>
                    {(activeTab) => {
                        const tabFields = fields.filter((field) => {
                            // Fields without a tab go in the first tab
                            const fieldTab = field.tab ?? tabs[0]?.key;
                            return fieldTab === activeTab;
                        });

                        return (
                            <FieldGrid fields={tabFields} values={values} errors={errors} onChange={onChange} />
                        );
                    }}
                </DynamicTabs>
                <FormActions
                    processing={processing}
                    submitLabel={submitLabel}
                    cancelUrl={cancelUrl}
                />
            </form>
        );
    }

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            <FieldGrid fields={fields} values={values} errors={errors} onChange={onChange} />
            <FormActions
                processing={processing}
                submitLabel={submitLabel}
                cancelUrl={cancelUrl}
            />
        </form>
    );
}

function FieldGrid({
    fields,
    values,
    errors,
    onChange,
}: {
    fields: FieldDefinition[];
    values: Record<string, unknown>;
    errors: Record<string, string>;
    onChange: (name: string, value: unknown) => void;
}) {
    return (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-3">
            {fields.map((field) => (
                <div
                    key={field.name}
                    className={cn(
                        field.span === 3 && 'md:col-span-3',
                        field.span === 2 && 'md:col-span-2',
                        (!field.span || field.span === 1) && 'md:col-span-1',
                    )}
                >
                    <FieldRenderer
                        field={field}
                        value={values[field.name]}
                        onChange={onChange}
                        error={errors[field.name]}
                    />
                </div>
            ))}
        </div>
    );
}

function FormActions({
    processing,
    submitLabel,
    cancelUrl,
}: {
    processing: boolean;
    submitLabel: string;
    cancelUrl?: string;
}) {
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
