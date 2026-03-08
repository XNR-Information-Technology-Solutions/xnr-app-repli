<?php

namespace App\Models;

use App\Enums\PortalRole;
use App\Enums\Tool;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceTool extends Model
{
    protected $table = 'workspace_tools';

    protected $fillable = [
        'workspace_id',
        'tool',
        'tabs',
        'portal_role',
    ];

    protected function casts(): array
    {
        return [
            'tool' => Tool::class,
            'tabs' => 'array',
            'portal_role' => PortalRole::class,
        ];
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class, 'workspace_id');
    }
}
