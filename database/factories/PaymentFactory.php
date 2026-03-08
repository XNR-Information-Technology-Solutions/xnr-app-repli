<?php

namespace Database\Factories;

use App\Enums\PaymentMethod;
use App\Models\Invoice;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'invoice_id' => Invoice::factory(),
            'workspace_id' => Workspace::factory(),
            'recorded_by' => User::factory(),
            'amount' => fake()->randomFloat(2, 100, 5000),
            'currency' => 'USD',
            'method' => fake()->randomElement(PaymentMethod::cases()),
            'reference' => fake()->optional()->bothify('TXN-#####??'),
            'paid_at' => fake()->dateTimeBetween('-3 months', 'now'),
            'notes' => fake()->optional()->sentence(),
        ];
    }

    public function bankTransfer(): static
    {
        return $this->state(['method' => PaymentMethod::BankTransfer]);
    }

    public function creditCard(): static
    {
        return $this->state(['method' => PaymentMethod::CreditCard]);
    }
}
