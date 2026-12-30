<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('testimonials', function (Blueprint $table) {
            $table->id();
            $table->string('client_name', 120);
            $table->string('client_designation', 140);
            $table->string('company_name', 150);
            $table->string('avatar_path', 255)->nullable();
            $table->text('content');
            $table->unsignedTinyInteger('rating')->nullable();
            $table->boolean('is_verified')->default(false);
            $table->boolean('is_featured')->default(false);
            $table->string('status', 20)->default('draft');
            $table->unsignedInteger('sort_order')->default(0);
            $table->softDeletes();
            $table->timestamps();

            $table->index(['status', 'is_verified', 'is_featured', 'sort_order'], 'testimonials_public_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('testimonials');
    }
};
