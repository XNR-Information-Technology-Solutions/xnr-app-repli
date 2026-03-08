<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Removed — client_user table is no longer needed. Dev assignment belongs to Workspace.
    }

    public function down(): void
    {
        //
    }
};
