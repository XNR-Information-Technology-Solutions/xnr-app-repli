<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        // Removed — client_invitations table is no longer needed. Invitations belong to Workspace.
    }

    public function down(): void
    {
        //
    }
};
