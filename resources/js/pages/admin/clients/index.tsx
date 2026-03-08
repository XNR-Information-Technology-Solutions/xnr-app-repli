import { Head, useForm } from '@inertiajs/react';
import { Building2, Plus } from 'lucide-react';
import { useState } from 'react';
import { index as clientsIndex, store as storeClient } from '@/actions/App/Http/Controllers/Admin/ClientController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { IndexGenerator } from '@/generators/index';
import { SidePanelGenerator } from '@/generators/side-panel';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, ResourceIndexProps, SidePanelDefinition } from '@/types';

const panels: SidePanelDefinition[] = [
    {
        key: 'create',
        title: 'New Client',
        description: 'Add a new client.',
        side: 'right',
        size: 'md',
    },
];

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Admin', href: '#' },
    { title: 'Clients', href: clientsIndex().url },
];

type CreateForm = {
    name: string;
    email: string;
    phone: string;
    website: string;
    address: string;
    industry: string;
    notes: string;
};

export default function AdminCompaniesIndex({ resource, data: rows, filters, sort, direction }: ResourceIndexProps) {
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<CreateForm>({
        name: '',
        email: '',
        phone: '',
        website: '',
        address: '',
        industry: '',
        notes: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        post(storeClient().url, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients — Admin" />

            <div className="flex flex-col gap-6 p-6">
                {/* Header */}
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Building2 className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">Clients</h1>
                            <p className="text-sm text-muted-foreground">
                                Manage clients and assign dev team members.
                            </p>
                        </div>
                    </div>

                    <SidePanelGenerator
                        panel={panels[0]}
                        open={open}
                        onOpenChange={setOpen}
                        trigger={
                            <Button size="sm" className="gap-1.5">
                                <Plus className="size-4" />
                                New Client
                            </Button>
                        }
                    >
                        <form onSubmit={submit} className="flex flex-col gap-4">
                            <FormField label="Name" required error={errors.name}>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Acme Corp"
                                    autoFocus
                                />
                            </FormField>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Email" error={errors.email}>
                                    <Input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="contact@acme.com"
                                    />
                                </FormField>
                                <FormField label="Phone" error={errors.phone}>
                                    <Input
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        placeholder="+1 555 0100"
                                    />
                                </FormField>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="Website" error={errors.website}>
                                    <Input
                                        value={data.website}
                                        onChange={(e) => setData('website', e.target.value)}
                                        placeholder="https://acme.com"
                                    />
                                </FormField>
                                <FormField label="Industry" error={errors.industry}>
                                    <Input
                                        value={data.industry}
                                        onChange={(e) => setData('industry', e.target.value)}
                                        placeholder="Technology"
                                    />
                                </FormField>
                            </div>

                            <FormField label="Address" error={errors.address}>
                                <Input
                                    value={data.address}
                                    onChange={(e) => setData('address', e.target.value)}
                                    placeholder="123 Main St, City"
                                />
                            </FormField>

                            <FormField label="Notes" error={errors.notes}>
                                <Input
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Optional internal notes"
                                />
                            </FormField>

                            <div className="flex justify-end gap-2 pt-2">
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    Create Client
                                </Button>
                            </div>
                        </form>
                    </SidePanelGenerator>
                </div>

                {/* Table */}
                <IndexGenerator
                    resource={resource}
                    data={rows}
                    activeFilters={filters}
                    sort={sort}
                    direction={direction}
                />
            </div>
        </AppLayout>
    );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FormField({
    label,
    required,
    error,
    children,
}: {
    label: string;
    required?: boolean;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label>
                {label}
                {required && <span className="ml-0.5 text-destructive">*</span>}
            </Label>
            {children}
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
