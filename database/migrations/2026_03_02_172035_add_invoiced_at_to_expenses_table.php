<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->timestamp('invoiced_at')->nullable()->after('is_billable');
        });

        // Add deferred FK from invoice_line_items now that expenses table exists
        Schema::table('invoice_line_items', function (Blueprint $table) {
            $table->foreign('expense_id')->references('id')->on('expenses')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('invoice_line_items', function (Blueprint $table) {
            $table->dropForeign(['expense_id']);
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->dropColumn('invoiced_at');
        });
    }
};
