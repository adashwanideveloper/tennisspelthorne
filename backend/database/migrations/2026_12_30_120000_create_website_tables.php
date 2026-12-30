<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/** The public website: plans people can buy, their orders, and requests for a free session. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('membership_plans', function (Blueprint $table) {
            // The plan's address on the website: /membership/{slug}. It never changes, so links keep working.
            $table->string('slug', 140)->nullable()->unique();
            // What is included, one point per line.
            $table->text('features')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
        });

        foreach (DB::table('membership_plans')->get(['id', 'name']) as $plan) {
            DB::table('membership_plans')->where('id', $plan->id)->update(['slug' => Str::slug($plan->name).'-'.$plan->id]);
        }

        Schema::create('session_requests', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('email');
            $table->string('phone', 20);
            $table->string('programme', 60);
            $table->string('experience', 20);
            // Convenient days, separated by commas.
            $table->string('days', 120);
            $table->string('message', 1000)->nullable();
            $table->string('heard_from', 255)->nullable();
            $table->string('status', 20)->default('new')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            // Hard to guess, so the thank-you page can be opened without a login.
            $table->string('token', 40)->unique();
            $table->foreignId('membership_plan_id')->constrained()->restrictOnDelete();
            // Copied from the plan, so a later price change does not alter what this person agreed to.
            $table->string('plan_name', 120);
            $table->unsignedInteger('price_pence');
            $table->string('billing_type', 20);
            // The player. Under 18, a parent or guardian fills in the form and gives their name too.
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->string('gender', 20);
            $table->date('date_of_birth');
            $table->string('school_year', 40)->nullable();
            $table->string('guardian_name', 120)->nullable();
            $table->string('email');
            $table->string('phone', 20);
            $table->string('home_phone', 20)->nullable();
            $table->string('emergency_name', 120);
            $table->string('emergency_phone', 20);
            // Encrypted, because it is health information.
            $table->text('medical');
            $table->boolean('photo_consent')->default(false);
            $table->boolean('marketing_consent')->default(false);
            $table->boolean('lta_registration')->default(false);
            $table->string('status', 20)->default('pending')->index();
            $table->string('stripe_session_id')->nullable()->unique();
            $table->string('stripe_customer_id')->nullable();
            $table->string('stripe_subscription_id')->nullable()->index();
            $table->dateTime('terms_accepted_at');
            $table->dateTime('paid_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
        Schema::dropIfExists('session_requests');
        Schema::table('membership_plans', function (Blueprint $table) {
            $table->dropUnique(['slug']);
            $table->dropColumn(['slug', 'features', 'position']);
        });
    }
};
