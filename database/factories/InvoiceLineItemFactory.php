<?php

namespace Database\Factories;

use App\Models\Invoice;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\InvoiceLineItem>
 */
class InvoiceLineItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $quantity = fake()->randomFloat(2, 1, 40);
        $unitPrice = fake()->randomFloat(2, 25, 500);
        $amount = round($quantity * $unitPrice, 2);

        return [
            'invoice_id' => Invoice::factory(),
            'time_entry_id' => null,
            'expense_id' => null,
            'description' => fake()->sentence(5),
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
            'amount' => $amount,
            'sort_order' => fake()->numberBetween(0, 10),
        ];
    }
}
