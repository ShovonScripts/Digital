<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('client_code', 32)->unique();
            $table->string('company_name', 180)->index();
            $table->string('legal_name', 200)->nullable();
            $table->string('industry', 120)->nullable();
            $table->string('primary_email', 180)->index();
            $table->string('phone', 50)->nullable();
            $table->string('website_url', 255)->nullable();
            $table->text('billing_address')->nullable();
            $table->string('country_code', 8)->default('GB');
            $table->string('currency', 3)->default('GBP');
            $table->string('tax_vat_number', 80)->nullable();
            $table->string('status', 24)->default('onboarding')->index();
            $table->foreignId('account_manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('source_consultation_id')->nullable()->unique()->constrained('consultation_requests')->nullOnDelete();
            $table->text('internal_notes')->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['status', 'account_manager_id']);
        });

        Schema::create('client_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $table->string('full_name', 140);
            $table->string('job_title', 120)->nullable();
            $table->string('email', 180)->index();
            $table->string('phone', 50)->nullable();
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_billing_contact')->default(false);
            $table->boolean('portal_access_enabled')->default(false);
            $table->timestamps();

            $table->unique(['client_id', 'email']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('client_id')->nullable()->after('role')->constrained('clients')->nullOnDelete();
        });

        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->foreignId('converted_client_id')->nullable()->after('assigned_to')->constrained('clients')->nullOnDelete();
            $table->timestamp('converted_at')->nullable()->after('converted_client_id');
        });
    }

    public function down(): void
    {
        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('converted_client_id');
            $table->dropColumn('converted_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('client_id');
        });

        Schema::dropIfExists('client_contacts');
        Schema::dropIfExists('clients');
    }
};
