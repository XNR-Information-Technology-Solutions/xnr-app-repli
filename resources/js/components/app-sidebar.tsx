import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BarChart3,
    BookOpen,
    Bug,
    Building2,
    Clock,
    FileText,
    FolderOpen,
    LayoutDashboard,
    LayoutGrid,
    type LucideIcon,
    Mail,
    MessageSquare,
    Receipt,
    ShieldCheck,
    Users,
    UsersRound,
    Video,
    Wallet,
} from 'lucide-react';
import { index as adminClients } from '@/actions/App/Http/Controllers/Admin/ClientController';
import { index as adminUsers } from '@/actions/App/Http/Controllers/Admin/UserController';
import { index as adminWorkspaces } from '@/actions/App/Http/Controllers/Admin/WorkspaceController';
import { index as invitations } from '@/actions/App/Http/Controllers/InvitationController';
import { destroy as switchWorkspace } from '@/actions/App/Http/Controllers/SelectWorkspaceController';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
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
import { dashboard } from '@/routes';
import type { CurrentWorkspace, NavGroupData, NavItem } from '@/types';
import type { Auth } from '@/types/auth';
import AppLogo from './app-logo';

// Maps icon name strings (from PHP) to Lucide icon components.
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

const footerNavItems: NavItem[] = [
    {
        title: 'Knowledge Base',
        href: '/help',
        icon: BookOpen,
    },
    {
        title: 'Report a Problem',
        href: 'mailto:support@xnr.com',
        icon: Bug,
    },
];

export function AppSidebar() {
    const { auth, nav, currentWorkspace, pendingInvitationsCount, workspaceCount } = usePage<{
        auth: Auth;
        nav: NavGroupData[];
        currentWorkspace: CurrentWorkspace | null;
        pendingInvitationsCount: number;
        workspaceCount: number;
    }>().props;
    const isSuperadmin = auth.user?.role === 'superadmin';

    function handleSwitchWorkspace() {
        router.delete(switchWorkspace().url);
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isSuperadmin ? (
                    <>
                        <NavMain
                            items={[{ title: 'Dashboard', href: dashboard(), icon: LayoutGrid }]}
                        />
                        <NavMain
                            items={[
                                {
                                    title: 'User Management',
                                    href: adminUsers(),
                                    icon: ShieldCheck,
                                },
                                {
                                    title: 'Workspaces',
                                    href: adminWorkspaces(),
                                    icon: Building2,
                                },
                                {
                                    title: 'Clients',
                                    href: adminClients(),
                                    icon: Users,
                                },
                            ]}
                            label="Admin"
                        />
                    </>
                ) : (
                    <>
                        {currentWorkspace && (
                            <SidebarGroup className="px-2 py-0">
                                <button
                                    type="button"
                                    onClick={handleSwitchWorkspace}
                                    className="group flex w-full items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                                >
                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                                        <Building2 className="size-4" />
                                    </span>
                                    <span className="flex min-w-0 flex-col">
                                        <span className="truncate text-sm font-medium leading-tight">
                                            {currentWorkspace.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            Switch workspace
                                        </span>
                                    </span>
                                    <ArrowLeftRight className={`ml-auto size-3.5 shrink-0 text-muted-foreground transition-opacity ${workspaceCount > 1 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                                </button>
                            </SidebarGroup>
                        )}

                        {nav.map((group) => (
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

                        <NavMain
                            items={[
                                {
                                    title: 'Invitations',
                                    href: invitations().url,
                                    icon: Mail,
                                    badge: pendingInvitationsCount > 0 ? pendingInvitationsCount : undefined,
                                },
                            ]}
                            label="Account"
                        />
                    </>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
