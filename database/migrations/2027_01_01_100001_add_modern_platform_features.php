<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('proposals')) {
            Schema::table('proposals', function (Blueprint $table) {
                if (! Schema::hasColumn('proposals', 'share_enabled')) {
                    $table->boolean('share_enabled')->default(false)->after('status');
                }
                if (! Schema::hasColumn('proposals', 'share_token_hash')) {
                    $table->string('share_token_hash', 64)->nullable()->unique()->after('share_enabled');
                }
                if (! Schema::hasColumn('proposals', 'share_token_encrypted')) {
                    $table->text('share_token_encrypted')->nullable()->after('share_token_hash');
                }
                if (! Schema::hasColumn('proposals', 'stripe_payment_url')) {
                    $table->string('stripe_payment_url', 500)->nullable()->after('share_token_encrypted');
                }
            });
        }

        if (! Schema::hasTable('newsletter_subscribers')) {
            Schema::create('newsletter_subscribers', function (Blueprint $table) {
                $table->id();
                $table->string('email', 180)->unique();
                $table->string('status', 20)->default('pending')->index();
                $table->string('confirm_token_hash', 64)->nullable()->unique();
                $table->string('unsubscribe_token_hash', 64)->unique();
                $table->string('source_path', 180)->nullable();
                $table->timestamp('confirmed_at')->nullable();
                $table->timestamp('unsubscribed_at')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('outbound_logs')) {
            Schema::create('outbound_logs', function (Blueprint $table) {
                $table->id();
                $table->string('channel', 24)->index();
                $table->string('recipient', 120);
                $table->string('subject', 200);
                $table->string('status', 20)->index();
                $table->string('error_message', 255)->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('outbound_logs');
        Schema::dropIfExists('newsletter_subscribers');

        if (Schema::hasTable('proposals')) {
            Schema::table('proposals', function (Blueprint $table) {
                $cols = array_filter(
                    ['share_enabled', 'share_token_hash', 'share_token_encrypted', 'stripe_payment_url'],
                    fn (string $col) => Schema::hasColumn('proposals', $col)
                );
                if ($cols !== []) {
                    $table->dropColumn($cols);
                }
            });
        }
    }
};
