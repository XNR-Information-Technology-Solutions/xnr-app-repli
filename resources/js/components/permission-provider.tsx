/**
 * PermissionProvider — the single source of truth for action permissions on plugin pages.
 *
 * ALWAYS use this on every plugin page. Never pass readOnly, canCreate, canDelete,
 * or canUpdate as props through a component tree — let the context supply them.
 *
 * Dev page (reads workspace_role from shared Inertia props automatically):
 *   <PermissionProvider>
 *       <PluginLayout ...>{renderTab}</PluginLayout>
 *   </PermissionProvider>
 *
 * Portal page (derives from the readOnly prop sent by PortalPluginController):
 *   <PermissionProvider readOnly={readOnly}>
 *       <PluginLayout ...>{renderTab}</PluginLayout>
 *   </PermissionProvider>
 *
 * Inside any descendant:
 *   <CreateButton onClick={openNew}>New Record</CreateButton>
 *   <DeleteIconButton onClick={() => handleDelete(item)} />
 *   const { canCreate, canUpdate, canDelete } = usePermissionContext();
 *
 * See docs/permissions.md for the full permission matrix and usage guide.
 */
import { Trash2 } from 'lucide-react';
import { createContext, useContext } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import type { Permissions } from '@/hooks/use-permissions';

// Defaults to full access so components outside a provider are never silently locked.
const PermissionContext = createContext<Permissions>({
    canCreate: true,
    canUpdate: true,
    canDelete: true,
});

/**
 * Wrap a plugin page (or any section) with this provider once.
 *
 * Dev pages — omit readOnly entirely:
 *   <PermissionProvider> ... </PermissionProvider>
 *
 * Portal pages — pass the readOnly prop from PortalPluginController:
 *   <PermissionProvider readOnly={readOnly}> ... </PermissionProvider>
 *
 * Every descendant can then call usePermissionContext() or use
 * CreateButton / DeleteIconButton without receiving any props.
 */
export function PermissionProvider({ readOnly, children }: { readOnly?: boolean; children: ReactNode }) {
    const permissions = usePermissions(readOnly);

    return <PermissionContext.Provider value={permissions}>{children}</PermissionContext.Provider>;
}

/**
 * Read canCreate / canUpdate / canDelete inside any descendant of PermissionProvider.
 */
export function usePermissionContext(): Permissions {
    return useContext(PermissionContext);
}

/**
 * A drop-in replacement for <Button> that renders nothing when canCreate is false.
 * Accepts all standard Button props.
 *
 * @example
 *   <CreateButton size="sm" onClick={openNew}>
 *       <Plus className="mr-1.5 size-4" />
 *       New Record
 *   </CreateButton>
 */
export function CreateButton({ children, ...props }: ComponentProps<typeof Button>) {
    const { canCreate } = usePermissionContext();

    if (!canCreate) {
        return null;
    }

    return <Button {...props}>{children}</Button>;
}

/**
 * A standard ghost trash icon button that renders nothing when canDelete is false.
 *
 * @example
 *   <DeleteIconButton onClick={() => handleDelete(item)} />
 */
export function DeleteIconButton({ onClick, className }: { onClick: () => void; className?: string }) {
    const { canDelete } = usePermissionContext();

    if (!canDelete) {
        return null;
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            className={`size-7 text-destructive hover:text-destructive${className ? ` ${className}` : ''}`}
            onClick={onClick}
        >
            <Trash2 className="size-3.5" />
        </Button>
    );
}
