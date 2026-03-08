<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::dropIfExists('user_tools');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::create('user_tools', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('tool'); // App\Enums\Tool value.
            $table->timestamps();

            $table->unique(['user_id', 'tool']);
        });
    }
};
