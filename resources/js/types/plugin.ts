export type PluginKey =
    | 'project_management'
    | 'crm'
    | 'invoicing'
    | 'team_management'
    | 'file_management'
    | 'analytics'
    | 'proposals'
    | 'knowledge_base';

export type PluginTab = {
    key: string;
    label: string;
};

/** Shape returned by Admin\WorkspaceController@show (the full plugin list with enabled state). */
export type PluginItem = {
    key: PluginKey;
    label: string;
    description: string;
    icon: string;
    enabled: boolean;
    portal_role: 'editor' | 'viewer';
    /** All tabs that exist for this plugin. */
    available_tabs: PluginTab[];
    /** The tabs currently configured for this workspace (subset of available_tabs). */
    tabs: PluginTab[];
};

/** Shape returned by Admin\UserController@index (per-user summary row). */
export type AdminUser = {
    id: number;
    name: string;
    email: string;
    role: string;
};
