import type { Auth } from '@/types/auth';
import type { WorkspaceRole } from '@/types/workspace';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            workspaceCount: number;
            workspace_role?: WorkspaceRole;
            flash: {
                success?: string;
                error?: string;
            };
            [key: string]: unknown;
        };
    }
}
