export type ColumnDefinition = {
    name: string;
    label: string;
    type: string;
    sortable?: boolean;
    searchable?: boolean;
    filterable?: boolean;
    toggleable?: boolean;
    visible?: boolean;
    align?: 'left' | 'center' | 'right';
    width?: string;
    badgeColors?: Record<string, string>;
    dateFormat?: string;
    prefix?: string;
    suffix?: string;
    relation?: string;
    filterOptions?: { label: string; value: string }[];
};

export type FieldDefinition = {
    name: string;
    type: string;
    label: string;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    tab?: string;
    span?: number;
    helperText?: string;
    defaultValue?: unknown;
    visibleOn?: 'create' | 'edit' | 'both';
    rules?: string[];
    options?: { label: string; value: string }[];
    multiple?: boolean;
    min?: number;
    max?: number;
    step?: number;
    prefix?: string;
    suffix?: string;
};

export type TabDefinition = {
    key: string;
    label: string;
    icon?: string;
    badge?: string | number;
};

export type SidePanelDefinition = {
    key: string;
    title: string;
    description?: string;
    side?: 'left' | 'right' | 'top' | 'bottom';
    size?: 'sm' | 'md' | 'lg';
};

export type ActionDefinition = {
    name: string;
    label: string;
    icon?: string;
    variant?: string;
    confirm?: string;
    url?: string;
    method?: string;
    bulk?: boolean;
    row?: boolean;
};

export type FilterDefinition = {
    name: string;
    label: string;
    /** 'select' = dropdown, 'toggle' = segmented button group */
    type: 'select' | 'toggle' | string;
    placeholder?: string;
    options?: { label: string; value: string }[];
    /** Only show this filter when another filter has a specific value */
    dependsOn?: { filter: string; value: string };
};

export type PaginatedData<T = Record<string, unknown>> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type ResourceIndexConfig = {
    name: string;
    singularLabel: string;
    pluralLabel: string;
    columns: ColumnDefinition[];
    actions: ActionDefinition[];
    filters: FilterDefinition[];
    searchable: boolean;
    /** Injected by the backend controller — never hardcoded on the frontend */
    createUrl?: string;
    showUrl?: string;
};

export type ResourceFormConfig = {
    name: string;
    singularLabel: string;
    pluralLabel: string;
    fields: FieldDefinition[];
    tabs: TabDefinition[];
    indexUrl?: string;
    storeUrl?: string;
    updateUrl?: string;
};

export type ResourceIndexProps = {
    resource: ResourceIndexConfig;
    data: PaginatedData;
    filters?: Record<string, string | string[] | undefined>;
    sort?: string;
    direction?: 'asc' | 'desc';
};

export type ResourceFormProps = {
    resource: ResourceFormConfig;
    data?: Record<string, unknown>;
};
