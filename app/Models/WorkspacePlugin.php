<?php

namespace App\Models;

use App\Enums\Plugin;
use App\Enums\PortalRole;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspacePlugin extends Model
{
    protected $fillable = [
        'workspace_id',
        'plugin',
        'tabs',
        'portal_role',
    ];

    protected function casts(): array
    {
        return [
            'plugin' => Plugin::class,
            'tabs' => 'array',
            'portal_role' => PortalRole::class,
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class, 'workspace_id');
    }
}
