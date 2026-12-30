<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 30)->default('editor')->after('password');
            $table->boolean('is_active')->default(true)->after('role');
            $table->timestamp('last_login_at')->nullable()->after('is_active');
            $table->index(['role', 'is_active']);
        });

        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->foreignId('assigned_to')->nullable()->after('status')->constrained('users')->nullOnDelete();
            $table->softDeletes();
            $table->index(['status', 'created_at']);
            $table->index('deleted_at');
        });

        Schema::table('case_studies', function (Blueprint $table) {
            $table->softDeletes();
            $table->index(['is_published', 'is_featured', 'sort_order'], 'cs_pub_feat_sort_idx');
        });

        Schema::table('services', function (Blueprint $table) {
            $table->index(['is_active', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropIndex(['is_active', 'sort_order']);
        });

        Schema::table('case_studies', function (Blueprint $table) {
            $table->dropIndex('cs_pub_feat_sort_idx');
            $table->dropSoftDeletes();
        });

        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->dropIndex(['status', 'created_at']);
            $table->dropIndex(['deleted_at']);
            $table->dropSoftDeletes();
            $table->dropConstrainedForeignId('assigned_to');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role', 'is_active']);
            $table->dropColumn(['role', 'is_active', 'last_login_at']);
        });
    }
};
