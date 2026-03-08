<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('workspace_tools')
            ->where('tool', 'knowledge_base')
            ->update(['tool' => 'communication']);
    }

    public function down(): void
    {
        DB::table('workspace_tools')
            ->where('tool', 'communication')
            ->update(['tool' => 'knowledge_base']);
    }
};
