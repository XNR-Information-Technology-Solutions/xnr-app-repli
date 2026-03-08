<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            // workspace_id is redundant — a task's workspace is already determined
            // by its project. Keeping it creates a data consistency risk.
            $table->dropForeign(['workspace_id']);
            $table->dropColumn('workspace_id');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('workspace_id')
                ->after('project_id')
                ->constrained()
                ->cascadeOnDelete();
        });
    }
};
