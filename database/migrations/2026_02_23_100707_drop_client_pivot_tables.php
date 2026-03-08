<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pivot tables that belonged to the old client-level dev/tool system.
        // Dev assignment and tools now live entirely on Workspace.
        Schema::dropIfExists('client_tools');
        Schema::dropIfExists('client_invitations');
        Schema::dropIfExists('client_user');
    }

    public function down(): void
    {
        // Intentionally not re-creating these tables; they are no longer part of the schema.
    }
};
