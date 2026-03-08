<?php

namespace App;

use App\Enums\Plugin;
use App\Models\Workspace;
use App\ResourceDefinitions\NavGroup;
use App\ResourceDefinitions\NavItem;

class Navigation
{
    /**
     * Build the sidebar nav groups for a workspace based on its enabled plugins.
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

        // One nav item per plugin enabled for this workspace.
        $pluginItems = $workspace->enabledPlugins()
            ->map(fn (Plugin $plugin) => NavItem::make($plugin->label())
                ->href(route($plugin->routeName()))
                ->icon($plugin->icon())
            )
            ->values()
            ->all();

        if (! empty($pluginItems)) {
            $groups[] = NavGroup::make('Plugins')->items($pluginItems);
        }

        return array_map(fn (NavGroup $group) => $group->toArray(), $groups);
    }

    /**
     * Build the sidebar nav groups for the portal view based on enabled workspace plugins.
     *
     * @return array<array<string, mixed>>
     */
    public static function forPortal(Workspace $workspace): array
    {
        $groups = [];

        $groups[] = NavGroup::make('Platform')->items([
            NavItem::make('Dashboard')->href(route('portal.dashboard'))->icon('layout-grid'),
        ]);

        $pluginItems = $workspace->enabledPlugins()
            ->map(fn (Plugin $plugin) => NavItem::make($plugin->label())
                ->href(route($plugin->portalRouteName()))
                ->icon($plugin->icon())
            )
            ->values()
            ->all();

        if (! empty($pluginItems)) {
            $groups[] = NavGroup::make('Plugins')->items($pluginItems);
        }

        return array_map(fn (NavGroup $group) => $group->toArray(), $groups);
    }
}
