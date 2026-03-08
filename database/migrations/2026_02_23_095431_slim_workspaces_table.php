<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table): void {
            // Drop contact columns — workspace is a pure environment record.
            $columns = ['email', 'phone', 'website', 'address', 'industry', 'notes'];
            $existing = array_values(array_filter($columns, fn ($c) => Schema::hasColumn('workspaces', $c)));
            if ($existing) {
                $table->dropColumn($existing);
            }

            if (! Schema::hasColumn('workspaces', 'client_id')) {
                $table->foreignId('client_id')->nullable()->after('id')->constrained('clients')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('workspaces', function (Blueprint $table): void {
            if (Schema::hasColumn('workspaces', 'client_id')) {
                $table->dropForeign(['client_id']);
                $table->dropColumn('client_id');
            }

            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('website')->nullable();
            $table->text('address')->nullable();
            $table->string('industry')->nullable();
            $table->text('notes')->nullable();
        });
    }
};
