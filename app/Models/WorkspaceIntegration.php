<?php

namespace App\Models;

use App\Enums\Integration;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceIntegration extends Model
{
    /** @use HasFactory<\Database\Factories\WorkspaceIntegrationFactory> */
    use HasFactory;

    protected $table = 'workspace_integrations';

    protected $fillable = [
        'workspace_id',
        'integration',
        'config',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'integration' => Integration::class,
            'config' => 'encrypted:array',
            'is_active' => 'boolean',
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class, 'workspace_id');
    }
}
