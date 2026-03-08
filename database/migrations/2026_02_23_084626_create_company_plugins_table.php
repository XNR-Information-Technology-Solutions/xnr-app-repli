<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Removed — client_tools table is no longer needed. Tools belong to Workspace.
    }

    public function down(): void
    {
        //
    }
};
