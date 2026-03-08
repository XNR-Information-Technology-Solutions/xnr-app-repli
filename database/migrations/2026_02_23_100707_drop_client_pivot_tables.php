<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pivot tables that belonged to the old client-level dev/plugin system.
        // Dev assignment and plugins now live entirely on Workspace.
        Schema::dropIfExists('client_plugins');
        Schema::dropIfExists('client_invitations');
        Schema::dropIfExists('client_user');
    }

    public function down(): void
    {
        // Intentionally not re-creating these tables; they are no longer part of the schema.
    }
};
