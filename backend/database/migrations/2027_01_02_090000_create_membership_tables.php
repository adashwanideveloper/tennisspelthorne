<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Memberships, payments, API keys for other websites, news in the app, push notifications and the member import. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('google_id')->nullable()->unique();
            $table->string('apple_id')->nullable()->unique();
            $table->dateTime('invited_at')->nullable();
            // The import that added this person, so a trial import can be taken back.
            $table->unsignedBigInteger('import_id')->nullable()->index();
        });

        Schema::table('players', fn (Blueprint $table) => $table->unsignedBigInteger('import_id')->nullable()->index());

        // Payments now have their own table. An order is only what someone filled in on the website.
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['stripe_session_id']);
            $table->dropIndex(['stripe_subscription_id']);
        });
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['stripe_session_id', 'stripe_customer_id', 'stripe_subscription_id']));
        Schema::table('orders', function (Blueprint $table) {
            $table->date('starts_on')->nullable();
            // Set after the payment, when the person gets an account or is found in an existing one.
            $table->unsignedBigInteger('player_id')->nullable()->index();
            // The other website it came from. Empty for our own.
            $table->string('source', 80)->nullable();
        });
        Schema::table('session_requests', fn (Blueprint $table) => $table->string('source', 80)->nullable());
        Schema::table('bookings', fn (Blueprint $table) => $table->string('source', 80)->nullable());

        // One per player. It keeps its Membership ID when it is renewed or changed to another plan.
        Schema::create('memberships', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('player_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('membership_plan_id')->constrained()->restrictOnDelete();
            // Copied from the plan, so a later change of the plan does not alter what was agreed.
            $table->string('plan_name', 120);
            $table->unsignedInteger('price_pence');
            $table->string('billing_type', 20);
            $table->unsignedSmallInteger('session_limit')->nullable();
            // The player category. From the assessment or the class, and the club can change it.
            $table->string('level', 20)->nullable();
            $table->foreignId('next_plan_id')->nullable()->constrained('membership_plans')->nullOnDelete();
            $table->date('starts_on');
            // Paid up to and including this day.
            $table->date('ends_on')->index();
            // Stripe takes the next payment by itself.
            $table->boolean('auto_renews')->default(false);
            $table->dateTime('cancelled_at')->nullable();
            // The last day of a cancelled membership. With a notice period it can be later than ends_on.
            $table->date('last_day')->nullable();
            // Set once the membership has really ended and its places in classes are given back.
            $table->dateTime('lapsed_at')->nullable();
            // The end date we have already written about.
            $table->date('reminded_for')->nullable();
            $table->date('overdue_for')->nullable();
            $table->string('stripe_customer_id')->nullable();
            $table->string('stripe_subscription_id')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->string('token', 40)->unique();
            $table->foreignId('guardian_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('player_id')->nullable()->constrained()->nullOnDelete();
            $table->string('payer_name', 160);
            $table->string('payer_email')->nullable();
            // What it is for: a plan, with the class chosen for it, or one booking.
            $table->foreignId('membership_plan_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('programme_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained()->nullOnDelete();
            $table->string('description', 200);
            $table->unsignedInteger('amount_pence');
            $table->string('status', 20)->default('pending')->index();
            $table->string('method', 20)->nullable();
            // The transaction ID of Stripe, or what the club wrote down.
            $table->string('reference', 120)->nullable();
            // The club waits for this payment, so it stays open when someone leaves the payment page.
            $table->boolean('is_request')->default(false);
            $table->string('stripe_session_id')->nullable()->unique();
            $table->string('stripe_invoice_id')->nullable()->unique();
            $table->date('starts_on')->nullable();
            $table->date('period_from')->nullable();
            $table->date('period_to')->nullable();
            $table->dateTime('paid_at')->nullable()->index();
            $table->dateTime('refunded_at')->nullable();
            $table->timestamps();
        });

        Schema::create('api_keys', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            // One website per line. Browsers may only use the key from there.
            $table->string('websites', 1000)->nullable();
            // Only a fingerprint: the key itself is shown once.
            $table->string('key_hash', 64)->unique();
            $table->string('ends_with', 4);
            $table->unsignedInteger('uses')->default(0);
            $table->dateTime('last_used_at')->nullable();
            $table->dateTime('revoked_at')->nullable();
            $table->timestamps();
        });

        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title', 80);
            $table->string('text', 160)->nullable();
            $table->string('image_path')->nullable();
            // A screen of the app, or a web address.
            $table->string('link')->nullable();
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });

        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('title', 150);
            $table->string('body', 1000);
            $table->string('audience', 20);
            $table->foreignId('programme_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('recipients')->default(0);
            $table->timestamps();
        });

        Schema::create('push_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('token')->unique();
            $table->timestamps();
        });

        Schema::create('imports', function (Blueprint $table) {
            $table->id();
            $table->string('file_name');
            // The checked rows, until the import is finished.
            $table->string('path')->nullable();
            $table->unsignedInteger('total')->default(0);
            $table->unsignedInteger('processed')->default(0);
            $table->unsignedInteger('parents')->default(0);
            $table->unsignedInteger('players')->default(0);
            $table->unsignedInteger('memberships')->default(0);
            $table->unsignedInteger('skipped')->default(0);
            $table->dateTime('undone_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['imports', 'push_tokens', 'announcements', 'banners', 'api_keys', 'payments', 'memberships'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('bookings', fn (Blueprint $table) => $table->dropColumn('source'));
        Schema::table('session_requests', fn (Blueprint $table) => $table->dropColumn('source'));
        Schema::table('orders', fn (Blueprint $table) => $table->dropIndex(['player_id']));
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['starts_on', 'player_id', 'source']);
            $table->string('stripe_session_id')->nullable()->unique();
            $table->string('stripe_customer_id')->nullable();
            $table->string('stripe_subscription_id')->nullable()->index();
        });
        Schema::table('players', fn (Blueprint $table) => $table->dropIndex(['import_id']));
        Schema::table('players', fn (Blueprint $table) => $table->dropColumn('import_id'));
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->dropUnique(['apple_id']);
            $table->dropIndex(['import_id']);
        });
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['google_id', 'apple_id', 'invited_at', 'import_id']));
    }
};
