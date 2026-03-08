<?php

namespace Database\Factories;

use App\Enums\MessageStatus;
use App\Models\Message;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Message>
 */
class MessageFactory extends Factory
{
    protected $model = Message::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'workspace_id' => Workspace::factory(),
            'created_by' => User::factory(),
            'subject' => $this->faker->sentence(5),
            'body' => $this->faker->paragraphs(2, true),
            'status' => MessageStatus::Draft->value,
            'is_pinned' => false,
            'sent_at' => null,
        ];
    }

    public function sent(): static
    {
        return $this->state(['status' => MessageStatus::Sent->value, 'sent_at' => now()]);
    }

    public function pinned(): static
    {
        return $this->state(['is_pinned' => true]);
    }
}
