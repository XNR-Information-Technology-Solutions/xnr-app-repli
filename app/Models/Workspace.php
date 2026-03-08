<?php

namespace App\Models;

use App\Enums\Plugin;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class Workspace extends Model
{
    /** @use HasFactory<\Database\Factories\WorkspaceFactory> */
    use HasFactory;

    protected $fillable = [
        'client_id',
        'name',
        'slug',
        'status',
        'portal_token',
    ];

    protected static function booted(): void
    {
        static::creating(function (Workspace $workspace): void {
            $base = Str::slug($workspace->slug ?: $workspace->name);
            $slug = $base;
            $counter = 2;
            while (static::query()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$counter++;
            }
            $workspace->slug = $slug;
        });
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    // ─── Relationships ───────────────────────────────────────────────────────────

    /**
     * All projects belonging to this workspace.
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    /**
     * The client this workspace was created for.
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /**
     * Dev users assigned to this workspace by the superadmin.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'workspace_user')->withPivot('role')->withTimestamps();
    }

    /**
     * Invitations sent to devs for this workspace.
     */
    public function invitations(): HasMany
    {
        return $this->hasMany(WorkspaceInvitation::class);
    }

    /**
     * Plugins enabled for this workspace.
     */
    public function workspacePlugins(): HasMany
    {
        return $this->hasMany(WorkspacePlugin::class);
    }

    // ─── Plugin helpers ───────────────────────────────────────────────────────────

    /**
     * Returns all Plugin enum values enabled for this workspace.
     *
     * @return Collection<int, Plugin>
     */
    public function enabledPlugins(): Collection
    {
        return $this->workspacePlugins->pluck('plugin');
    }

    public function hasPlugin(Plugin $plugin): bool
    {
        return $this->workspacePlugins()->where('plugin', $plugin->value)->exists();
    }

    /**
     * Enable a plugin for the workspace. Skips if already enabled.
     */
    public function enablePlugin(Plugin $plugin): void
    {
        $this->workspacePlugins()->firstOrCreate(['plugin' => $plugin->value]);
    }

    /**
     * Disable a plugin for the workspace.
     */
    public function disablePlugin(Plugin $plugin): void
    {
        $this->workspacePlugins()->where('plugin', $plugin->value)->delete();
    }

    /**
     * Returns the configured tabs for an enabled plugin, falling back to all available tabs.
     *
     * @return array<int, array{key: string, label: string}>
     */
    public function pluginTabs(Plugin $plugin): array
    {
        $record = $this->workspacePlugins()->where('plugin', $plugin->value)->first();

        if ($record && ! empty($record->tabs)) {
            return $record->tabs;
        }

        return $plugin->availableTabs();
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────────

    public function isActive(): bool
    {
        return $this->status === 'active';
    }
}
