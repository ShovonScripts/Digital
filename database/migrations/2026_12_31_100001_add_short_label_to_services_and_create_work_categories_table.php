<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('services') && ! Schema::hasColumn('services', 'short_label')) {
            Schema::table('services', function (Blueprint $table) {
                $table->string('short_label', 60)->nullable()->after('title');
            });

            $shortLabels = [
                'strategic-consultancy' => 'Consultancy',
                'video-production' => 'Video Suite',
                'graphic-design-brand' => 'Brand Design',
                'web-app-engineering' => 'Web & Apps',
                'digital-marketing' => 'Marketing',
            ];

            foreach ($shortLabels as $slug => $label) {
                DB::table('services')
                    ->where('slug', $slug)
                    ->whereNull('short_label')
                    ->update(['short_label' => $label]);
            }
        }

        if (! Schema::hasTable('work_categories')) {
            Schema::create('work_categories', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 60)->unique();
                $table->string('name', 80);
                $table->string('short_label', 40)->nullable();
                $table->string('description', 255)->nullable();
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();
            });

            $now = now();
            DB::table('work_categories')->insertOrIgnore([
                ['slug' => 'consultancy', 'name' => 'Strategic Consultancy', 'short_label' => 'Consultancy', 'description' => 'Commercial diagnostics, positioning, and 90-day roadmaps.', 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
                ['slug' => 'video', 'name' => 'Video Production', 'short_label' => 'Video', 'description' => 'Brand films, showreels, and high-retention ad edits.', 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
                ['slug' => 'graphics', 'name' => 'Brand & Design', 'short_label' => 'Brand Design', 'description' => 'Visual identities, design systems, and pitch collateral.', 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
                ['slug' => 'development', 'name' => 'Web & App Engineering', 'short_label' => 'Engineering', 'description' => 'Custom websites, portals, e-commerce, and mobile apps.', 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
                ['slug' => 'marketing', 'name' => 'Digital Marketing', 'short_label' => 'Marketing', 'description' => 'Paid acquisition, technical SEO, CRO, and attribution.', 'sort_order' => 5, 'created_at' => $now, 'updated_at' => $now],
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('work_categories');

        if (Schema::hasTable('services') && Schema::hasColumn('services', 'short_label')) {
            Schema::table('services', function (Blueprint $table) {
                $table->dropColumn('short_label');
            });
        }
    }
};
