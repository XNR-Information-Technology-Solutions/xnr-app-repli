<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Removed — client_plugins table is no longer needed. Plugins belong to Workspace.
    }

    public function down(): void
    {
        //
    }
};
