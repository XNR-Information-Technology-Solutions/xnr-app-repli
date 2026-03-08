<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspace_invitations', function (Blueprint $table): void {
            // Must drop the workspace_id FK before touching the composite unique index,
            // because MySQL uses that composite index to support the FK and will refuse
            // to drop the index while the FK still exists.
            $table->dropForeign(['workspace_id']);

            // Drop the old loose unique that allowed multiple statuses per user+workspace.
            $table->dropUnique('workspace_invitations_workspace_id_user_id_status_unique');

            // One invitation row per user per workspace (any status).
            // This composite unique also serves as the supporting index for the workspace_id FK.
            $table->unique(['workspace_id', 'user_id'], 'workspace_invitations_workspace_id_user_id_unique');

            // Re-add the workspace_id FK (now backed by the new composite unique above).
            $table->foreign('workspace_id')
                ->references('id')
                ->on('workspaces')
                ->cascadeOnDelete();

            // Drop the cascading FK on invited_by so that deleting the inviting admin
            // does not silently destroy the invitation record.
            $table->dropForeign(['invited_by']);

            // invited_by may be null if the inviting admin was later deleted.
            $table->unsignedBigInteger('invited_by')->nullable()->change();

            $table->foreign('invited_by')
                ->references('id')
                ->on('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('workspace_invitations', function (Blueprint $table): void {
            $table->dropForeign(['workspace_id']);
            $table->dropUnique('workspace_invitations_workspace_id_user_id_unique');
            $table->dropForeign(['invited_by']);

            $table->unsignedBigInteger('invited_by')->nullable(false)->change();

            $table->foreign('invited_by')
                ->references('id')
                ->on('users')
                ->cascadeOnDelete();

            $table->unique(
                ['workspace_id', 'user_id', 'status'],
                'workspace_invitations_workspace_id_user_id_status_unique',
            );

            $table->foreign('workspace_id')
                ->references('id')
                ->on('workspaces')
                ->cascadeOnDelete();
        });
    }
};
