<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->string('lead_source', 100)->nullable()->after('ip_address')->index();
            $table->string('referrer_url', 255)->nullable()->after('lead_source');
            $table->string('landing_path', 255)->nullable()->after('referrer_url');
        });

        Schema::create('page_views', function (Blueprint $table) {
            $table->id();
            $table->string('path', 255)->index();
            $table->string('resource_type', 40)->nullable()->index();
            $table->string('resource_slug', 180)->nullable();
            $table->string('lead_source', 100)->nullable()->index();
            $table->string('referrer_host', 120)->nullable();
            $table->string('visitor_hash', 64)->nullable();
            $table->date('viewed_on')->index();
            $table->timestamp('created_at')->nullable()->index();

            $table->index(['resource_type', 'resource_slug', 'viewed_on']);
            $table->index(['viewed_on', 'visitor_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('page_views');

        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->dropIndex(['lead_source']);
            $table->dropColumn(['lead_source', 'referrer_url', 'landing_path']);
        });
    }
};
