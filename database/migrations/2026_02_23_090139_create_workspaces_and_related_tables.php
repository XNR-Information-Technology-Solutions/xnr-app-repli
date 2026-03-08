<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('workspaces')) {
            Schema::create('workspaces', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
                $table->string('name');
                $table->string('slug')->unique();
                $table->string('status')->default('active');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('workspace_user')) {
            Schema::create('workspace_user', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->timestamps();
                $table->unique(['workspace_id', 'user_id']);
            });
        }

        if (! Schema::hasTable('workspace_tools')) {
            Schema::create('workspace_tools', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
                $table->string('tool'); // App\Enums\Tool value.
                $table->json('tabs')->nullable();
                $table->timestamps();
                $table->unique(['workspace_id', 'tool']);
            });
        }

        if (! Schema::hasTable('workspace_invitations')) {
            Schema::create('workspace_invitations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->foreignId('invited_by')->constrained('users')->cascadeOnDelete();
                $table->string('status')->default('pending');
                $table->timestamp('accepted_at')->nullable();
                $table->timestamps();
                $table->unique(['workspace_id', 'user_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('workspace_invitations');
        Schema::dropIfExists('workspace_tools');
        Schema::dropIfExists('workspace_user');
        Schema::dropIfExists('workspaces');
    }
};
