import { router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    Building2,
    Clock,
    FileText,
    FolderOpen,
    LayoutDashboard,
    LayoutGrid,
    type LucideIcon,
    LogOut,
    MessageSquare,
    Receipt,
    Users,
    UsersRound,
    Video,
    Wallet,
} from 'lucide-react';
import { Toaster } from 'sonner';
import { leave as leavePortal } from '@/actions/App/Http/Controllers/Portal/PortalController';
import { AppContent } from '@/components/app-content';
import AppLogo from '@/components/app-logo';
import { AppShell } from '@/components/app-shell';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavGroupData } from '@/types';

const iconMap: Record<string, LucideIcon> = {
    'bar-chart-3': BarChart3,
    'book-open': BookOpen,
    clock: Clock,
    'file-text': FileText,
    'folder-open': FolderOpen,
    'layout-dashboard': LayoutDashboard,
    'layout-grid': LayoutGrid,
    'message-square': MessageSquare,
    receipt: Receipt,
    users: Users,
    'users-round': UsersRound,
    video: Video,
    wallet: Wallet,
};

function resolveIcon(name?: string): LucideIcon | undefined {
    return name ? iconMap[name] : undefined;
}

function PortalSidebar() {
    const { portal_client_name, portal_nav } = usePage<{
        portal_client_name: string;
        portal_nav: NavGroupData[];
    }>().props;

    function handleLeave() {
        router.delete(leavePortal().url);
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <span>
                                <AppLogo />
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup className="px-2 py-0">
                    <div className="flex w-full items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Building2 className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium leading-tight">
                                {portal_client_name}
                            </span>
                            <span className="text-xs text-muted-foreground">Client Portal</span>
                        </span>
                    </div>
                </SidebarGroup>

                {portal_nav.map((group) => (
                    <NavMain
                        key={group.label}
                        label={group.label}
                        items={group.items.map((item) => ({
                            title: item.title,
                            href: item.href,
                            icon: resolveIcon(item.icon),
                        }))}
                    />
                ))}
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onClick={handleLeave}
                            className="text-muted-foreground hover:text-foreground"
                            tooltip={{ children: 'Leave Portal' }}
                        >
                            <LogOut className="size-4" />
                            <span>Leave Portal</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

type Props = {
    children: React.ReactNode;
};

export default function PortalSidebarLayout({ children }: Props) {
    return (
        <AppShell variant="sidebar">
            <PortalSidebar />
            <AppContent variant="sidebar" className="overflow-x-hidden">
                {children}
            </AppContent>
            <Toaster position="top-right" />
        </AppShell>
    );
}
