<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proposals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('value', 10, 2)->default(0);
            $table->string('currency', 10)->default('USD');
            $table->string('status', 30)->default('draft');
            $table->date('due_date')->nullable();
            $table->timestamp('sent_at')->nullable();
            // Counter-proposal fields (team's response)
            $table->string('counter_title')->nullable();
            $table->text('counter_description')->nullable();
            $table->decimal('counter_value', 10, 2)->nullable();
            $table->foreignId('counter_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('counter_at')->nullable();
            $table->timestamps();

            $table->index('workspace_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proposals');
    }
};
