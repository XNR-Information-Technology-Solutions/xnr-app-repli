import { usePage } from '@inertiajs/react';

export type Permissions = {
    /** Can create new records. */
    canCreate: boolean;
    /** Can edit existing records. */
    canUpdate: boolean;
    /** Can delete records. */
    canDelete: boolean;
};

/**
 * Returns the current user's effective permissions for the active context.
 *
 * Dev context (no readOnly argument):
 *   Reads `workspace_role` from shared Inertia props set by RequireWorkspaceContext.
 *   Superadmin and Admin have no workspace_role prop — they receive full access.
 *
 * Portal context (pass the readOnly prop from the page):
 *   Derives permissions from readOnly. Portal clients can never delete regardless of role.
 *
 * @example Dev page
 *   const { canCreate, canUpdate, canDelete } = usePermissions();
 *
 * @example Portal page
 *   const { canCreate, canUpdate, canDelete } = usePermissions(readOnly);
 */
export function usePermissions(readOnly?: boolean): Permissions {
    const { workspace_role } = usePage().props;

    // Portal context — readOnly is explicitly passed by PortalPluginController.
    if (readOnly !== undefined) {
        return {
            canCreate: !readOnly,
            canUpdate: !readOnly,
            canDelete: false, // Portal clients can never delete.
        };
    }

    // Dev context — derive from workspace_role.
    // When workspace_role is absent the user is Superadmin or Admin (full access).
    switch (workspace_role) {
        case 'manager':
            return { canCreate: true, canUpdate: true, canDelete: true };
        case 'editor':
            return { canCreate: true, canUpdate: true, canDelete: false };
        case 'viewer':
            return { canCreate: false, canUpdate: false, canDelete: false };
        default:
            // Superadmin / Admin — no role prop shared.
            return { canCreate: true, canUpdate: true, canDelete: true };
    }
}
