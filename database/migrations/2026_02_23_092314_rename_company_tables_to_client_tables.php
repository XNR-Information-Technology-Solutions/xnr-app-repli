<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Renames company tables to client tables on existing MySQL databases.
 * Guarded so it is a no-op on fresh SQLite test databases where the
 * client tables are created directly by the earlier migrations.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('companies')) {
            return;
        }

        // Drop FK constraints that reference the `companies` table before renaming it.
        Schema::table('company_user', function (Blueprint $table): void {
            $table->dropForeign('cu_company_id_fk');
        });

        Schema::table('company_invitations', function (Blueprint $table): void {
            $table->dropForeign('ci_company_id_fk');
        });

        Schema::table('company_plugins', function (Blueprint $table): void {
            $table->dropForeign('cp_company_id_fk');
        });

        // Rename parent table.
        Schema::rename('companies', 'clients');

        // Rename the company_id FK column in each child table.
        Schema::table('company_user', function (Blueprint $table): void {
            $table->renameColumn('company_id', 'client_id');
        });

        Schema::table('company_invitations', function (Blueprint $table): void {
            $table->renameColumn('company_id', 'client_id');
        });

        Schema::table('company_plugins', function (Blueprint $table): void {
            $table->renameColumn('company_id', 'client_id');
        });

        // Rename child tables.
        Schema::rename('company_user', 'client_user');
        Schema::rename('company_invitations', 'client_invitations');
        Schema::rename('company_plugins', 'client_plugins');

        // Re-add FK constraints pointing to the renamed parent table.
        Schema::table('client_user', function (Blueprint $table): void {
            $table->foreign('client_id', 'cu_client_id_fk')->references('id')->on('clients')->cascadeOnDelete();
        });

        Schema::table('client_invitations', function (Blueprint $table): void {
            $table->foreign('client_id', 'ci_client_id_fk')->references('id')->on('clients')->cascadeOnDelete();
        });

        Schema::table('client_plugins', function (Blueprint $table): void {
            $table->foreign('client_id', 'cp_client_id_fk')->references('id')->on('clients')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('clients')) {
            return;
        }

        Schema::table('client_user', function (Blueprint $table): void {
            $table->dropForeign('cu_client_id_fk');
        });

        Schema::table('client_invitations', function (Blueprint $table): void {
            $table->dropForeign('ci_client_id_fk');
        });

        Schema::table('client_plugins', function (Blueprint $table): void {
            $table->dropForeign('cp_client_id_fk');
        });

        Schema::rename('clients', 'companies');

        Schema::table('client_user', function (Blueprint $table): void {
            $table->renameColumn('client_id', 'company_id');
        });

        Schema::table('client_invitations', function (Blueprint $table): void {
            $table->renameColumn('client_id', 'company_id');
        });

        Schema::table('client_plugins', function (Blueprint $table): void {
            $table->renameColumn('client_id', 'company_id');
        });

        Schema::rename('client_user', 'company_user');
        Schema::rename('client_invitations', 'company_invitations');
        Schema::rename('client_plugins', 'company_plugins');

        Schema::table('company_user', function (Blueprint $table): void {
            $table->foreign('company_id', 'cu_company_id_fk')->references('id')->on('companies')->cascadeOnDelete();
        });

        Schema::table('company_invitations', function (Blueprint $table): void {
            $table->foreign('company_id', 'ci_company_id_fk')->references('id')->on('companies')->cascadeOnDelete();
        });

        Schema::table('company_plugins', function (Blueprint $table): void {
            $table->foreign('company_id', 'cp_company_id_fk')->references('id')->on('companies')->cascadeOnDelete();
        });
    }
};
