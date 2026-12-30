<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consultation_requests', function (Blueprint $table) {
            $table->id();
            $table->string('reference_code', 32)->unique();
            $table->string('full_name');
            $table->string('email')->index();
            $table->string('company_name');
            $table->string('website_url')->nullable();
            $table->string('whatsapp_phone', 40)->nullable();
            $table->string('business_stage', 80);
            $table->json('selected_disciplines');
            $table->string('budget_tier', 80);
            $table->string('timeline', 80);
            $table->text('brief');
            $table->string('preferred_channel', 20)->default('email');
            $table->string('status', 30)->default('new')->index();
            $table->text('consultant_notes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consultation_requests');
    }
};
