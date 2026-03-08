<?php

namespace App\Enums;

enum Plugin: string
{
    case ProjectManagement = 'project_management';
    case Crm = 'crm';
    case Invoicing = 'invoicing';
    case TeamManagement = 'team_management';
    case FileManagement = 'file_management';
    case Analytics = 'analytics';
    case Proposals = 'proposals';
    case KnowledgeBase = 'knowledge_base';

    public function label(): string
    {
        return match ($this) {
            self::ProjectManagement => 'Project Management',
            self::Crm => 'Client / CRM',
            self::Invoicing => 'Invoicing & Billing',
            self::TeamManagement => 'Team Management',
            self::FileManagement => 'File Management',
            self::Analytics => 'Reporting & Analytics',
            self::Proposals => 'Proposals & Contracts',
            self::KnowledgeBase => 'Knowledge Base',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::ProjectManagement => 'Project and task management with team collaboration tools.',
            self::Crm => 'Client relationship management and contact tracking.',
            self::Invoicing => 'Invoice creation, billing, and payment tracking.',
            self::TeamManagement => 'Team member management, roles, and permissions.',
            self::FileManagement => 'File storage, organization, and sharing.',
            self::Analytics => 'Reporting dashboards and business analytics.',
            self::Proposals => 'Proposal creation and contract management.',
            self::KnowledgeBase => 'Auto-generated documentation and knowledge base.',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::ProjectManagement => 'layout-dashboard',
            self::Crm => 'users',
            self::Invoicing => 'receipt',
            self::TeamManagement => 'users-round',
            self::FileManagement => 'folder-open',
            self::Analytics => 'bar-chart-3',
            self::Proposals => 'file-text',
            self::KnowledgeBase => 'book-open',
        };
    }

    public function routeName(): string
    {
        return 'plugins.'.str_replace('_', '-', $this->value);
    }

    public function portalRouteName(): string
    {
        return 'portal.plugins.'.str_replace('_', '-', $this->value);
    }

    /**
     * All tabs available for this plugin (key => label).
     *
     * @return array<int, array{key: string, label: string}>
     */
    public function availableTabs(): array
    {
        return match ($this) {
            self::ProjectManagement => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'projects', 'label' => 'Projects'],
                ['key' => 'tasks', 'label' => 'Tasks'],
                ['key' => 'timeline', 'label' => 'Timeline'],
            ],
            self::Crm => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'contacts', 'label' => 'Contacts'],
                ['key' => 'leads', 'label' => 'Leads'],
                ['key' => 'deals', 'label' => 'Deals'],
                ['key' => 'activity', 'label' => 'Activity'],
            ],
            self::Invoicing => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'invoices', 'label' => 'Invoices'],
                ['key' => 'payments', 'label' => 'Payments'],
                ['key' => 'clients', 'label' => 'Clients'],
                ['key' => 'reports', 'label' => 'Reports'],
            ],
            self::TeamManagement => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'members', 'label' => 'Members'],
                ['key' => 'roles', 'label' => 'Roles'],
                ['key' => 'permissions', 'label' => 'Permissions'],
                ['key' => 'activity', 'label' => 'Activity'],
            ],
            self::FileManagement => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'files', 'label' => 'Files'],
                ['key' => 'folders', 'label' => 'Folders'],
                ['key' => 'shared', 'label' => 'Shared'],
                ['key' => 'recent', 'label' => 'Recent'],
            ],
            self::Analytics => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'reports', 'label' => 'Reports'],
                ['key' => 'charts', 'label' => 'Charts'],
                ['key' => 'exports', 'label' => 'Exports'],
            ],
            self::Proposals => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'proposals', 'label' => 'Proposals'],
                ['key' => 'contracts', 'label' => 'Contracts'],
                ['key' => 'templates', 'label' => 'Templates'],
            ],
            self::KnowledgeBase => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'articles', 'label' => 'Articles'],
                ['key' => 'categories', 'label' => 'Categories'],
                ['key' => 'drafts', 'label' => 'Drafts'],
            ],
        };
    }
}
