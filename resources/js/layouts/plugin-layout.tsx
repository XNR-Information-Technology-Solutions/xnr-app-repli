import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { TabGenerator } from '@/generators/tab';
import AppLayout from '@/layouts/app-layout';
import PortalSidebarLayout from '@/layouts/portal-sidebar-layout';
import { dashboard } from '@/routes';
import type { BreadcrumbItem, TabDefinition } from '@/types';

type PluginLayoutProps = {
    title: string;
    description: string;
    icon: ReactNode;
    tabs: TabDefinition[];
    children: (activeTab: string) => ReactNode;
};

export default function PluginLayout({ title, description, icon, tabs, children }: PluginLayoutProps) {
    const isPortal = Boolean(usePage().props.portal_nav);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: dashboard().url },
        { title: title, href: '#' },
    ];

    const inner = (
        <>
            <Head title={title} />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto p-6">
                <div className="flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-card text-muted-foreground">
                        {icon}
                    </span>
                    <div className="flex flex-col gap-1">
                        <h1 className="text-lg font-semibold">{title}</h1>
                        <p className="text-sm text-muted-foreground">{description}</p>
                    </div>
                </div>
                <TabGenerator tabs={tabs}>{children}</TabGenerator>
            </div>
        </>
    );

    if (isPortal) {
        return <PortalSidebarLayout>{inner}</PortalSidebarLayout>;
    }

    return <AppLayout breadcrumbs={breadcrumbs}>{inner}</AppLayout>;
}
