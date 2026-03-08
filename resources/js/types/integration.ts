export type IntegrationConfigField = {
    key: string;
    label: string;
    type: string;
    required: boolean;
    placeholder: string;
    help: string;
};

export type IntegrationItem = {
    key: string;
    label: string;
    description: string;
    icon: string;
    enabled: boolean;
    is_active: boolean;
    config_fields: IntegrationConfigField[];
    config: Record<string, string>;
};

export type IntegrationCategory = {
    key: string;
    label: string;
    description: string;
    integrations: IntegrationItem[];
};
