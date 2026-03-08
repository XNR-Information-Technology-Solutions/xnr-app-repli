<?php

namespace App\Models;

use App\Enums\ProposalStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Proposal extends Model
{
    /** @use HasFactory<\Database\Factories\ProposalFactory> */
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'created_by',
        'title',
        'description',
        'value',
        'currency',
        'status',
        'due_date',
        'sent_at',
        'counter_title',
        'counter_description',
        'counter_value',
        'counter_by',
        'counter_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => ProposalStatus::class,
            'value' => 'decimal:2',
            'counter_value' => 'decimal:2',
            'due_date' => 'date',
            'sent_at' => 'datetime',
            'counter_at' => 'datetime',
        ];
    }

    // ─── Relationships ────────────────────────────────────────────────────────

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function counterBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'counter_by');
    }

    public function contracts(): HasMany
    {
        return $this->hasMany(Contract::class);
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeForWorkspace(Builder $query, int $workspaceId): Builder
    {
        return $query->where('workspace_id', $workspaceId);
    }
}
