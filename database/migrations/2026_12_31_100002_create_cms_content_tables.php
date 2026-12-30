<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();

        if (! Schema::hasTable('legal_pages')) {
            Schema::create('legal_pages', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 40)->unique();
                $table->string('title', 140);
                $table->text('body_markdown');
                $table->string('seo_title', 180)->nullable();
                $table->string('seo_description', 320)->nullable();
                $table->timestamps();
            });

            DB::table('legal_pages')->insertOrIgnore([
                [
                    'slug' => 'privacy',
                    'title' => 'Privacy Policy',
                    'body_markdown' => "{{company_name}} respects your privacy and handles all business inquiry data in accordance with UK GDPR and the Data Protection Act 2018.\n\n## 1. Data We Collect\n\nWhen you submit a Strategy Audit brief, we collect your name, work email, company name, optional website and phone number, selected disciplines, indicative investment range, timeline, and project brief solely to evaluate and respond to your inquiry.\n\n## 2. Confidentiality & Storage\n\nWe never sell, rent, or distribute inquiry data to third-party brokers. Records are stored securely and restricted strictly to authorized NDC consultants. You may request access to or deletion of your submission at any time by emailing [{{contact_email}}](mailto:{{contact_email}}).",
                    'seo_title' => null,
                    'seo_description' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'slug' => 'terms',
                    'title' => 'Terms of Service',
                    'body_markdown' => "These Terms govern access to the website and advisory engagements contracted with {{company_name}} ({{office_address}}).\n\n## 1. Proposals & Statements of Work\n\nInformation published on this website describes our capabilities and representative blueprints. Every commercial engagement is formalized through a dedicated written Statement of Work (SOW) specifying scope, milestones, pricing, and delivery timelines.\n\n## 2. Intellectual Property Ownership\n\nUpon full and final settlement of invoices for an agreed milestone, all custom deliverables — including application source code, approved brand designs, and final video masters — transfer to the client entity in accordance with the signed SOW.",
                    'seo_title' => null,
                    'seo_description' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'slug' => 'sla',
                    'title' => 'Service Level Agreement (SLA)',
                    'body_markdown' => "Our Service Level Agreement reflects our operational commitment to responsive executive communication and structured multi-team delivery.\n\n## 1. Operating Hours & Response Targets\n\nStandard operating hours are {{business_hours}}. New Strategy Audit briefs receive a consultant response within 1 business day. Active retainer clients receive prioritized status updates and scheduled weekly reviews.\n\n## 2. Revision & Quality Standards\n\nAll creative, video, and software deliverables pass internal quality review prior to client staging delivery. Revision windows and acceptance criteria are explicitly defined within each project Statement of Work.",
                    'seo_title' => null,
                    'seo_description' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        if (! Schema::hasTable('process_stages')) {
            Schema::create('process_stages', function (Blueprint $table) {
                $table->id();
                $table->string('step_number', 12);
                $table->string('title', 120);
                $table->string('duration_label', 60);
                $table->string('window_label', 60);
                $table->text('home_summary');
                $table->text('process_summary');
                $table->json('outputs');
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });

            DB::table('process_stages')->insert([
                [
                    'step_number' => '01',
                    'title' => 'Discovery & Commercial Audit',
                    'duration_label' => 'Days 1–7',
                    'window_label' => 'Week 1',
                    'home_summary' => 'We audit your commercial model, conversion funnel, creative authority, and tech stack to isolate the real bottleneck before execution begins.',
                    'process_summary' => 'We listen to leadership before recommending a single deliverable. Every assumption is tested against revenue reality, customer friction, and existing analytics.',
                    'outputs' => json_encode([
                        'Stakeholder & leadership diagnostic interview',
                        'Website, brand, video & ad-account audit',
                        'Competitor positioning & offer gap review',
                        'Technical architecture & hosting cost assessment',
                    ]),
                    'sort_order' => 1,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'step_number' => '02',
                    'title' => 'Written 90-Day Strategy Blueprint',
                    'duration_label' => 'Days 8–14',
                    'window_label' => 'Week 2',
                    'home_summary' => 'Senior consultants deliver a written 90-day roadmap connecting strategy, video, brand design, engineering, and acquisition to clear KPIs.',
                    'process_summary' => 'You receive a clear, prioritized action plan linking strategy directly to deliverables across video, graphic design, engineering, and digital marketing.',
                    'outputs' => json_encode([
                        'Sequenced roadmap with clear dependencies',
                        'Fixed milestone quotes or monthly partnership scope',
                        'Defined KPIs, target conversion events & SLA commitments',
                        'Single accountable lead consultant assignment',
                    ]),
                    'sort_order' => 2,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'step_number' => '03',
                    'title' => 'Coordinated Multi-Team Execution',
                    'duration_label' => 'Weeks 3–10',
                    'window_label' => 'Weeks 3–10',
                    'home_summary' => 'Our in-house editors, designers, developers, and marketers build from one shared brief — eliminating agency handoff friction and wasted spend.',
                    'process_summary' => 'All five in-house teams execute from the same shared brief — so brand guides match web templates, ad copy matches landing pages, and video cuts reinforce the sales narrative.',
                    'outputs' => json_encode([
                        'Weekly milestone check-ins & live preview links',
                        'Unified brand, web, video & marketing QA checklist',
                        'Structured feedback rounds with zero email chaos',
                        'Full staging review before every public launch',
                    ]),
                    'sort_order' => 3,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'step_number' => '04',
                    'title' => 'Measurement, Handover & Scale',
                    'duration_label' => 'Ongoing Cadence',
                    'window_label' => 'Ongoing',
                    'home_summary' => 'Weekly executive scorecards link creative output, site performance, and paid acquisition directly to qualified commercial pipeline.',
                    'process_summary' => 'Post-launch is where compounding begins. We deliver full IP ownership, train your team on admin controls, and iterate using real pipeline attribution.',
                    'outputs' => json_encode([
                        'Full source-code, design & master-video handover',
                        'Admin panel walkthrough & technical documentation',
                        'Weekly marketing attribution & creative-testing loop',
                        'Quarterly strategic recalibration sessions',
                    ]),
                    'sort_order' => 4,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }

        if (! Schema::hasTable('engagement_models')) {
            Schema::create('engagement_models', function (Blueprint $table) {
                $table->id();
                $table->string('code', 40);
                $table->string('name', 100);
                $table->string('cadence', 80);
                $table->text('ideal_for');
                $table->json('includes');
                $table->json('default_disciplines')->nullable();
                $table->string('default_budget_tier', 100)->nullable();
                $table->string('default_timeline', 100)->nullable();
                $table->boolean('is_highlighted')->default(false);
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });

            DB::table('engagement_models')->insert([
                [
                    'code' => 'Model 01',
                    'name' => 'Diagnostic Sprint',
                    'cadence' => '7–10 Business Days',
                    'ideal_for' => 'Leadership teams seeking commercial clarity before committing build or media budgets.',
                    'includes' => json_encode([
                        'Full digital, brand, funnel & stack audit',
                        'Written 90-day sequenced growth blueprint',
                        'Prioritized budget & vendor consolidation plan',
                    ]),
                    'default_disciplines' => json_encode(['Strategic Business Consultancy']),
                    'default_budget_tier' => 'Under £2,500 (Targeted Audit / Sprint)',
                    'default_timeline' => 'Immediate (Next 2 weeks)',
                    'is_highlighted' => false,
                    'sort_order' => 1,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'code' => 'Model 02',
                    'name' => 'Flagship Build',
                    'cadence' => '4–10 Weeks · Fixed Scope',
                    'ideal_for' => 'Businesses commissioning a high-impact brand identity, website/app, or commercial launch film.',
                    'includes' => json_encode([
                        'Fixed milestone schedule & transparent quote',
                        'Coordinated creative, copy & engineering delivery',
                        '100% source code, design & master-asset ownership',
                    ]),
                    'default_disciplines' => json_encode(['Graphic Design & Brand Systems', 'Web & Mobile App Engineering']),
                    'default_budget_tier' => '£7,500 – £20,000',
                    'default_timeline' => 'Within 30 days',
                    'is_highlighted' => false,
                    'sort_order' => 2,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'code' => 'Model 03',
                    'name' => 'Integrated Growth Partner',
                    'cadence' => 'Monthly Executive Retainer',
                    'ideal_for' => 'Ambitious firms replacing fragmented vendors with one dedicated 5-discipline digital department.',
                    'includes' => json_encode([
                        'Dedicated lead consultant + weekly KPI governance',
                        'Ongoing video production, graphics & platform evolution',
                        'Full-funnel paid acquisition, SEO & CRO optimization',
                    ]),
                    'default_disciplines' => json_encode([
                        'Strategic Business Consultancy',
                        'Video Production & Post-Production',
                        'Graphic Design & Brand Systems',
                        'Web & Mobile App Engineering',
                        'Full-Funnel Digital Marketing',
                    ]),
                    'default_budget_tier' => '£20,000+ / Full Retainer',
                    'default_timeline' => 'Within 30 days',
                    'is_highlighted' => true,
                    'sort_order' => 3,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('engagement_models');
        Schema::dropIfExists('process_stages');
        Schema::dropIfExists('legal_pages');
    }
};
