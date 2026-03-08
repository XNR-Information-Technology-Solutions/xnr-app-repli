<?php

namespace Database\Factories;

use App\Enums\ExpenseStatus;
use App\Models\ExpenseCategory;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Expense>
 */
class ExpenseFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'category_id' => null,
            'created_by' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->sentence(),
            'amount' => fake()->randomFloat(2, 5, 2000),
            'currency' => 'USD',
            'status' => fake()->randomElement(ExpenseStatus::cases()),
            'date' => fake()->dateTimeBetween('-6 months', 'now'),
            'receipt_url' => fake()->optional()->url(),
            'is_billable' => fake()->boolean(30),
        ];
    }

    public function pending(): static
    {
        return $this->state(['status' => ExpenseStatus::Pending]);
    }

    public function approved(): static
    {
        return $this->state(['status' => ExpenseStatus::Approved]);
    }

    public function rejected(): static
    {
        return $this->state(['status' => ExpenseStatus::Rejected]);
    }

    public function withCategory(): static
    {
        return $this->state(['category_id' => ExpenseCategory::factory()]);
    }
}
