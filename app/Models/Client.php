<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Client extends Model
{
    /** @use HasFactory<\Database\Factories\ClientFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'email',
        'phone',
        'website',
        'address',
        'industry',
        'status',
        'notes',
    ];

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    protected static function booted(): void
    {
        static::creating(function (Client $client): void {
            $base = Str::slug($client->name);
            $slug = $base;
            $counter = 2;
            while (static::query()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$counter++;
            }
            $client->slug = $slug;
        });

        static::created(function (Client $client): void {
            Workspace::create([
                'client_id' => $client->id,
                'name' => $client->name,
                'status' => 'active',
            ]);
        });
    }

    // ─── Relationships ───────────────────────────────────────────────────────────

    /**
     * The workspace environment created for this client.
     */
    public function workspace(): HasOne
    {
        return $this->hasOne(Workspace::class);
    }
}
