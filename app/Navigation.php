<?php

namespace App;

use App\Enums\Tool;
use App\Models\Workspace;
use App\ResourceDefinitions\NavGroup;
use App\ResourceDefinitions\NavItem;

class Navigation
{
    /**
     * Build the sidebar nav groups for a workspace based on its enabled tools.
     *
     * @return array<array<string, mixed>>
     */
    public static function forWorkspace(Workspace $workspace): array
    {
        $groups = [];

        // Base platform items every dev always sees.
        $groups[] = NavGroup::make('Platform')->items([
            NavItem::make('Dashboard')->href(route('dashboard'))->icon('layout-grid'),
        ]);

        // One nav item per tools enabled for this workspace.
        $toolItems = $workspace->enabledTools()
            ->map(fn (Tool $tool) => NavItem::make($tool->label())
                ->href(route($tool->routeName()))
                ->icon($tool->icon())
            )
            ->values()
            ->all();

        if (! empty($toolItems)) {
            $groups[] = NavGroup::make('Tools')->items($toolItems);
        }

        return array_map(fn (NavGroup $group) => $group->toArray(), $groups);
    }

    /**
     * Build the sidebar nav groups for the portal view based on enabled workspace tools.
     *
     * @return array<array<string, mixed>>
     */
    public static function forPortal(Workspace $workspace): array
    {
        $groups = [];

        $groups[] = NavGroup::make('Platform')->items([
            NavItem::make('Dashboard')->href(route('portal.dashboard'))->icon('layout-grid'),
        ]);

        $toolItems = $workspace->enabledTools()
            ->map(fn (Tool $tool) => NavItem::make($tool->label())
                ->href(route($tool->portalRouteName()))
                ->icon($tool->icon())
            )
            ->values()
            ->all();

        if (! empty($toolItems)) {
            $groups[] = NavGroup::make('Tools')->items($toolItems);
        }

        return array_map(fn (NavGroup $group) => $group->toArray(), $groups);
    }
}
