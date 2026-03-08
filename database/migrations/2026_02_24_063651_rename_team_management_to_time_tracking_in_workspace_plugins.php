<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('workspace_tools')
            ->where('tool', 'team_management')
            ->update(['tool' => 'time_tracking']);
    }

    public function down(): void
    {
        DB::table('workspace_tools')
            ->where('tool', 'time_tracking')
            ->update(['tool' => 'team_management']);
    }
};
