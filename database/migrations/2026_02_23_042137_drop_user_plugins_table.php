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
        Schema::dropIfExists('user_plugins');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::create('user_plugins', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('plugin');
            $table->timestamps();

            $table->unique(['user_id', 'plugin']);
        });
    }
};
