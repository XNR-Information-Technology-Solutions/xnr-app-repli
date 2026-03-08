import { Head, useForm } from '@inertiajs/react';
import Heading from '@/components/heading';
import { FormGenerator } from '@/generators/form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, FieldDefinition, ResourceFormProps } from '@/types';

type FormValue = Blob | File | string | Date | boolean | number | null | undefined;

export default function ResourceEdit({ resource, data }: ResourceFormProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: resource.pluralLabel, href: resource.indexUrl ?? `/${resource.name}` },
        { title: `Edit ${resource.singularLabel}`, href: window.location.pathname },
    ];

    // Pre-fill from existing record, fall back to field defaults — all driven by backend config
    const initialValues: Record<string, FormValue> = {};
    resource.fields.forEach((field: FieldDefinition) => {
        initialValues[field.name] = (data?.[field.name] as FormValue) ?? (field.defaultValue as FormValue) ?? '';
    });

    const form = useForm(initialValues);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const updateUrl = resource.updateUrl?.replace(':id', String(data?.id)) ?? `/${resource.name}/${data?.id}`;
        form.put(updateUrl);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${resource.singularLabel}`} />
            <div className="mx-auto w-full max-w-4xl space-y-6 p-4">
                <Heading
                    title={`Edit ${resource.singularLabel}`}
                    description={`Update ${resource.singularLabel.toLowerCase()} details.`}
                />
                <FormGenerator
                    fields={resource.fields}
                    tabs={resource.tabs ?? []}
                    values={form.data as Record<string, unknown>}
                    errors={form.errors as Record<string, string>}
                    onChange={(name, value) => form.setData(name, value as FormValue)}
                    onSubmit={handleSubmit}
                    processing={form.processing}
                    submitLabel={`Update ${resource.singularLabel}`}
                    cancelUrl={resource.indexUrl ?? `/${resource.name}`}
                />
            </div>
        </AppLayout>
    );
}
