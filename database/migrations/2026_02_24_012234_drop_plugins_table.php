<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Legacy table from the original tool system — replaced by the
        // Tool enum + workspace_tools table. No longer in use.
        Schema::dropIfExists('tools');
    }

    public function down(): void
    {
        Schema::create('tools', function (Blueprint $table): void {
            $table->id();
            $table->string('key')->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }
};
