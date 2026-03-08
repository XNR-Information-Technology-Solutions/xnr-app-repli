<?php

namespace App\Models;

use App\Enums\InvoiceStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Invoice extends Model
{
    /** @use HasFactory<\Database\Factories\InvoiceFactory> */
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'created_by',
        'project_id',
        'number',
        'title',
        'description',
        'currency',
        'subtotal',
        'tax_rate',
        'tax_amount',
        'discount_amount',
        'total',
        'amount_paid',
        'amount_due',
        'status',
        'issued_date',
        'due_date',
        'sent_at',
        'paid_at',
        'notes',
        'from_time_entries',
    ];

    protected function casts(): array
    {
        return [
            'status' => InvoiceStatus::class,
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_paid' => 'decimal:2',
            'amount_due' => 'decimal:2',
            'issued_date' => 'date',
            'due_date' => 'date',
            'sent_at' => 'datetime',
            'paid_at' => 'datetime',
            'from_time_entries' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $invoice): void {
            // Slug — based on title with uniqueness guarantee.
            $base = Str::slug($invoice->title);
            $slug = $base;
            $counter = 2;
            while (static::query()->where('slug', $slug)->exists()) {
                $slug = $base.'-'.$counter++;
            }
            $invoice->slug = $slug;

            // Auto-generate invoice number scoped to workspace: INV-YYYY-NNN.
            if (empty($invoice->number)) {
                $year = now()->year;
                $last = static::query()
                    ->where('workspace_id', $invoice->workspace_id)
                    ->where('number', 'like', "INV-{$year}-%")
                    ->orderByDesc('number')
                    ->value('number');

                $sequence = $last ? ((int) Str::afterLast($last, '-')) + 1 : 1;
                $invoice->number = sprintf('INV-%s-%03d', $year, $sequence);
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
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

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function lineItems(): HasMany
    {
        return $this->hasMany(InvoiceLineItem::class)->orderBy('sort_order');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    // ─── Calculations ─────────────────────────────────────────────────────────

    /**
     * Recalculate and persist all stored computed amount columns.
     * Call after any line item or payment is saved/deleted.
     */
    public function recalculate(): void
    {
        $subtotal = $this->lineItems()->sum('amount');
        $taxAmount = round($subtotal * ($this->tax_rate / 100), 2);
        $total = $subtotal + $taxAmount - $this->discount_amount;
        $amountPaid = $this->payments()->sum('amount');
        $amountDue = max(0, $total - $amountPaid);

        // Derive status (only if not void).
        $status = $this->status;
        if ($status !== InvoiceStatus::Void) {
            if ($amountDue <= 0) {
                $status = InvoiceStatus::Paid;
            } elseif ($amountPaid > 0) {
                $status = InvoiceStatus::Partial;
            } elseif ($status === InvoiceStatus::Sent && $this->due_date?->isPast()) {
                $status = InvoiceStatus::Overdue;
            }
        }

        $this->update([
            'subtotal' => $subtotal,
            'tax_amount' => $taxAmount,
            'total' => $total,
            'amount_paid' => $amountPaid,
            'amount_due' => $amountDue,
            'status' => $status,
            'paid_at' => $status === InvoiceStatus::Paid && $this->paid_at === null ? now() : $this->paid_at,
        ]);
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
