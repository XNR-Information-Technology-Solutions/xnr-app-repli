<?php

namespace App\Enums;

enum Tool: string
{
    case ProjectManagement = 'project_management';
    case Meetings = 'meetings';
    case Invoicing = 'invoicing';
    case TimeTracking = 'time_tracking';
    case FileManagement = 'file_management';
    case Expenses = 'expenses';
    case Proposals = 'proposals';
    case Communication = 'communication';

    public function label(): string
    {
        return match ($this) {
            self::ProjectManagement => 'Project Management',
            self::Meetings => 'Meetings & Notes',
            self::Invoicing => 'Invoicing & Billing',
            self::TimeTracking => 'Time Tracking',
            self::FileManagement => 'File Management',
            self::Expenses => 'Expenses',
            self::Proposals => 'Proposals & Contracts',
            self::Communication => 'Communication',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::ProjectManagement => 'Project and task management with team collaboration tools.',
            self::Meetings => 'Schedule meetings, record notes, and track action items with your team and client.',
            self::Invoicing => 'Invoice creation, billing, and payment tracking.',
            self::TimeTracking => 'Track billable hours, timesheets, and project time across your team.',
            self::FileManagement => 'File storage, organization, and sharing.',
            self::Expenses => 'Track project costs, software subscriptions, and billable expenses.',
            self::Proposals => 'Proposal creation and contract management.',
            self::Communication => 'Team and client communication — messages, announcements, and updates.',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::ProjectManagement => 'layout-dashboard',
            self::Meetings => 'video',
            self::Invoicing => 'receipt',
            self::TimeTracking => 'clock',
            self::FileManagement => 'folder-open',
            self::Expenses => 'wallet',
            self::Proposals => 'file-text',
            self::Communication => 'message-square',
        };
    }

    public function routeName(): string
    {
        return 'tools.'.str_replace('_', '-', $this->value);
    }

    public function portalRouteName(): string
    {
        return 'portal.tools.'.str_replace('_', '-', $this->value);
    }

    /**
     * All tabs available for this tool (key => label).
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
            self::Meetings => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'meetings', 'label' => 'Meetings'],
                ['key' => 'notes', 'label' => 'Notes'],
                ['key' => 'action-items', 'label' => 'Action Items'],
            ],
            self::Invoicing => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'invoices', 'label' => 'Invoices'],
                ['key' => 'payments', 'label' => 'Payments'],
                ['key' => 'clients', 'label' => 'Clients'],
                ['key' => 'reports', 'label' => 'Reports'],
            ],
            self::TimeTracking => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'entries', 'label' => 'Time Entries'],
                ['key' => 'timesheets', 'label' => 'Timesheets'],
                ['key' => 'reports', 'label' => 'Reports'],
                ['key' => 'billing', 'label' => 'Billing'],
            ],
            self::FileManagement => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'files', 'label' => 'Files'],
                ['key' => 'folders', 'label' => 'Folders'],
                ['key' => 'shared', 'label' => 'Shared'],
                ['key' => 'recent', 'label' => 'Recent'],
            ],
            self::Expenses => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'expenses', 'label' => 'Expenses'],
                ['key' => 'categories', 'label' => 'Categories'],
                ['key' => 'reports', 'label' => 'Reports'],
            ],
            self::Proposals => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'proposals', 'label' => 'Proposals'],
                ['key' => 'contracts', 'label' => 'Contracts'],
                ['key' => 'templates', 'label' => 'Templates'],
            ],
            self::Communication => [
                ['key' => 'overview', 'label' => 'Overview'],
                ['key' => 'messages', 'label' => 'Messages'],
                ['key' => 'announcements', 'label' => 'Announcements'],
                ['key' => 'activity', 'label' => 'Activity'],
            ],
        };
    }
}
