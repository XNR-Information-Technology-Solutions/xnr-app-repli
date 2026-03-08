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
        Schema::table('workspaces', function (Blueprint $table): void {
            $table->string('portal_token', 64)->nullable()->unique()->after('status');
        });

        Schema::table('clients', function (Blueprint $table): void {
            $table->dropUnique('clients_portal_token_unique');
            $table->dropColumn('portal_token');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('clients', function (Blueprint $table): void {
            $table->string('portal_token', 64)->nullable()->unique()->after('status');
        });

        Schema::table('workspaces', function (Blueprint $table): void {
            $table->dropUnique('workspaces_portal_token_unique');
            $table->dropColumn('portal_token');
        });
    }
};
