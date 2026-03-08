<?php

namespace Database\Factories;

use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\ExpenseCategory>
 */
class ExpenseCategoryFactory extends Factory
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
            'name' => fake()->randomElement(['Travel', 'Meals', 'Software', 'Office Supplies', 'Marketing', 'Training', 'Utilities', 'Equipment']),
            'color' => fake()->randomElement(['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']),
        ];
    }
}
