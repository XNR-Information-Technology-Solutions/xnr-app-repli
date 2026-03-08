<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Legacy table from the original plugin system — replaced by the
        // Plugin enum + workspace_plugins table. No longer in use.
        Schema::dropIfExists('plugins');
    }

    public function down(): void
    {
        Schema::create('plugins', function (Blueprint $table): void {
            $table->id();
            $table->string('key')->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }
};
