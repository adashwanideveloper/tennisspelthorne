<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sports', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80)->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('locations', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('address')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // The parent accounts. Named "guardians" in code because `Parent` is a reserved word in PHP.
        Schema::create('guardians', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('telephone', 20)->nullable();
            $table->string('address_line_1', 120)->nullable();
            $table->string('address_line_2', 120)->nullable();
            $table->string('town', 80)->nullable();
            $table->string('county', 80)->nullable();
            $table->string('postcode', 12)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('players', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('guardian_id')->constrained()->cascadeOnDelete();
            // Set once the parent switches on a login for this child.
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            $table->date('date_of_birth');
            $table->string('gender', 20);
            $table->foreignId('sport_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('experience', 500)->nullable();
            $table->string('school_year', 40)->nullable();
            $table->string('emergency_name', 120)->nullable();
            $table->string('emergency_relationship', 60)->nullable();
            $table->string('emergency_phone', 20)->nullable();
            $table->string('photo_path')->nullable();
            // The number from the club's previous system, filled by the Milestone 3 import.
            $table->string('legacy_membership_number', 60)->nullable()->index();
            $table->date('joined_on');
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('coaches', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('qualification', 120)->nullable();
            $table->string('bio', 1000)->nullable();
            $table->timestamps();
        });

        Schema::create('membership_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('description', 1000)->nullable();
            // Money is stored in pence to avoid rounding errors.
            $table->unsignedInteger('price_pence');
            $table->string('billing_type', 20);
            $table->unsignedSmallInteger('validity_count');
            $table->string('validity_unit', 10);
            $table->unsignedSmallInteger('session_limit')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('title', 120);
            $table->text('body');
            $table->timestamps();
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->string('key', 60)->primary();
            $table->text('value')->nullable();
        });
    }

    public function down(): void
    {
        foreach (['settings', 'pages', 'membership_plans', 'coaches', 'players', 'guardians', 'locations', 'sports'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
