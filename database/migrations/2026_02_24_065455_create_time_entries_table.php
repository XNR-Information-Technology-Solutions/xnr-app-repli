<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('time_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('description')->nullable();
            $table->dateTime('started_at');
            $table->dateTime('ended_at')->nullable(); // null = running timer
            $table->unsignedInteger('duration_seconds')->nullable(); // filled on stop
            $table->boolean('billable')->default(false);
            $table->boolean('invoiced')->default(false);
            $table->date('date');
            $table->timestamps();

            $table->index(['workspace_id', 'date']);
            $table->index(['workspace_id', 'user_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('time_entries');
    }
};
