<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Workspace-scoped role for each dev assigned to a workspace.
        Schema::table('workspace_user', function (Blueprint $table): void {
            $table->string('role')->default('viewer')->after('user_id');
        });

        // Portal role per plugin — controls what portal clients can do in that plugin.
        Schema::table('workspace_plugins', function (Blueprint $table): void {
            $table->string('portal_role')->default('viewer')->after('tabs');
        });
    }

    public function down(): void
    {
        Schema::table('workspace_user', function (Blueprint $table): void {
            $table->dropColumn('role');
        });

        Schema::table('workspace_plugins', function (Blueprint $table): void {
            $table->dropColumn('portal_role');
        });
    }
};
