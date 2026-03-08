<?php

namespace Database\Factories;

use App\Enums\InvoiceStatus;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Invoice>
 */
class InvoiceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->randomFloat(2, 100, 10000);
        $taxRate = fake()->randomElement([0, 5, 8, 10, 15, 20]);
        $taxAmount = round($subtotal * ($taxRate / 100), 2);
        $discountAmount = fake()->boolean(20) ? fake()->randomFloat(2, 0, $subtotal * 0.1) : 0;
        $total = $subtotal + $taxAmount - $discountAmount;

        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'project_id' => null,
            'title' => fake()->sentence(3),
            'description' => fake()->optional()->paragraph(),
            'currency' => 'USD',
            'subtotal' => $subtotal,
            'tax_rate' => $taxRate,
            'tax_amount' => $taxAmount,
            'discount_amount' => $discountAmount,
            'total' => $total,
            'amount_paid' => 0,
            'amount_due' => $total,
            'status' => InvoiceStatus::Draft,
            'issued_date' => fake()->dateTimeBetween('-3 months', 'now'),
            'due_date' => fake()->dateTimeBetween('now', '+2 months'),
            'sent_at' => null,
            'paid_at' => null,
            'notes' => fake()->optional()->sentence(),
            'from_time_entries' => false,
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => InvoiceStatus::Draft]);
    }

    public function sent(): static
    {
        return $this->state(['status' => InvoiceStatus::Sent, 'sent_at' => now()]);
    }

    public function paid(): static
    {
        return $this->state(function (array $attributes) {
            return [
                'status' => InvoiceStatus::Paid,
                'amount_paid' => $attributes['total'],
                'amount_due' => 0,
                'paid_at' => now(),
            ];
        });
    }

    public function overdue(): static
    {
        return $this->state([
            'status' => InvoiceStatus::Overdue,
            'sent_at' => now()->subDays(30),
            'due_date' => now()->subDays(7),
        ]);
    }
}
