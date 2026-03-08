<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\UserRole;
use App\Enums\WorkspaceRole;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Fortify\TwoFactorAuthenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'slug',
    ];

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    protected static function booted(): void
    {
        static::creating(function (self $model): void {
            $base = Str::slug($model->name);
            $slug = $base;
            $counter = 2;

            while (static::query()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$counter++;
            }

            $model->slug = $slug;
        });
    }

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'role' => UserRole::class,
        ];
    }

    // ─── Role helpers ───────────────────────────────────────────────

    public function isSuperadmin(): bool
    {
        return $this->role === UserRole::Superadmin;
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, UserRole::adminRoles(), true);
    }

    // ─── Workspace relationships ───────────────────────────────────────────────

    /**
     * Workspaces this user (dev) is assigned to work on.
     */
    public function workspaces(): BelongsToMany
    {
        return $this->belongsToMany(Workspace::class, 'workspace_user')->withPivot('role')->withTimestamps();
    }

    /**
     * Return this user's role within a specific workspace.
     * Defaults to Viewer if the user is not a member (safest fallback).
     */
    public function workspaceRole(Workspace $workspace): WorkspaceRole
    {
        $record = $this->workspaces()->where('workspace_id', $workspace->id)->first();

        return $record
            ? WorkspaceRole::from($record->pivot->role)
            : WorkspaceRole::Viewer;
    }
}
