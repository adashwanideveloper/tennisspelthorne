<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // How far a child is on the way from registration to membership.
        Schema::table('players', fn (Blueprint $table) => $table->string('stage', 20)->default('registered')->index());

        // A class or beginner trial the club offers, once or every week. Its dates are in club_sessions.
        Schema::create('programmes', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 10)->index();
            $table->string('name', 120);
            $table->string('description', 1000)->nullable();
            $table->foreignId('sport_id')->constrained()->restrictOnDelete();
            $table->foreignId('location_id')->constrained()->restrictOnDelete();
            $table->foreignId('coach_id')->nullable()->constrained('coaches')->nullOnDelete();
            $table->string('level', 20);
            $table->unsignedTinyInteger('age_min');
            $table->unsignedTinyInteger('age_max');
            $table->unsignedSmallInteger('capacity');
            $table->boolean('weekly');
            // Local dates and time at the club. For a weekly class, starts_on also gives the day of the week.
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->string('start_time', 5);
            $table->unsignedSmallInteger('duration_minutes');
            // Booking rules
            $table->string('open_to', 10)->default('all');
            $table->unsignedSmallInteger('free_places')->nullable();
            $table->unsignedInteger('price_pence')->default(0);
            $table->unsignedSmallInteger('booking_hours')->default(2);
            $table->unsignedSmallInteger('cancel_hours')->default(24);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // "sessions" is the name of Laravel's own table for website visitors.
        Schema::create('club_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('programme_id')->constrained()->cascadeOnDelete();
            $table->date('held_on');
            $table->dateTime('starts_at')->index();
            $table->dateTime('ends_at');
            // Copied from the programme, so one date can differ and past dates never change.
            $table->foreignId('location_id')->constrained()->restrictOnDelete();
            $table->foreignId('coach_id')->nullable()->constrained('coaches')->nullOnDelete();
            $table->unsignedSmallInteger('capacity');
            // Only changed by the Bookings service, in one step with the check against the capacity.
            $table->unsignedSmallInteger('seats_taken')->default(0);
            $table->dateTime('cancelled_at')->nullable();
            $table->string('cancel_reason')->nullable();
            $table->timestamps();
            $table->unique(['programme_id', 'held_on']);
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('club_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            // 1 while the seat is held, NULL once cancelled. NULLs may repeat, so the unique key below only stops two held seats.
            $table->boolean('is_live')->nullable()->default(true);
            $table->unsignedInteger('price_pence')->default(0);
            $table->dateTime('paid_at')->nullable();
            $table->boolean('is_weekly')->default(false);
            $table->string('attendance', 10)->nullable();
            $table->dateTime('attendance_at')->nullable();
            $table->dateTime('cancelled_at')->nullable();
            $table->string('cancelled_by', 10)->nullable();
            $table->dateTime('reminded_at')->nullable();
            $table->timestamps();
            $table->unique(['club_session_id', 'player_id', 'is_live']);
        });

        // Players who come every week: a training batch. Their seats are ordinary bookings, made for each new date.
        Schema::create('enrolments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('programme_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['programme_id', 'player_id']);
        });

        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coach_id')->nullable()->constrained('coaches')->nullOnDelete();
            foreach (['fitness', 'skill', 'coordination', 'stamina', 'discipline', 'learning'] as $mark) {
                $table->unsignedTinyInteger($mark);
            }
            $table->string('level', 20)->nullable();
            $table->text('remarks');
            $table->boolean('approved');
            $table->timestamps();
        });

        Schema::create('assessment_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('name');
            $table->string('mime', 100);
            $table->unsignedInteger('size');
            $table->timestamps();
        });

        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->nullable()->unique();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assessment_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('level', 20);
            $table->date('expires_on')->nullable();
            $table->timestamps();
        });

        // Messages in the app. The important ones also go out by email.
        Schema::create('notices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 20);
            $table->string('title', 150);
            $table->string('body', 1000);
            // The screen in the app that shows more.
            $table->string('link')->nullable();
            $table->dateTime('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['notices', 'offers', 'assessment_files', 'assessments', 'enrolments', 'bookings', 'club_sessions', 'programmes'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('players', function (Blueprint $table) {
            $table->dropIndex(['stage']);
            $table->dropColumn('stage');
        });
    }
};
