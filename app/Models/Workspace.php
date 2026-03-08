<?php

namespace App\Models;

use App\Enums\Tool;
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
        'portal_token_expires_at',
    ];

    protected function casts(): array
    {
        return [
            'portal_token_expires_at' => 'datetime',
        ];
    }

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
     * tools enabled for this workspace.
     */
    public function workspaceTools(): HasMany
    {
        return $this->hasMany(WorkspaceTool::class);
    }

    // ─── Tool helpers ───────────────────────────────────────────────────────────

    /**
     * Returns all tool enum values enabled for this workspace.
     *
     * @return Collection<int, Tool>
     */
    public function enabledTools(): Collection
    {
        return $this->workspaceTools->pluck('tool');
    }

    public function hasTool(Tool $tool): bool
    {
        return $this->workspaceTools()->where('tool', $tool->value)->exists();
    }

    /**
     * Enable a tool for the workspace. Skips if already enabled.
     */
    public function enableTool(Tool $tool): void
    {
        $this->workspaceTools()->firstOrCreate(['tool' => $tool->value]);
    }

    /**
     * Disable a tool for the workspace.
     */
    public function disableTool(Tool $tool): void
    {
        $this->workspaceTools()->where('tool', $tool->value)->delete();
    }

    /**
     * Returns the configured tabs for an enabled tool, falling back to all available tabs.
     *
     * @return array<int, array{key: string, label: string}>
     */
    public function toolTabs(Tool $tool): array
    {
        $record = $this->workspaceTools()->where('tool', $tool->value)->first();

        if ($record && ! empty($record->tabs)) {
            return $record->tabs;
        }

        return $tool->availableTabs();
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────────

    public function isActive(): bool
    {
        return $this->status === 'active';
    }
}
