export type WorkspaceRole = 'manager' | 'editor' | 'viewer';

export type AdminWorkspace = {
    id: number;
    name: string;
    slug: string;
    status: 'active' | 'inactive';
    dev_count: number;
};

export type WorkspaceDetail = {
    id: number;
    name: string;
    slug: string;
    status: 'active' | 'inactive';
    portal_token: string | null;
    portal_url: string | null;
    portal_token_expires_at: string | null;
};

export type WorkspaceDev = {
    id: number;
    slug: string;
    name: string;
    email: string;
    role: string;
    workspace_role: WorkspaceRole | null;
    status: 'assigned' | 'pending' | 'none';
    invitation_id: number | null;
};

export type PendingInvitation = {
    id: number;
    workspace: {
        id: number;
        name: string;
        status: 'active' | 'inactive';
    };
    invited_at: string;
};

// The workspace currently selected by the logged-in dev (shared via Inertia).
export type CurrentWorkspace = {
    id: number;
    name: string;
};
