import { Head, useForm } from '@inertiajs/react';
import Heading from '@/components/heading';
import { FormGenerator } from '@/generators/form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, FieldDefinition, ResourceFormProps } from '@/types';

type FormValue = Blob | File | string | Date | boolean | number | null | undefined;

export default function ResourceCreate({ resource }: ResourceFormProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: resource.pluralLabel, href: resource.indexUrl ?? `/${resource.name}` },
        { title: `New ${resource.singularLabel}`, href: window.location.pathname },
    ];

    // Build initial values from field defaults — driven by backend config
    const initialValues: Record<string, FormValue> = {};
    resource.fields.forEach((field: FieldDefinition) => {
        initialValues[field.name] = (field.defaultValue as FormValue) ?? '';
    });

    const form = useForm(initialValues);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(resource.storeUrl ?? `/${resource.name}`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`New ${resource.singularLabel}`} />
            <div className="mx-auto w-full max-w-4xl space-y-6 p-4">
                <Heading
                    title={`New ${resource.singularLabel}`}
                    description={`Create a new ${resource.singularLabel.toLowerCase()}.`}
                />
                <FormGenerator
                    fields={resource.fields}
                    tabs={resource.tabs ?? []}
                    values={form.data as Record<string, unknown>}
                    errors={form.errors as Record<string, string>}
                    onChange={(name, value) => form.setData(name, value as FormValue)}
                    onSubmit={handleSubmit}
                    processing={form.processing}
                    submitLabel={`Create ${resource.singularLabel}`}
                    cancelUrl={resource.indexUrl ?? `/${resource.name}`}
                />
            </div>
        </AppLayout>
    );
}
