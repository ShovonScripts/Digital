<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. consultation_requests: cover soft-delete + status + created_at sorting & duplicate email guard; drop redundant indexes
        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->index(['deleted_at', 'created_at'], 'cr_del_created_idx');
            $table->index(['deleted_at', 'status', 'created_at'], 'cr_del_status_created_idx');
            $table->index(['email', 'created_at'], 'cr_email_created_idx');

            $table->dropIndex('consultation_requests_status_index');
            $table->dropIndex('consultation_requests_deleted_at_index');
            $table->dropIndex('consultation_requests_status_created_at_index');
            $table->dropIndex('consultation_requests_email_index');
        });

        // 2. page_views: replace 7 unaligned/redundant indexes with 4 covering analytics indexes (lower write overhead)
        Schema::table('page_views', function (Blueprint $table) {
            $table->index(['created_at', 'resource_type', 'visitor_hash'], 'pv_created_type_visitor_idx');
            $table->index(['resource_type', 'created_at', 'resource_slug'], 'pv_type_created_slug_idx');
            $table->index(['created_at', 'path'], 'pv_created_path_idx');
            $table->index(['created_at', 'lead_source'], 'pv_created_source_idx');

            $table->dropIndex('page_views_path_index');
            $table->dropIndex('page_views_resource_type_index');
            $table->dropIndex('page_views_lead_source_index');
            $table->dropIndex('page_views_viewed_on_index');
            $table->dropIndex('page_views_created_at_index');
            $table->dropIndex('page_views_viewed_on_visitor_hash_index');
            $table->dropIndex('page_views_resource_type_resource_slug_viewed_on_index');
        });

        // 3. posts: cover live visibility, category count subqueries, and admin updated_at sorting
        Schema::table('posts', function (Blueprint $table) {
            $table->index(['deleted_at', 'status', 'published_at'], 'posts_del_status_pub_idx');
            $table->index(['category_id', 'deleted_at', 'status', 'published_at'], 'posts_cat_del_status_pub_idx');
            $table->index(['deleted_at', 'updated_at'], 'posts_del_updated_idx');
            $table->index(['deleted_at', 'status', 'updated_at'], 'posts_del_status_updated_idx');

            $table->dropIndex('posts_published_at_index');
            $table->dropIndex('posts_status_published_at_index');
        });

        // 4. case_studies: align published/admin sort indexes with deleted_at (avoids temp B-tree sort)
        Schema::table('case_studies', function (Blueprint $table) {
            $table->index(['deleted_at', 'is_published', 'sort_order'], 'cs_del_pub_sort_idx');
            $table->index(['deleted_at', 'sort_order'], 'cs_del_sort_idx');

            $table->dropIndex('cs_pub_feat_sort_idx');
        });

        // 5. clients & client_contacts: drop redundant status index, cover soft-deleted filtering & contact sorting
        Schema::table('clients', function (Blueprint $table) {
            $table->index(['deleted_at', 'status'], 'clients_del_status_idx');
            $table->index(['deleted_at', 'company_name'], 'clients_del_company_idx');

            $table->dropIndex('clients_status_index');
            $table->dropIndex('clients_company_name_index');
        });

        Schema::table('client_contacts', function (Blueprint $table) {
            $table->index(['client_id', 'is_primary', 'full_name'], 'cc_client_primary_name_idx');
        });

        // 6. proposals & proposal_items: add replacement client_id index BEFORE dropping old (MySQL FK safety) + cover items sort
        Schema::table('proposals', function (Blueprint $table) {
            $table->index(['client_id', 'deleted_at', 'status'], 'proposals_client_del_status_idx');
            $table->index(['deleted_at', 'status'], 'proposals_del_status_idx');
            $table->index(['parent_proposal_id', 'version'], 'proposals_parent_version_idx');

            $table->dropIndex('proposals_client_id_status_index');
            $table->dropIndex('proposals_status_index');
        });

        Schema::table('proposal_items', function (Blueprint $table) {
            $table->index(['proposal_id', 'sort_order'], 'proposal_items_prop_sort_idx');
        });

        // 7. faqs, testimonials, users: cover public & selector sort/filter paths
        Schema::table('faqs', function (Blueprint $table) {
            $table->index(['is_published', 'sort_order'], 'faqs_pub_sort_idx');
        });

        Schema::table('testimonials', function (Blueprint $table) {
            $table->index(['deleted_at', 'status', 'is_verified', 'is_featured', 'sort_order'], 'testimonials_del_public_idx');

            $table->dropIndex('testimonials_public_idx');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index(['is_active', 'name'], 'users_active_name_idx');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('users_active_name_idx');
        });

        Schema::table('testimonials', function (Blueprint $table) {
            $table->index(['status', 'is_verified', 'is_featured', 'sort_order'], 'testimonials_public_idx');
            $table->dropIndex('testimonials_del_public_idx');
        });

        Schema::table('faqs', function (Blueprint $table) {
            $table->dropIndex('faqs_pub_sort_idx');
        });

        Schema::table('proposal_items', function (Blueprint $table) {
            $table->dropIndex('proposal_items_prop_sort_idx');
        });

        Schema::table('proposals', function (Blueprint $table) {
            $table->index(['client_id', 'status'], 'proposals_client_id_status_index');
            $table->index('status', 'proposals_status_index');

            $table->dropIndex('proposals_client_del_status_idx');
            $table->dropIndex('proposals_del_status_idx');
            $table->dropIndex('proposals_parent_version_idx');
        });

        Schema::table('client_contacts', function (Blueprint $table) {
            $table->dropIndex('cc_client_primary_name_idx');
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->index('status', 'clients_status_index');
            $table->index('company_name', 'clients_company_name_index');

            $table->dropIndex('clients_del_status_idx');
            $table->dropIndex('clients_del_company_idx');
        });

        Schema::table('case_studies', function (Blueprint $table) {
            $table->index(['is_published', 'is_featured', 'sort_order'], 'cs_pub_feat_sort_idx');

            $table->dropIndex('cs_del_pub_sort_idx');
            $table->dropIndex('cs_del_sort_idx');
        });

        Schema::table('posts', function (Blueprint $table) {
            $table->index('published_at', 'posts_published_at_index');
            $table->index(['status', 'published_at'], 'posts_status_published_at_index');

            $table->dropIndex('posts_del_status_pub_idx');
            $table->dropIndex('posts_cat_del_status_pub_idx');
            $table->dropIndex('posts_del_updated_idx');
            $table->dropIndex('posts_del_status_updated_idx');
        });

        Schema::table('page_views', function (Blueprint $table) {
            $table->index('path', 'page_views_path_index');
            $table->index('resource_type', 'page_views_resource_type_index');
            $table->index('lead_source', 'page_views_lead_source_index');
            $table->index('viewed_on', 'page_views_viewed_on_index');
            $table->index('created_at', 'page_views_created_at_index');
            $table->index(['viewed_on', 'visitor_hash'], 'page_views_viewed_on_visitor_hash_index');
            $table->index(['resource_type', 'resource_slug', 'viewed_on'], 'page_views_resource_type_resource_slug_viewed_on_index');

            $table->dropIndex('pv_created_type_visitor_idx');
            $table->dropIndex('pv_type_created_slug_idx');
            $table->dropIndex('pv_created_path_idx');
            $table->dropIndex('pv_created_source_idx');
        });

        Schema::table('consultation_requests', function (Blueprint $table) {
            $table->index('status', 'consultation_requests_status_index');
            $table->index('deleted_at', 'consultation_requests_deleted_at_index');
            $table->index(['status', 'created_at'], 'consultation_requests_status_created_at_index');
            $table->index('email', 'consultation_requests_email_index');

            $table->dropIndex('cr_del_created_idx');
            $table->dropIndex('cr_del_status_created_idx');
            $table->dropIndex('cr_email_created_idx');
        });
    }
};
