<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkspaceFolder extends Model
{
    /** @use HasFactory<\Database\Factories\WorkspaceFolderFactory> */
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'created_by',
        'parent_id',
        'name',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────────

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(WorkspaceFolder::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(WorkspaceFolder::class, 'parent_id');
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────────

    /**
     * @param  \Illuminate\Database\Eloquent\Builder<self>  $query
     * @return \Illuminate\Database\Eloquent\Builder<self>
     */
    public function scopeForWorkspace(\Illuminate\Database\Eloquent\Builder $query, int|string $workspaceId): \Illuminate\Database\Eloquent\Builder
    {
        return $query->where('workspace_id', $workspaceId);
    }
}
