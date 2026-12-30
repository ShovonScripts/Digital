<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('case_studies', function (Blueprint $table) {
            $table->string('client_name', 160)->nullable()->after('client_sector');
            $table->string('client_website', 255)->nullable()->after('client_name');
            $table->json('technologies')->nullable()->after('disciplines');
            $table->text('results')->nullable()->after('execution');
            $table->string('seo_title', 180)->nullable()->after('video_url');
            $table->string('seo_description', 320)->nullable()->after('seo_title');
        });

        Schema::create('case_study_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('case_study_id')->constrained('case_studies')->cascadeOnDelete();
            $table->string('image_path', 255);
            $table->string('alt_text', 200)->default('');
            $table->string('caption', 255)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['case_study_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('case_study_images');

        Schema::table('case_studies', function (Blueprint $table) {
            $table->dropColumn([
                'client_name',
                'client_website',
                'technologies',
                'results',
                'seo_title',
                'seo_description',
            ]);
        });
    }
};
