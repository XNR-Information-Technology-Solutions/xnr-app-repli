export type ToolKey =
    | 'project_management'
    | 'meetings'
    | 'invoicing'
    | 'time_tracking'
    | 'file_management'
    | 'expenses'
    | 'proposals'
    | 'communication';

export type ToolTab = {
    key: string;
    label: string;
};

/** Shape returned by Admin\WorkspaceController@show (the full tool list with enabled state). */
export type ToolItem = {
    key: ToolKey;
    label: string;
    description: string;
    icon: string;
    enabled: boolean;
    portal_role: 'editor' | 'viewer';
    /** All tabs that exist for this tool. */
    available_tabs: ToolTab[];
    /** The tabs currently configured for this workspace (subset of available_tabs). */
    tabs: ToolTab[];
};

/** Shape returned by Admin\UserController@index (per-user summary row). */
export type AdminUser = {
    id: number;
    name: string;
    email: string;
    role: string;
};
